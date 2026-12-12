import { Database } from 'bun:sqlite'
import { readFileSync } from 'node:fs'
import { randomBytes, randomUUID, createHash } from 'node:crypto'

export function catalog(name) {
  return JSON.parse(
    readFileSync(
      new URL('../../packages/data/' + name + '.json', import.meta.url),
      'utf8',
    ),
  )
}
export const topics = new Map(catalog('topics').map((t) => [t.id, t]))
export const roles = new Map(catalog('roles').map((r) => [r.id, r]))
export const token = () => randomBytes(32).toString('base64url')
export const digest = (value) =>
  createHash('sha256').update(value).digest('hex')
export function requireThat(condition, message, status = 400) {
  if (!condition) throw Object.assign(new Error(message), { status })
}
export function open(
  path = process.env.AMERISATSU_DB ||
    new URL('../../amerisatsu.sqlite', import.meta.url).pathname,
) {
  const db = new Database(path)
  db.exec(`
    PRAGMA foreign_keys=ON;
    PRAGMA busy_timeout=5000;
    PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS members (
      id TEXT PRIMARY KEY, handle TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
      bio TEXT NOT NULL DEFAULT '', color TEXT NOT NULL DEFAULT '#b32c38',
      salt TEXT NOT NULL, hash TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (
      hash TEXT PRIMARY KEY, member TEXT NOT NULL REFERENCES members, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS ratings (
      member TEXT NOT NULL REFERENCES members, topic TEXT NOT NULL, stars INTEGER NOT NULL CHECK(stars BETWEEN 1 AND 5),
      PRIMARY KEY (member,topic));
    CREATE INDEX IF NOT EXISTS by_topic ON ratings(topic);
    CREATE TABLE IF NOT EXISTS comments (
      id TEXT PRIMARY KEY, member TEXT NOT NULL REFERENCES members, topic TEXT NOT NULL,
      parent TEXT REFERENCES comments, body TEXT NOT NULL, created INTEGER NOT NULL, removed INTEGER NOT NULL DEFAULT 0);
    CREATE INDEX IF NOT EXISTS by_thread ON comments(topic,parent,created);
    CREATE TABLE IF NOT EXISTS claims (
      id TEXT PRIMARY KEY, member TEXT NOT NULL REFERENCES members, role TEXT NOT NULL,
      person TEXT NOT NULL, proof TEXT NOT NULL, challenge TEXT NOT NULL, created INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected','revoked')),
      reviewed INTEGER, reason TEXT);
    CREATE UNIQUE INDEX IF NOT EXISTS open_claim ON claims(member,role) WHERE status IN ('pending','approved');
    CREATE UNIQUE INDEX IF NOT EXISTS published_role ON claims(role) WHERE status='approved';
  `)
  return db
}
export function transaction(db, action) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = action()
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
export function challenge(db, member, role, proof) {
  const record = roles.get(role)
  requireThat(record, 'Choose a credited role.')
  let url
  try {
    url = new URL(proof)
  } catch {}
  requireThat(
    url?.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      proof.length <= 600,
    'Provide a public HTTPS profile or agency URL.',
  )
  return transaction(db, () => {
    const existing = db
      .prepare(
        "SELECT id FROM claims WHERE role=? AND (status='approved' OR (member=? AND status='pending'))",
      )
      .get(role, member)
    requireThat(!existing, 'This credit already has an active claim.', 409)
    const id = randomUUID()
    const code = 'AMERI-' + randomBytes(10).toString('hex')
    db.prepare(
      'INSERT INTO claims(id,member,role,person,proof,challenge,created) VALUES(?,?,?,?,?,?,?)',
    ).run(id, member, role, record.person, url.href, code, Date.now())
    return { id, challenge: code, status: 'pending' }
  })
}
// Only the local operator command imports this function. No HTTP client has review privileges.
export function review(db, id, action, reason) {
  return transaction(db, () => {
    const c = db.prepare('SELECT * FROM claims WHERE id=?').get(id)
    const expected = action === 'revoked' ? 'approved' : 'pending'
    requireThat(
      ['approved', 'rejected', 'revoked'].includes(action) &&
        c?.status === expected,
      'Invalid review transition.',
    )
    requireThat(
      typeof reason === 'string' && reason.trim().length >= 12,
      'Record the verification or review reason.',
    )
    if (action === 'approved') {
      requireThat(
        roles.get(c.role)?.person === c.person,
        'Credit no longer matches the catalog.',
      )
      const conflict = db
        .prepare(
          "SELECT id FROM claims WHERE status='approved' AND ((person=? AND member!=?) OR (member=? AND person!=?))",
        )
        .get(c.person, c.member, c.member, c.person)
      requireThat(
        !conflict,
        'Conflicting performer identity. Resolve the previous verification first.',
        409,
      )
    }
    db.prepare('UPDATE claims SET status=?,reviewed=?,reason=? WHERE id=?').run(
      action,
      Date.now(),
      reason.trim(),
      id,
    )
    if (action === 'approved')
      db.prepare(
        "UPDATE claims SET status='rejected',reviewed=?,reason='Claim resolved' WHERE role=? AND status='pending'",
      ).run(Date.now(), c.role)
    return { id, status: action }
  })
}
