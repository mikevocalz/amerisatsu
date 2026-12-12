import { catalog, topics, requireThat } from './store.mjs'
export const series = [],
  seasons = [],
  episodes = [],
  franchises = []
for (const t of topics.values()) {
  const { episodes: rows, ...meta } = t
  if (t.kind === 'series') series.push(meta)
  if (t.kind === 'franchise') franchises.push(meta)
  if (t.kind === 'season') {
    const episodeIds = []
    for (const [number, name, airDate, page, source] of rows) {
      const id = t.franchiseId
        ? page.split('/')[2]
        : t.seriesId + '-' + page.split('/')[4]
      episodeIds.push(id)
      episodes.push({
        id,
        name,
        number,
        airDate,
        seasonId: t.id,
        seriesId: t.seriesId,
        source,
        guide: '/api/v1/guide/' + id,
      })
    }
    seasons.push({ ...meta, parent: t.seriesId, episodeIds })
  }
}
export const hardcovers = catalog('hardcovers')
export const comics = catalog('issues').map((i) => ({
  ...i,
  hardcoverIds: hardcovers
    .filter((b) => b.issueIds.includes(i.id))
    .map((b) => b.id),
}))
export const runs = Array.from(
  new Map(
    comics.map((i) => [
      i.runId,
      { id: i.runId, name: i.run, publisher: i.publisher },
    ]),
  ).values(),
).map((run) => ({
  ...run,
  issueIds: comics.filter((i) => i.runId === run.id).map((i) => i.id),
}))
export function belongsTo(record, id) {
  const topic = topics.get(id)
  if (!topic) return false
  if (id === 'power-rangers')
    return (
      record.seasons.some((k) => topics.get(k)?.franchiseId === id) ||
      record.kind === 'comics'
    )
  return (
    record.seasons.includes(id) ||
    topic.seasonIds.some((k) => record.seasons.includes(k))
  )
}
export async function blog(slug, page) {
  requireThat(
    Number.isInteger(page) && page > 0 && page <= 10000,
    'Invalid page',
  )
  if (process.env.AMERISATSU_PREVIEW === '1') {
    const posts = catalog('preview-posts')
    if (slug) {
      const story = posts.find((p) => p.slug === slug)
      requireThat(story, 'Story unavailable.', 404)
      return story
    }
    return {
      count: posts.length,
      results: posts.slice((page - 1) * 12, page * 12),
      next: posts.length > page * 12 ? page + 1 : null,
    }
  }
  const origin = process.env.CMS_ORIGIN || 'http://127.0.0.1:3001'
  const target = new URL('/api/posts', origin)
  target.search = new URLSearchParams({
    sort: '-publishedAt',
    limit: '12',
    depth: '1',
    page: String(page),
    ...(slug ? { 'where[slug][equals]': slug } : {}),
  }).toString()
  const res = await fetch(target, { signal: AbortSignal.timeout(5000) }).catch(
    () => null,
  )
  requireThat(res?.ok, 'The journal is temporarily unavailable.', 503)
  const { docs, totalDocs, hasNextPage } = await res.json()
  const media = (m) =>
    m?.url
      ? {
          url: new URL(m.url, process.env.CMS_PUBLIC_ORIGIN || origin).href,
          alt: m.alt,
          credit: m.credit,
        }
      : null
  const results = docs
    .filter(
      (d) =>
        d._status === 'published' && Date.parse(d.publishedAt) <= Date.now(),
    )
    .map((d) => ({
      slug: d.slug,
      title: d.title,
      dek: d.dek,
      format: d.format,
      publishedAt: d.publishedAt,
      authors: d.authors.map((a) => a.name),
      hero: media(d.hero),
      categories: d.categories?.map((x) => x.name),
      tags: d.tags,
      ...(slug
        ? {
            body: d.body.root.children,
            references: d.references,
            corrections: d.corrections,
            sources: d.sources,
            related: d.relatedPosts
              ?.filter((x) => x.slug)
              .map(({ slug, title }) => ({ slug, title })),
            extras: d.extras?.map((x) =>
              x.blockType === 'gallery'
                ? { ...x, photos: x.photos.map(media).filter(Boolean) }
                : x,
            ),
          }
        : {}),
    }))
  if (slug) {
    requireThat(results.length, 'Story unavailable.', 404)
    return results[0]
  }
  return { count: totalDocs, results, next: hasNextPage ? page + 1 : null }
}
