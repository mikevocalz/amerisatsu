import { readFileSync } from 'node:fs'
const root = new URL('../../packages/data/artwork/', import.meta.url)
const index = JSON.parse(readFileSync(new URL('index.json', root)))
const blocks = new Map()
export function serveArtwork(res, url) {
  const record = index[url]
  if (!Array.isArray(record)) {
    res.writeHead(404)
    res.end()
    return
  }
  const [id, start, len] = record
  if (!blocks.has(id)) blocks.set(id, readFileSync(new URL(id + '.bin', root)))
  res.writeHead(200, {
    'Content-Type': 'image/webp',
    'Cache-Control': 'public, max-age=86400',
  })
  res.end(blocks.get(id).subarray(start, start + len))
}
