import { expect, test } from 'bun:test'
import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { catalog } from '../../apps/api/store.mjs'
test('Browse every episode and cross-reference from the app', () => {
  const records = JSON.parse(
    gunzipSync(readFileSync(new URL('./reference.gz', import.meta.url))),
  )
  const ids = new Set(records.map((x) => x.id))
  expect(ids.size).toBe(records.length)
  expect(
    records
      .flatMap((r) => Object.values(r.groups).flat())
      .filter((i) => !ids.has(i.id)),
  ).toEqual([])
  const topics = catalog('topics')
  const keys = new Set(topics.map((t) => t.id))
  const episodes = topics.flatMap((t) =>
    t.episodes.map((e) =>
      t.parent === 'power-rangers'
        ? e[3].split('/')[2]
        : t.parent + '-' + e[3].split('/')[4],
    ),
  )
  expect(episodes).toHaveLength(1518)
  expect(episodes.filter((k) => !ids.has(k)).slice(0, 3)).toEqual([])
  expect(
    catalog('actors')
      .flatMap((a) => a.seasons)
      .filter((id) => !keys.has(id)),
  ).toEqual([])
  expect(catalog('actors').filter((a) => a.disputed && a.birthday)).toEqual([])
  expect(catalog('roles').filter((a) => !keys.has(a.series))).toEqual([])
  const toys = catalog('lightning')
  expect(new Set(toys.map((t) => t.id)).size).toBe(175)
  expect(
    toys.every(
      (t) =>
        t.images.length &&
        t.images.every((u) => u.startsWith('https://lightningcollectors.com/')),
    ),
  ).toBe(true)
})
test('Every primary and alternate cover, collected issue and ISBN resolves', () => {
  const artworks = JSON.parse(
    readFileSync(new URL('artwork/index.json', import.meta.url)),
  )
  const comics = catalog('issues'),
    volumes = catalog('hardcovers')
  const images = [
    ...comics.flatMap((i) => i.covers),
    ...volumes.map((b) => b.cover),
  ]
  expect(images.filter((u) => !artworks[u])).toEqual([])
  const blocks = new Map()
  for (const [block, start, length] of Object.values(artworks)) {
    if (!blocks.has(block))
      blocks.set(
        block,
        readFileSync(new URL('artwork/' + block + '.bin', import.meta.url)),
      )
    const webp = blocks.get(block).subarray(start, start + length)
    if (webp.length !== length || webp.toString('ascii', 8, 12) !== 'WEBP')
      throw Error('Artwork index error')
  }
  expect(
    volumes
      .flatMap((b) => b.issueIds)
      .every((id) => comics.some((c) => c.id === id)),
  ).toBe(true)
  expect(
    volumes.every(
      (b) =>
        b.isbn
          .split('')
          .reduce((n, d, i) => n + Number(d) * (i % 2 ? 3 : 1), 0) %
          10 ===
        0,
    ),
  ).toBe(true)
})

test('collections resolve independently of original cover availability', () => {
  const books = catalog('hardcovers'),
    issues = catalog('issues')
  const index = catalog('artwork/index')
  expect(new Set(issues.map((i) => i.id)).size).toBe(issues.length)
  expect(books.filter((b) => !b.issueIds.length)).toEqual([])
  expect(
    issues.filter((i) => !index[i.covers[0] || i.promo || i.collectionArt]),
  ).toEqual([])
  expect(books.filter((b) => b.issueIds.includes('image-zeo-1'))).toHaveLength(
    2,
  )
  expect(
    books.find((b) => b.shortTitle === 'Lost Chronicles').issueIds,
  ).toHaveLength(5)
  expect(
    issues.filter(
      (i) => i.runId === 'godzilla-vs-the-mighty-morphin-power-rangers-ii',
    ),
  ).toHaveLength(5)
})
