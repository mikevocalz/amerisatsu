import { serveArtwork } from './artwork.mjs'
import {
  franchises,
  series,
  seasons,
  episodes,
  comics,
  hardcovers,
  runs,
  belongsTo,
  blog,
} from './library.mjs'
import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { randomUUID, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { pathToFileURL } from 'node:url'
import { readFile, realpath } from 'node:fs/promises'
import { resolve, sep, extname } from 'node:path'
import {
  open,
  catalog,
  topics,
  roles,
  token,
  digest,
  requireThat,
  challenge,
  transaction,
} from './store.mjs'

const guide = JSON.parse(
  gunzipSync(
    readFileSync(new URL('../../packages/data/reference.gz', import.meta.url)),
  ),
)
const collections = {
  franchises,
  series,
  seasons,
  episodes,
  comics,
  hardcovers,
  runs,
  actors: catalog('actors'),
  topics: [...topics.values()],
  credits: [...roles.values()],
  toys: catalog('lightning'),
}
const derive = promisify(scrypt)
const passwordKey = (password, salt) =>
  derive(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 })
const lifetime = 30 * 86400
const types = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.html': 'text/html',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.json': 'application/json',
}
async function bodyOf(req) {
  requireThat(
    req.headers['content-type']?.split(';')[0] === 'application/json',
    'Send JSON.',
    415,
  )
  let body = ''
  req.setEncoding('utf8')
  for await (const part of req) {
    body += part
    requireThat(body.length <= 8192, 'Request is too large.', 413)
  }
  let json
  try {
    json = JSON.parse(body)
  } catch {}
  requireThat(
    json && typeof json === 'object' && !Array.isArray(json),
    'Invalid request.',
  )
  return json
}
function field(value, max, min = 1) {
  requireThat(
    typeof value === 'string' &&
      value.trim().length >= min &&
      value.trim().length <= max,
    'Enter ' + min + '–' + max + ' characters.',
  )
  return value.trim()
}
export function service(db = open()) {
  const limits = new Map()
  function budget(key, max) {
    const now = Date.now()
    for (const [id, entry] of limits) if (entry.until <= now) limits.delete(id)
    const entry = limits.get(key) || { until: now + 60000, count: 0 }
    limits.set(key, entry)
    requireThat(++entry.count <= max, 'Please try again in a minute.', 429)
  }
  function profile(id, own = false) {
    const user = db
      .prepare('SELECT id,handle,name,bio,color FROM members WHERE id=?')
      .get(id)
    requireThat(user, 'Profile unavailable.', 404)
    user.verified = db
      .prepare("SELECT role FROM claims WHERE member=? AND status='approved'")
      .all(id)
      .map((c) => roles.get(c.role))
      .filter(Boolean)
    if (own)
      user.claims = db
        .prepare(
          'SELECT id,role,status,proof,challenge FROM claims WHERE member=? ORDER BY created DESC',
        )
        .all(id)
    return user
  }
  return createServer(async (req, res) => {
    const respond = (data, status = 200) => {
      res.writeHead(status, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      })
      res.end(JSON.stringify(data))
    }
    try {
      const url = new URL(req.url, 'http://localhost')
      const path = url.pathname
      const method = req.method
      res.setHeader('X-Content-Type-Options', 'nosniff')
      if (process.env.AMERISATSU_PREVIEW === '1' && method !== 'GET')
        return respond({ error: 'This preview is read-only.' }, 405)
      if (!path.startsWith('/api/')) {
        requireThat(method === 'GET', 'Unsupported method', 405)
        const root = new URL('../mobile/dist', import.meta.url).pathname
        const file = await realpath(
          resolve(
            root,
            '.' + (path === '/' ? '/index.html' : decodeURIComponent(path)),
          ),
        ).catch(() => null)
        requireThat(file?.startsWith(root + sep), 'Page unavailable.', 404)
        const content = await readFile(file)
        res.writeHead(200, {
          'Content-Type': types[extname(file)] || 'application/octet-stream',
        })
        return res.end(content)
      }
      const secret =
        req.headers.authorization?.match(/^Bearer ([\w-]+)$/)?.[1] ||
        req.headers.cookie?.match(/(?:^|; *)ameri=([\w-]+)/)?.[1]
      const uid =
        secret &&
        db
          .prepare('SELECT member FROM sessions WHERE hash=? AND expires>?')
          .get(digest(secret), Date.now())?.member
      const origin = req.headers.origin
      if (method !== 'GET' && origin) {
        requireThat(
          origin ===
            (process.env.PUBLIC_ORIGIN || 'http://' + req.headers.host),
          'Invalid origin.',
          403,
        )
      }
      if (method === 'GET') {
        if (path === '/api/v1/artwork')
          return serveArtwork(res, url.searchParams.get('url'))
        const journal = path.match(/^\/api\/v1\/posts(?:\/([a-z0-9-]+))?$/)
        if (journal)
          return respond(
            await blog(journal[1], Number(url.searchParams.get('page') || 1)),
          )
        if (path === '/api/v1/guide') {
          const season =
            url.searchParams.get('season') || url.searchParams.get('series')
          const kind = url.searchParams.get('kind')
          const query = (url.searchParams.get('q') || '').toLowerCase()
          const list = guide.filter(
            (x) =>
              (!season || belongsTo(x, season)) &&
              (!kind || x.kind === kind) &&
              x.name.toLowerCase().includes(query),
          )
          return respond(list.map(({ id, name, kind }) => ({ id, name, kind })))
        }
        if (path.startsWith('/api/v1/guide/')) {
          const item = guide.find(
            (x) => x.id === decodeURIComponent(path.slice(14)),
          )
          requireThat(item, 'Entry unavailable.', 404)
          return respond(item)
        }
        const match = path.match(
          /^\/api\/v1\/(topics|credits|toys|actors|franchises|series|seasons|episodes|comics|hardcovers|runs)(?:\/([^/]+))?$/,
        )
        if (match) {
          const rows = collections[match[1]].filter(
            (item) =>
              [
                'seriesId',
                'franchiseId',
                'seasonId',
                'era',
                'publisher',
                'runId',
              ].every(
                (key) =>
                  !url.searchParams.has(key) ||
                  item[key] === url.searchParams.get(key),
              ) &&
              (!url.searchParams.has('q') ||
                [item.name, item.person, item.role, item.run, item.number]
                  .join(' ')
                  .toLowerCase()
                  .includes(url.searchParams.get('q').toLowerCase())),
          )
          if (match[2]) {
            const record = rows.find((row) => row.id === match[2])
            requireThat(record, 'No such record.', 404)
            return respond(record)
          }
          const offset = Number(url.searchParams.get('offset') || 0)
          requireThat(
            Number.isSafeInteger(offset) && offset >= 0,
            'Invalid offset.',
          )
          return respond({
            count: rows.length,
            results: rows.slice(offset, offset + 25),
            next:
              offset + 25 < rows.length
                ? path +
                  '?' +
                  new URLSearchParams({
                    ...Object.fromEntries(url.searchParams),
                    offset: String(offset + 25),
                  })
                : null,
          })
        }
        if (path === '/api/me') return respond(uid ? profile(uid, true) : null)
        if (path === '/api/ratings')
          return respond(
            db
              .prepare(
                'SELECT topic,AVG(stars) AS average,COUNT(*) AS count,MAX(CASE WHEN member=? THEN stars END) AS mine FROM ratings GROUP BY topic',
              )
              .all(uid || ''),
          )
        if (path === '/api/members')
          return respond(
            db
              .prepare(
                "SELECT DISTINCT member FROM claims WHERE status='approved'",
              )
              .all()
              .map((c) => profile(c.member)),
          )
        if (path.startsWith('/api/members/'))
          return respond(profile(path.slice(13)))
        if (path === '/api/comments') {
          const topic = url.searchParams.get('topic')
          requireThat(topics.has(topic), 'Unknown series or season.', 404)
          const comments = db
            .prepare(
              'SELECT id,member,body,parent,created,removed FROM comments WHERE topic=? ORDER BY created,rowid',
            )
            .all(topic)
          const authors = new Map()
          return respond(
            comments.map((c) => {
              if (c.removed)
                return {
                  id: c.id,
                  parent: c.parent,
                  created: c.created,
                  body: 'Comment deleted',
                  removed: true,
                }
              if (!authors.has(c.member))
                authors.set(c.member, profile(c.member))
              return { ...c, author: authors.get(c.member) }
            }),
          )
        }
        return respond({ error: 'Unknown route' }, 404)
      }
      const b = await bodyOf(req)
      const cookie = (value, age) =>
        res.setHeader(
          'Set-Cookie',
          'ameri=' +
            value +
            '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' +
            age +
            (process.env.PUBLIC_ORIGIN?.startsWith('https://')
              ? '; Secure'
              : ''),
        )
      if (method === 'POST' && ['/api/register', '/api/login'].includes(path)) {
        budget('auth:' + req.socket.remoteAddress, 25)
        const handle = field(b.handle, 24, 3).toLowerCase()
        requireThat(
          /^[a-z0-9_]+$/.test(handle),
          'Use letters, digits and underscores.',
        )
        requireThat(
          typeof b.password === 'string' &&
            b.password.length >= 12 &&
            b.password.length <= 128,
          'Use a 12–128 character password.',
        )
        const register = path === '/api/register'
        const account = db
          .prepare('SELECT * FROM members WHERE handle=?')
          .get(handle)
        const salt = register ? token() : account?.salt || token()
        const hash = await passwordKey(b.password, salt)
        const id = register ? randomUUID() : account?.id
        const newToken = token()
        transaction(db, () => {
          if (register) {
            const result = db
              .prepare(
                'INSERT OR IGNORE INTO members(id,handle,name,salt,hash) VALUES(?,?,?,?,?)',
              )
              .run(id, handle, handle, salt, hash.toString('hex'))
            requireThat(result.changes, 'Handle taken.', 409)
          } else
            requireThat(
              account &&
                timingSafeEqual(hash, Buffer.from(account.hash, 'hex')),
              'Invalid credentials.',
              401,
            )
          db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now())
          db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(
            digest(newToken),
            id,
            Date.now() + lifetime * 1000,
          )
        })
        if (b.native !== true) cookie(newToken, lifetime)
        return respond({
          user: profile(id, true),
          token: b.native === true ? newToken : undefined,
        })
      }
      requireThat(uid, 'Sign in to participate.', 401)
      budget(uid, 60)
      if (method === 'POST' && path === '/api/logout') {
        db.prepare('DELETE FROM sessions WHERE hash=?').run(digest(secret))
        cookie('', 0)
        return respond({ ok: true })
      }
      if (method === 'PUT' && path === '/api/me') {
        requireThat(/^#[0-9a-f]{6}$/i.test(b.color), 'Invalid avatar color.')
        db.prepare('UPDATE members SET name=?,bio=?,color=? WHERE id=?').run(
          field(b.name, 50),
          field(b.bio, 280, 0),
          b.color,
          uid,
        )
        return respond(profile(uid, true))
      }
      if (method === 'POST' && path === '/api/claims') {
        requireThat(
          typeof b.role === 'string' && typeof b.proof === 'string',
          'Choose a role and profile.',
        )
        budget('claims:' + uid, 6)
        return respond(challenge(db, uid, b.role, b.proof), 201)
      }
      if (method === 'DELETE' && path.startsWith('/api/comments/')) {
        const result = db
          .prepare(
            "UPDATE comments SET body='',removed=1 WHERE id=? AND member=?",
          )
          .run(path.split('/').pop(), uid)
        requireThat(result.changes, 'Comment unavailable.', 404)
        return respond({ ok: true })
      }
      requireThat(topics.has(b.topic), 'Choose an existing series or season.')
      if (method === 'PUT' && path === '/api/ratings') {
        requireThat(
          Number.isInteger(b.stars) && b.stars >= 1 && b.stars <= 5,
          'Choose one to five stars.',
        )
        db.prepare(
          'INSERT INTO ratings VALUES(?,?,?) ON CONFLICT(member,topic) DO UPDATE SET stars=excluded.stars',
        ).run(uid, b.topic, b.stars)
        return respond({ ok: true })
      }
      if (method === 'DELETE' && path === '/api/ratings') {
        db.prepare('DELETE FROM ratings WHERE member=? AND topic=?').run(
          uid,
          b.topic,
        )
        return respond({ ok: true })
      }
      if (method === 'POST' && path === '/api/comments') {
        const body = field(b.body, 2000)
        const id = randomUUID()
        transaction(db, () => {
          if (b.parent != null) {
            const root = db
              .prepare(
                'SELECT id FROM comments WHERE id=? AND topic=? AND parent IS NULL AND removed=0',
              )
              .get(field(b.parent, 36), b.topic)
            requireThat(
              root,
              'Replies must target a top-level comment in this discussion.',
              409,
            )
          }
          db.prepare(
            'INSERT INTO comments(id,member,topic,parent,body,created) VALUES(?,?,?,?,?,?)',
          ).run(id, uid, b.topic, b.parent ?? null, body, Date.now())
        })
        return respond({ id }, 201)
      }
      return respond({ error: 'Unknown route' }, 404)
    } catch (error) {
      if (!error.status) console.error(error.message)
      respond(
        { error: error.status ? error.message : 'Request failed.' },
        error.status || 500,
      )
    }
  })
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  service().listen(
    Number(process.env.PORT || 8787),
    process.env.HOST || '127.0.0.1',
    () => console.log('Amerisatsu listening on ' + (process.env.PORT || 8787)),
  )
}
