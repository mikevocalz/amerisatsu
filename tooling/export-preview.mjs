// Export only public, published post projections from the local CMS.
import { blog } from '../apps/api/library.mjs'
import { writeFileSync } from 'node:fs'
if (process.env.AMERISATSU_PREVIEW) throw Error('Use the live CMS for export')
let page = 1
const stories = []
while (page) {
  const { results, next } = await blog(undefined, page)
  for (const { slug } of results) stories.push(await blog(slug, 1))
  page = next
}
if (!stories.length) throw Error('No published stories')
writeFileSync(
  'packages/data/preview-posts.json',
  JSON.stringify(stories, null, 2) + '\n',
)
