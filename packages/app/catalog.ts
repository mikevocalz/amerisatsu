export type Topic = {
  id: string
  name: string
  cover?: string
  description: string
  year: string
  kind: 'series' | 'season' | 'franchise'
  era?: string
  franchiseId?: string
  seriesId?: string
  seasonIds: string[]
  episodeCount: number
  seasonNumber?: number
  parent: string | null
  source: string
  episodes: [number, string, string, string, string][]
}
export type Role = {
  id: string
  person: string
  role: string
  series: string
  source: string
}
export type Member = {
  id: string
  handle: string
  name: string
  bio: string
  color: string
  verified: Role[]
  claims?: { id: string; role: string; status: string; challenge: string }[]
}
export type Rating = {
  topic: string
  average: number
  count: number
  mine: number | null
}
export type Post = {
  id: string
  parent: string | null
  author?: Member
  created: number
  body: string
}
export type Toy = {
  id: string
  name: string
  item: string
  images: string[]
  facts: Record<string, string>
  source: string
  manufacturerPage?: string
  seasons: string[]
}
export const topics: Topic[] = require('@amerisatsu/data/topics.json')
export const roles: Role[] = require('@amerisatsu/data/roles.json')
export const toys: Toy[] = require('@amerisatsu/data/lightning.json')
export const label = (t: Topic) =>
  t.kind === 'season' && t.franchiseId
    ? t.id.toUpperCase() + ' · ' + t.name
    : t.name
export type Actor = {
  name: string
  id: string
  birthday?: string
  disputed?: boolean
  socials: string[]
  sources: string[]
  image?: string
  seasons: string[]
  episodes: string[]
  credits: string[]
}
export const actors: Actor[] = require('@amerisatsu/data/actors.json')
