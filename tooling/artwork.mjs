// Build small display thumbnails from a local media cache. Preserve the original source URL in every record.
import { createHash } from 'node:crypto'
import sharp from 'sharp'
import fs from 'node:fs'
import path from 'node:path'
const [main, variants, seasons, books] = process.argv.slice(2)
const target = 'packages/data/artwork'
fs.mkdirSync(target, { recursive: true })
const cache = new Map()
const rows = JSON.parse(fs.readFileSync('packages/data/issues.json'))
for (const row of rows)
  (row.promo ? [row.promo] : row.covers).forEach((url, i) =>
    cache.set(
      url,
      path.join(
        i ? variants : main,
        i ? createHash('sha256').update(url).digest('hex') : row.id,
      ),
    ),
  )
for (const row of JSON.parse(fs.readFileSync('packages/data/topics.json')))
  if (row.cover)
    cache.set(row.cover, path.join(seasons, row.cover.split('/').pop()))
for (const book of JSON.parse(fs.readFileSync('packages/data/hardcovers.json')))
  cache.set(book.cover, path.join(books, book.isbn))
const images = {}
let start = 0,
  n = 0,
  bytes = []
function flush() {
  if (!bytes.length) return
  fs.writeFileSync(target + '/' + n + '.bin', Buffer.concat(bytes))
  n++
  start = 0
  bytes = []
}
for (const [url, file] of cache) {
  if (!fs.existsSync(file)) continue
  try {
    const data = await sharp(file)
      .rotate()
      .resize({
        width:
          /120_Cover_F|011_Cover_E_Variant_Huset|002_Cover_B_Variant_PROMO-1-609/.test(
            url,
          )
            ? 850
            : url.includes('boom-studios')
              ? 190
              : 252,
        withoutEnlargement: true,
      })
      .webp({ quality: 76 })
      .toBuffer()
    if (start + data.length > 610000) flush()
    images[url] = [n, start, data.length]
    start += data.length
    bytes.push(data)
  } catch {
    console.warn('Unreadable image', url)
  }
}
flush()
fs.writeFileSync(target + '/index.json', JSON.stringify(images))
console.log(Object.keys(images).length, 'cached images in', n, 'files')
