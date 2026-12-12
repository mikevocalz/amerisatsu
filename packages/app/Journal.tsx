import React, { useState, useEffect } from 'react'
import { View, Text, Pressable, Image, Linking, StyleSheet } from 'react-native'
import { colors as c } from '@amerisatsu/theme'
import { api } from '@amerisatsu/auth/client'
type Pic = { url: string; alt: string; credit: string }
type Node = {
  type: string
  text?: string
  tag?: string
  format?: number
  fields?: { url?: string }
  children?: Node[]
}
type Story = {
  slug: string
  title: string
  dek: string
  format: string
  publishedAt: string
  authors: string[]
  hero?: Pic
  body?: Node[]
  references?: { name: string; key: string; kind: string }[]
  sources?: { label: string; url: string }[]
  related?: Story[]
  corrections?: { date: string; note: string }[]
  extras?: {
    blockType: string
    warning: string
    reveal: string
    score: number
    rationale: string
    quote: string
    attribution: string
    photos: Pic[]
  }[]
}
const s = StyleSheet.create({
  wrap: { gap: 20, width: '100%', maxWidth: 760, alignSelf: 'center' },
  label: {
    color: c.accent,
    letterSpacing: 1.2,
    fontWeight: '700',
    fontSize: 12,
  },
  title: {
    color: c.ink,
    fontSize: 29,
    lineHeight: 34,
    fontWeight: '900',
    letterSpacing: -0.7,
  },
  dek: { fontSize: 17, lineHeight: 25, color: c.muted },
  text: { fontSize: 18, lineHeight: 29, color: c.ink },
  byline: { color: c.muted, fontSize: 13 },
  link: { color: c.accent, paddingVertical: 12, fontWeight: '600' },
  item: {
    borderColor: c.line,
    borderTopWidth: 1,
    paddingVertical: 20,
    gap: 12,
  },
})
function inline(n: Node, i: number): React.ReactNode {
  const url = n.fields?.url
  return (
    <Text
      key={i}
      style={{
        fontWeight: (n.format || 0) & 1 ? 'bold' : undefined,
        fontStyle: (n.format || 0) & 2 ? 'italic' : undefined,
        color: url ? c.accent : undefined,
      }}
      onPress={
        url?.startsWith('https://') ? () => Linking.openURL(url) : undefined
      }
    >
      {n.type === 'linebreak' ? '\n' : n.text || n.children?.map(inline)}
    </Text>
  )
}
function picture(p: Pic) {
  return (
    <View key={p.url}>
      <Image
        source={{ uri: p.url }}
        accessibilityLabel={p.alt}
        resizeMode="contain"
        style={{ width: '100%', aspectRatio: 1.7 }}
      />
      <Text style={s.byline}>{p.credit}</Text>
    </View>
  )
}
export function Journal({
  slug,
  read,
  visit,
}: {
  slug?: string
  read: (slug: string) => void
  visit: (kind: string, key: string) => void
}) {
  const [items, set] = useState<Story[]>([]),
    [failed, error] = useState(false),
    [pending, loading] = useState(true),
    [page, more] = useState(1),
    [next, setNext] = useState<number | null>(null),
    [attempt, retry] = useState(0),
    [reveals, show] = useState<number[]>([])
  useEffect(() => {
    let ok = true
    error(false)
    loading(true)
    api('v1/posts' + (slug ? '/' + slug : '?page=' + page))
      .then((data) => {
        if (!ok) return
        set((old) =>
          slug ? [data] : page === 1 ? data.results : old.concat(data.results),
        )
        setNext(data.next)
      })
      .catch(() => ok && error(true))
      .finally(() => ok && loading(false))
    return () => {
      ok = false
    }
  }, [slug, page, attempt])
  return (
    <View style={s.wrap}>
      {!slug && <Text style={s.title}>Journal</Text>}
      {items.map((a) => (
        <View key={a.slug} style={s.item}>
          <Pressable
            disabled={!!slug}
            onPress={() => read(a.slug)}
            style={{ gap: 12 }}
          >
            {a.hero && picture(a.hero)}
            <Text style={s.label}>{a.format.toUpperCase()}</Text>
            <Text style={s.title}>{a.title}</Text>
            <Text style={s.dek}>{a.dek}</Text>
            <Text style={s.byline}>
              {a.authors.join(', ')} / {a.publishedAt.slice(0, 10)}
            </Text>
          </Pressable>
          {a.body?.map((n, i) =>
            n.type === 'list' ? (
              n.children?.map((li, j) => (
                <Text key={i + '-' + j} style={s.text}>
                  {n.tag === 'ol' ? j + 1 + '. ' : '• '}
                  {li.children?.map(inline)}
                </Text>
              ))
            ) : (
              <Text
                selectable
                key={i}
                style={n.type === 'heading' ? s.title : s.text}
              >
                {n.children?.map(inline)}
              </Text>
            ),
          )}
          {a.extras?.map((x, i) => (
            <View key={i} style={s.item}>
              {x.blockType === 'gallery' ? (
                x.photos.map(picture)
              ) : x.blockType === 'spoiler' ? (
                <Pressable onPress={() => show([...reveals, i])}>
                  <Text style={s.link}>{x.warning} · Reveal</Text>
                  {reveals.includes(i) && (
                    <Text style={s.text}>{x.reveal}</Text>
                  )}
                </Pressable>
              ) : (
                <Text style={s.text}>
                  {x.blockType === 'verdict'
                    ? x.score + '/10 · ' + x.rationale
                    : '“' + x.quote + '” — ' + x.attribution}
                </Text>
              )}
            </View>
          ))}
          {a.corrections?.map((x) => (
            <Text key={x.date} style={s.dek}>
              Correction · {x.date.slice(0, 10)} {x.note}
            </Text>
          ))}
          {a.references?.map((r) => (
            <Pressable key={r.key} onPress={() => visit(r.kind, r.key)}>
              <Text style={s.link}>{r.name} →</Text>
            </Pressable>
          ))}
          {a.sources?.map((x) => (
            <Text
              key={x.url}
              style={s.link}
              onPress={() => Linking.openURL(x.url)}
            >
              {x.label} ↗
            </Text>
          ))}
          {a.related?.map((r) => (
            <Text key={r.slug} style={s.link} onPress={() => read(r.slug)}>
              {r.title} →
            </Text>
          ))}
        </View>
      ))}
      {pending ? (
        <Text style={s.dek}>Loading stories…</Text>
      ) : failed ? (
        <Text onPress={() => retry((n) => n + 1)} style={s.link}>
          Journal unavailable · Retry
        </Text>
      ) : next ? (
        <Text style={s.link} onPress={() => more(next)}>
          More stories
        </Text>
      ) : !items.length ? (
        <Text style={s.dek}>No published stories yet.</Text>
      ) : null}
    </View>
  )
}
