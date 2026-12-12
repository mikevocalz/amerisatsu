import fs from 'node:fs'
const file = new URL('../packages/data/topics.json', import.meta.url)
const topics = JSON.parse(fs.readFileSync(file)).filter(
  (x) => !x.franchiseId || x.kind !== 'series',
)
const shows = new Map()
for (const t of topics) {
  t.kind = t.parent
    ? 'season'
    : t.id === 'power-rangers'
      ? 'franchise'
      : 'series'
  if (t.parent === 'power-rangers') {
    const n = Number(t.id.slice(1)),
      id = 'pr-' + t.name.replaceAll('.', '').toLowerCase().replaceAll(' ', '-')
    const era =
      n <= 10 ? 'Saban' : n <= 17 ? 'Disney' : n <= 25 ? 'Neo-Saban' : 'Hasbro'
    if (!shows.has(id))
      shows.set(id, {
        id,
        name:
          t.name === 'Mighty Morphin' ? 'Mighty Morphin Power Rangers' : t.name,
        kind: 'series',
        parent: 'power-rangers',
        franchiseId: 'power-rangers',
        year: String(t.year),
        description: '',
        episodes: [],
        era,
        source: t.source,
        cover: t.cover,
      })
    const show = shows.get(id)
    if (!show.year.includes(t.year))
      show.year = show.year.slice(0, 4) + '–' + t.year
    t.franchiseId = 'power-rangers'
    t.seriesId = id
    t.era = era
  } else if (t.parent) t.seriesId = t.parent
}
topics.push(...shows.values())
for (const t of topics) {
  const seasons = topics.filter((s) => s.seriesId === t.id)
  t.seasonIds = seasons.map((s) => s.id)
  t.episodeCount =
    t.kind === 'season'
      ? t.episodes.length
      : seasons.reduce((n, s) => n + s.episodes.length, 0)
  seasons.forEach((s, i) => (s.seasonNumber = i + 1))
}
const parent = topics.find((x) => x.kind === 'franchise')
parent.seriesIds = [...shows.keys()]
parent.episodeCount = [...shows.values()].reduce(
  (n, x) => n + x.episodeCount,
  0,
)
fs.writeFileSync(file, JSON.stringify(topics) + '\n')
