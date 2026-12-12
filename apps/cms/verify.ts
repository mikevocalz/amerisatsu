import { strict as assert } from 'node:assert'
import { randomBytes } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { getPayload } from 'payload'
const dir = mkdtempSync(path.join(tmpdir(), 'journal-'))
process.env.PAYLOAD_SECRET = randomBytes(32).toString('hex')
process.env.PAYLOAD_DB = 'file:' + path.join(dir, 'test.sqlite')
const { default: config } = await import('./payload.config')
const db = await getPayload({ config })
try {
  const create = (collection: string, data: Record<string, unknown>) =>
    db.create({ collection, data, overrideAccess: true })
  const user = await create('staff', {
    email: 'test@example.com',
    password: randomBytes(24).toString('hex'),
  })
  assert.equal(user.role, 'admin')
  const writer = await create('staff', {
    email: 'writer@example.com',
    password: randomBytes(24).toString('hex'),
    role: 'writer',
  })
  const author = await create('authors', { name: 'Author', slug: 'author' })
  const data = {
    title: 'Test',
    slug: 'test',
    format: 'News',
    dek: 'A test article',
    authors: [author.id],
    body: {
      root: {
        type: 'root',
        version: 1,
        children: [
          {
            type: 'paragraph',
            version: 1,
            children: [{ type: 'text', version: 1, text: 'Hello' }],
          },
        ],
      },
    },
    editorNotes: 'Private note',
  }
  const draft = await create('posts', { ...data, _status: 'draft' })
  const read = () => db.find({ collection: 'posts', overrideAccess: false })
  assert.equal((await read()).totalDocs, 0)
  await assert.rejects(
    db.create({
      collection: 'posts',
      user: { ...writer, collection: 'staff' },
      overrideAccess: false,
      data: { ...data, slug: 'blocked', _status: 'published' },
    }),
  )
  await db.update({
    collection: 'posts',
    id: draft.id,
    overrideAccess: true,
    data: {
      ...data,
      _status: 'published',
      publishedAt: '2099-01-01T00:00:00.000Z',
    },
  })
  assert.equal((await read()).totalDocs, 0)
  await db.update({
    collection: 'posts',
    id: draft.id,
    overrideAccess: true,
    data: { publishedAt: new Date().toISOString(), _status: 'published' },
  })
  const visible = await read()
  assert.equal(visible.totalDocs, 1)
  assert.equal(visible.docs[0].editorNotes, undefined)
  console.log('Passed editorial access, scheduling and notes checks')
} finally {
  await db.destroy()
  rmSync(dir, { recursive: true, force: true })
}
process.exit(0)
