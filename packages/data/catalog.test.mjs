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
