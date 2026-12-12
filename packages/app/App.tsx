'use client'
import React, { useEffect, useRef, useState } from 'react'
import {
  View,
  Text,
  Image,
  Pressable,
  TextInput,
  ScrollView,
  Platform,
  Modal,
  Linking,
  useWindowDimensions,
  StyleSheet,
  KeyboardAvoidingView,
  BackHandler,
} from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import {
  Zap,
  Menu,
  Star,
  UserRound,
  Boxes,
  Clapperboard,
  UsersRound,
  ChevronLeft,
  ChevronRight,
  X,
  BadgeCheck,
  Search,
} from 'lucide-react-native'
import { resolveAdaptiveNavigationPlacement } from '@amerisatsu/ui/adaptive-navigation'
import { windowSizeClassForWidth } from '@amerisatsu/ui/adaptive-panes/constants'
import { foldLayoutsFromRegions } from '@amerisatsu/ui/adaptive-panes/fold-layout'
import { useReservedRegions } from '@amerisatsu/ui/reserved-regions'
import { useDeviceCapabilities } from '@amerisatsu/ui/device-capabilities'
import {
  ForkSpatialLayout,
  getSpatialForkCapabilities,
} from '@amerisatsu/spatial/ForkSpatialLayout'
import { colors as c } from '@amerisatsu/theme'
import { api, native, session } from '@amerisatsu/auth/client'
import { tablet } from './device'
import {
  actors,
  topics,
  roles,
  toys,
  label,
  type Topic,
  type Post,
  type Rating,
  type Member,
  type Role,
  type Toy,
} from './catalog'

const posters: Record<string, string> = require('@amerisatsu/data/posters.json')
const row = { flexDirection: 'row', alignItems: 'center', gap: 10 } as const
const group = { gap: 14 } as const
const s = StyleSheet.create({
  card: { backgroundColor: c.card, borderRadius: 16, padding: 16, gap: 12 },
  field: {
    backgroundColor: '#101724',
    borderColor: c.line,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: c.ink,
    fontSize: 16,
    minHeight: 48,
  },
  title: {
    fontSize: 30,
    lineHeight: 35,
    fontWeight: '900',
    letterSpacing: -0.8,
    color: c.ink,
  },
  h: { fontSize: 18, lineHeight: 24, fontWeight: '700', color: c.ink },
  text: { fontSize: 15, lineHeight: 22, color: c.ink },
  small: { fontSize: 13, lineHeight: 19, color: c.muted },
  cap: { fontSize: 11, fontWeight: '800', letterSpacing: 1.5, color: c.accent },
  rule: { borderColor: c.line, borderTopWidth: 1, paddingVertical: 12, gap: 6 },
  wrap: { ...row, flexWrap: 'wrap' },
  spread: { ...row, justifyContent: 'space-between' },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 44,
    minHeight: 44,
  },
})
function Button({
  title,
  on,
  primary = false,
}: {
  title: string
  on: () => void
  primary?: boolean
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={on}
      style={({ pressed }) => [
        s.center,
        {
          borderRadius: 12,
          backgroundColor: primary ? c.accent : '#253146',
          paddingHorizontal: 15,
          opacity: pressed ? 0.7 : 1,
        },
      ]}
    >
      <Text style={{ fontWeight: '700', color: primary ? c.paper : c.ink }}>
        {title}
      </Text>
    </Pressable>
  )
}
function field(
  value: string,
  set: (v: string) => void,
  placeholder: string,
  options: React.ComponentProps<typeof TextInput> = {},
) {
  return (
    <TextInput
      accessibilityLabel={placeholder}
      style={s.field}
      value={value}
      onChangeText={set}
      placeholder={placeholder}
      placeholderTextColor={c.muted}
      autoCapitalize="none"
      {...options}
    />
  )
}
function Avatar({ user }: { user?: Member | null }) {
  return (
    <View
      style={[
        s.center,
        { borderRadius: 15, backgroundColor: user?.color || c.line },
      ]}
    >
      {user ? (
        <Text style={s.h}>{user.handle.slice(0, 2).toUpperCase()}</Text>
      ) : (
        <UserRound size={22} color={c.ink} />
      )}
    </View>
  )
}
function Photo({ url, toy = false }: { url?: string; toy?: boolean }) {
  const [failed, fail] = useState(false)
  return (
    <View
      style={[
        s.center,
        {
          aspectRatio: toy ? 1 : 0.71,
          width: '100%',
          borderRadius: 12,
          overflow: 'hidden',
          backgroundColor: toy ? 'white' : c.line,
        },
      ]}
    >
      {url && !failed ? (
        <Image
          style={{ width: '100%', height: '100%' }}
          source={{ uri: posters[url] || url }}
          resizeMode={toy ? 'contain' : 'cover'}
          onError={() => fail(true)}
        />
      ) : (
        <Zap size={32} color={toy ? c.line : c.accent} />
      )}
    </View>
  )
}
const tabs = ['Series', 'Toys', 'Cast'] as const
type Page =
  | (typeof tabs)[number]
  | 'Topic'
  | 'Product'
  | 'Profile'
  | 'Member'
  | 'Claim'
  | 'Actor'
  | 'Guide'
  | 'Entry'
const icons = [Clapperboard, Boxes, UsersRound]
const series = topics.filter((t) => !t.parent)
const byId = (id: string) => topics.find((t) => t.id === id)!
const credit = (r: Role) =>
  r.person + ' · ' + r.role + ' · ' + byId(r.series).name
function Shell() {
  const { width, height } = useWindowDimensions(),
    caps = useDeviceCapabilities(),
    folds = foldLayoutsFromRegions(useReservedRegions())
  const headset =
    !!caps?.isHeadset || (Platform.OS === 'ios' && Platform.isVision)
  const platform =
    Platform.OS === 'ios' || Platform.OS === 'web' || Platform.OS === 'android'
      ? Platform.OS
      : 'other'
  const nav = resolveAdaptiveNavigationPlacement({
    platform,
    sizeClass: windowSizeClassForWidth(width),
    heightDp: height,
    folds,
    isRTL: false,
    isFoldable: caps?.isFoldable,
    isTablet: caps?.isTablet ?? tablet,
    isHeadset: headset,
  })
  const rail = nav.rail
  const hinge = folds.find((f) => f.separating && f.orientation === 'vertical')
  const seam = folds.find((f) => f.separating && f.orientation === 'horizontal')
  const wide = !native && width > 720 && !hinge
  const [path, route] = useState<{ page: Page; id?: string }[]>([
    { page: 'Series' },
  ])
  const { page, id } = path[path.length - 1]
  const [q, search] = useState(''),
    [drawer, show] = useState(false),
    [error, warn] = useState(''),
    [busy, wait] = useState(false)
  const [me, user] = useState<Member | null>(null),
    [members, people] = useState<Member[]>([]),
    [ratings, rate] = useState<Rating[]>([]),
    [posts, thread] = useState<Post[]>([])
  const [name, setName] = useState(''),
    [bio, setBio] = useState(''),
    [color, tint] = useState(''),
    [password, secret] = useState(''),
    [handle, who] = useState(''),
    [signup, join] = useState(false)
  const [proof, url] = useState(''),
    [body, write] = useState(''),
    [reply, target] = useState<string | null>(null),
    [member, view] = useState<Member | null>(null),
    [revision, reload] = useState(0)
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null)
  const refresh = () => reload((r) => r + 1)
  function reset() {
    show(false)
    search('')
    warn('')
    write('')
    target(null)
    url('')
    secret('')
    scroll.current?.scrollTo({ y: 0, animated: false })
  }
  function go(page: Page, id?: string) {
    reset()
    route((old) =>
      tabs.some((t) => t === page) ? [{ page }] : [...old, { page, id }],
    )
  }
  function back() {
    reset()
    route((old) => (old.length > 1 ? old.slice(0, -1) : old))
  }
  useEffect(() => {
    if (Platform.OS !== 'android') return
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (path.length === 1) return false
      back()
      return true
    })
    return () => sub.remove()
  }, [path])
  async function act(fn: () => Promise<void>) {
    if (busy) return
    wait(true)
    warn('')
    try {
      await fn()
      refresh()
    } catch (e) {
      warn((e as Error).message)
    } finally {
      wait(false)
    }
  }
  useEffect(() => {
    let active = true
    Promise.all([
      api<Member | null>('me'),
      api<Rating[]>('ratings'),
      api<Member[]>('members'),
    ])
      .then(([m, r, a]) => {
        if (active) {
          user(m)
          rate(r)
          people(a)
        }
      })
      .catch(
        () =>
          active &&
          warn('Community unavailable. You can still browse the catalog.'),
      )
    return () => {
      active = false
    }
  }, [revision])
  useEffect(() => {
    if (page === 'Profile') {
      setName(me?.name || '')
      setBio(me?.bio || '')
      tint(me?.color || '')
    }
  }, [page, me?.id])
  useEffect(() => {
    let active = true
    if (page === 'Topic')
      api<Post[]>('comments?topic=' + id)
        .then((p) => active && thread(p))
        .catch(() => active && warn('Could not load the discussion.'))
    if (page === 'Member')
      api<Member>('members/' + id)
        .then((m) => active && view(m))
        .catch(() => active && warn('Profile unavailable.'))
    return () => {
      active = false
    }
  }, [page, id, revision])
  useEffect(() => {
    thread([])
    view(null)
  }, [page, id])
  const link = (title: string, href: string) => (
    <Pressable
      accessibilityRole="link"
      onPress={() =>
        Linking.openURL(href).catch(() => warn('Unable to open source.'))
      }
      style={{ paddingVertical: 10 }}
    >
      <Text style={{ color: c.accent, fontWeight: '700' }}>{title} ↗</Text>
    </Pressable>
  )
  const match = (v: string) => v.toLowerCase().includes(q.toLowerCase().trim())
  const query = (hint: string) => (
    <View style={[row, s.field, { paddingVertical: 0 }]}>
      <Search color={c.muted} size={19} />
      <TextInput
        value={q}
        onChangeText={search}
        accessibilityLabel={hint}
        placeholder={hint}
        placeholderTextColor={c.muted}
        style={{ color: c.ink, flex: 1, fontSize: 16, minHeight: 46 }}
      />
      {q ? (
        <Pressable accessibilityLabel="Clear search" onPress={() => search('')}>
          <X color={c.ink} />
        </Pressable>
      ) : null}
    </View>
  )
  const profile = () => go('Profile')
  const avatar = (
    <Pressable accessibilityLabel="My profile" onPress={profile}>
      <Avatar user={me} />
    </Pressable>
  )
  const verified = (m: Member) =>
    m.verified.map((r) => (
      <View style={row} key={r.id}>
        <BadgeCheck color={c.accent} size={18} />
        <Text style={[s.small, { flex: 1, color: c.accent }]}>{credit(r)}</Text>
      </View>
    ))
  const person = (m: Member) => (
    <Pressable onPress={() => go('Member', m.id)} style={row}>
      <Avatar user={m} />
      <View style={{ flex: 1 }}>
        <Text style={s.h}>{m.name}</Text>
        <Text style={s.small}>@{m.handle}</Text>
        {verified(m)}
      </View>
    </Pressable>
  )
  function account() {
    if (!me)
      return (
        <View style={s.card}>
          <Text style={s.h}>
            {signup ? 'Create an account' : 'Welcome back'}
          </Text>
          <Text style={s.small}>
            Rate seasons, join discussions and claim your credits.
          </Text>
          {field(handle, who, 'Handle (letters, numbers, underscores)', {
            autoCorrect: false,
            maxLength: 24,
          })}
          {field(password, secret, 'Password (12+ characters)', {
            secureTextEntry: true,
            maxLength: 128,
          })}
          <Button
            primary
            title={signup ? 'Create account' : 'Sign in'}
            on={() =>
              act(async () => {
                const result = await api(
                  signup ? 'register' : 'login',
                  'POST',
                  { handle, password, native },
                )
                await session(result.token)
                user(result.user)
                back()
              })
            }
          />
          <Button
            title={
              signup ? 'I already have an account' : 'Create a new account'
            }
            on={() => join(!signup)}
          />
        </View>
      )
    return (
      <View style={group}>
        <View style={s.card}>
          {person(me)}
          {field(name, setName, 'Display name', { maxLength: 50 })}
          {field(bio, setBio, 'Bio', { multiline: true, maxLength: 280 })}
          <View style={s.wrap}>
            {['#b32c38', '#3160b6', '#037968', '#81459a', '#b4551d'].map(
              (k) => (
                <Pressable
                  key={k}
                  accessibilityLabel={'Avatar ' + k}
                  onPress={() => tint(k)}
                  style={[
                    s.center,
                    {
                      backgroundColor: k,
                      borderRadius: 14,
                      borderWidth: 2,
                      borderColor: color === k ? c.ink : k,
                    },
                  ]}
                />
              ),
            )}
          </View>
          <Button
            primary
            title="Save profile"
            on={() =>
              act(async () => {
                user(await api('me', 'PUT', { name, bio, color }))
                back()
              })
            }
          />
        </View>
        <Text style={s.h}>My credits</Text>
        {me.claims?.map((cl) => (
          <View key={cl.id} style={s.card}>
            <Text style={s.cap}>{cl.status.toUpperCase()}</Text>
            <Text style={s.text}>
              {roles.find((r) => r.id === cl.role)?.role}
            </Text>
            {cl.status === 'pending' && (
              <>
                <Text style={s.small}>
                  Publish this code on the profile you submitted. A reviewer
                  will check your identity and role.
                </Text>
                <Text selectable style={s.text}>
                  {cl.challenge}
                </Text>
              </>
            )}
          </View>
        ))}
        <Button title="Find a credit to claim" on={() => go('Cast')} />
        <Button
          title="Sign out"
          on={() =>
            act(async () => {
              await api('logout', 'POST', {})
              await session('')
              user(null)
              go('Series')
            })
          }
        />
      </View>
    )
  }
  function product(t: Toy) {
    return (
      <>
        <Text style={s.title}>{t.name}</Text>
        <View style={s.wrap}>
          {t.images.map((u) => (
            <View
              key={u}
              style={{ flexGrow: 1, flexBasis: 220, maxWidth: 450 }}
            >
              <Photo url={u} toy />
            </View>
          ))}
        </View>
        {link('Photos & catalog · Lightning Collectors', t.source)}
        <View style={s.card}>
          {Object.entries(t.facts).map(([key, v]) => (
            <View key={key} style={s.rule}>
              <Text style={s.small}>{key}</Text>
              <Text selectable style={s.text}>
                {v}
              </Text>
            </View>
          ))}
          {!Object.keys(t.facts).length && (
            <Text style={s.small}>
              See the original listing for specifications.
            </Text>
          )}
          {t.manufacturerPage && link('Hasbro listing', t.manufacturerPage)}
        </View>
        {t.seasons.map((k) => (
          <Button key={k} title={label(byId(k))} on={() => go('Topic', k)} />
        ))}
      </>
    )
  }
  const score = (r?: Rating) =>
    r
      ? r.average.toFixed(1) +
        ' / 5  ·  ' +
        r.count +
        (r.count === 1 ? ' rating' : ' ratings')
      : 'No ratings yet'
  function discussion(t: Topic) {
    const rating = ratings.find((r) => r.topic === t.id)
    const vote = (stars: number) =>
      me
        ? act(async () => {
            await api('ratings', stars ? 'PUT' : 'DELETE', {
              topic: t.id,
              stars,
            })
          })
        : profile()
    const composer = (
      <View style={group}>
        {field(body, write, reply ? 'Write a reply' : 'Start a conversation', {
          multiline: true,
          maxLength: 2000,
        })}
        <View style={s.wrap}>
          <Button
            primary
            title={reply ? 'Send reply' : 'Post comment'}
            on={() =>
              act(async () => {
                await api('comments', 'POST', {
                  topic: t.id,
                  parent: reply,
                  body,
                })
                write('')
                target(null)
              })
            }
          />
          {reply && (
            <Button
              title="Cancel"
              on={() => {
                target(null)
                write('')
              }}
            />
          )}
        </View>
      </View>
    )
    const post = (p: Post) => (
      <View key={p.id} style={[s.rule, { paddingLeft: p.parent ? 24 : 0 }]}>
        {p.author && person(p.author)}
        <Text style={s.small}>{new Date(p.created).toLocaleString()}</Text>
        <Text selectable style={s.text}>
          {p.body}
        </Text>
        {p.author && (
          <View style={s.wrap}>
            {!p.parent && (
              <Button
                title="Reply"
                on={() => (me ? target(p.id) : profile())}
              />
            )}{' '}
            {me?.id === p.author.id && (
              <Button
                title="Delete"
                on={() =>
                  act(async () => {
                    await api('comments/' + p.id, 'DELETE', {})
                    target(null)
                  })
                }
              />
            )}
          </View>
        )}
        {reply === p.id && composer}
      </View>
    )
    return (
      <View style={s.card}>
        <Text style={s.h}>Rate this {t.parent ? 'season' : 'series'}</Text>
        <View style={s.wrap}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Pressable
              key={n}
              accessibilityLabel={n + ' stars'}
              onPress={() => vote(n)}
              style={s.center}
            >
              <Star
                size={30}
                color={c.accent}
                fill={n <= (rating?.mine || 0) ? c.accent : 'transparent'}
              />
            </Pressable>
          ))}
        </View>
        <View style={s.spread}>
          <Text style={s.small}>{score(rating)}</Text>
          {rating?.mine && <Button title="Clear" on={() => vote(0)} />}
        </View>
        <View style={s.spread}>
          <Text style={s.h}>Discussion</Text>
          <Button title="Refresh" on={refresh} />
        </View>
        {me ? (
          !reply && composer
        ) : (
          <Button title="Sign in to join" on={profile} />
        )}
        {posts
          .filter((p) => !p.parent)
          .reverse()
          .map((p) => (
            <View key={p.id}>
              {post(p)}
              {posts.filter((r) => r.parent === p.id).map(post)}
            </View>
          ))}
      </View>
    )
  }
  function detail(t: Topic) {
    const children = topics.filter((x) => x.parent === t.id)
    return (
      <>
        <View style={[row, { alignItems: 'flex-start' }]}>
          <View style={{ width: '29%', maxWidth: 178 }}>
            <Photo url={t.cover} />
          </View>
          <View style={{ flex: 1, gap: 8 }}>
            <Text style={s.cap}>
              {t.year} / {t.parent ? 'SEASON' : 'SERIES'}
            </Text>
            <Text style={s.title}>{label(t)}</Text>
            {!!t.description && <Text style={s.text}>{t.description}</Text>}
            {link('Series source', t.source)}
          </View>
        </View>
        {(t.parent || t.id !== 'power-rangers') && (
          <Button
            title="Browse encyclopedia by category"
            on={() => go('Guide', t.id)}
          />
        )}
        {discussion(t)}
        {!!children.length && (
          <>
            <Text style={s.h}>Seasons · {children.length}</Text>
            {children.map((a) => (
              <Pressable
                key={a.id}
                style={[s.card, s.spread]}
                onPress={() => go('Topic', a.id)}
              >
                <View style={{ flex: 1 }}>
                  <Text style={s.h}>{label(a)}</Text>
                  <Text style={s.small}>
                    {a.episodes.length} episodes ·{' '}
                    {score(ratings.find((r) => r.topic === a.id))}
                  </Text>
                </View>
                <ChevronRight color={c.muted} />
              </Pressable>
            ))}
          </>
        )}
        {!!t.episodes.length && (
          <>
            <Text style={s.h}>Episodes · {t.episodes.length}</Text>
            {t.episodes.map(([n, title, date, path, source]) => (
              <View key={path} style={s.rule}>
                <Text style={s.small}>
                  E{n} / {date}
                </Text>
                {itemButton(
                  t.parent === 'power-rangers'
                    ? path.split('/')[2]
                    : t.parent + '-' + path.split('/')[4],
                  title,
                )}
              </View>
            ))}
          </>
        )}
      </>
    )
  }
  const [limit, more] = useState(24),
    [month, choose] = useState(0)
  useEffect(() => {
    more(24)
  }, [q, page, month])
  const size = hinge ? width - hinge.x - hinge.width : width - (rail ? 72 : 0)
  const cardWidth = Math.max(
    102,
    (Math.min(size, 1192) - 40) /
      Math.max(1, Math.floor((Math.min(size, 1192) - 30) / 155)) -
      11,
  )
  function grid(items: (Topic | Toy)[]) {
    return (
      <>
        <View style={[s.wrap, { alignItems: 'flex-start', rowGap: 24 }]}>
          {items.slice(0, limit).map((item) => {
            const toy = 'images' in item
            return (
              <Pressable
                key={item.id}
                onPress={() => go(toy ? 'Product' : 'Topic', item.id)}
                style={({ pressed }) => ({
                  width: cardWidth,
                  gap: 6,
                  opacity: pressed ? 0.75 : 1,
                })}
              >
                <Photo url={toy ? item.images[0] : item.cover} toy={toy} />
                <Text style={[s.text, { fontWeight: '700' }]}>
                  {toy ? item.name : label(item)}
                </Text>
                <Text style={s.small}>
                  {toy
                    ? [
                        item.facts['Release Date'],
                        item.facts['Initial Suggested Retail Price'],
                      ]
                        .filter(Boolean)
                        .join(' · ')
                    : [
                        item.year,
                        ratings
                          .find((r) => r.topic === item.id)
                          ?.average.toFixed(1),
                      ]
                        .filter(Boolean)
                        .join('  ★ ')}
                </Text>
              </Pressable>
            )
          })}
        </View>
        {items.length > limit && (
          <Button title="Show more" on={() => more(limit + 24)} />
        )}
        {!items.length && <Text style={s.small}>No matching entries</Text>}
      </>
    )
  }
  function actor() {
    const a = actors.find((x) => x.id === id)!
    const links = roles.filter((x) => x.person === a.name)
    const episodes = topics.flatMap((t) =>
      t.episodes
        .filter((e) => a.episodes.includes(e[3].split('/')[2]))
        .map((e) => ({ t, e })),
    )
    return (
      <>
        <View style={row}>
          {a.image && (
            <View style={{ width: '30%', maxWidth: 180 }}>
              <Photo url={a.image} />
            </View>
          )}
          <View style={{ flex: 1, gap: 8 }}>
            <Text style={s.title}>{a.name}</Text>
            {a.disputed && (
              <Text style={s.small}>
                Birthday under review · sources disagree
              </Text>
            )}
            {a.birthday && (
              <Text style={s.text}>
                Birthday ·{' '}
                {a.birthday.length === 5
                  ? new Date(
                      '2000-' + a.birthday + 'T12:00:00',
                    ).toLocaleDateString('en-US', {
                      month: 'long',
                      day: 'numeric',
                    })
                  : a.birthday}
              </Text>
            )}
            <Text style={s.small}>{a.credits.join(' · ')}</Text>
          </View>
        </View>
        {actorsVerified(a.name)}
        {a.socials.length > 0 && (
          <View style={s.card}>
            <Text style={s.h}>Public accounts</Text>
            {a.socials.map((u) => (
              <View key={u}>
                {link(u.replace(/^https?:\/\/(www\.)?/, ''), u)}
              </View>
            ))}
          </View>
        )}
        <View style={s.wrap}>
          {a.seasons.map((k) => (
            <Button key={k} title={label(byId(k))} on={() => go('Topic', k)} />
          ))}
        </View>
        {links.map((r) => (
          <Button
            key={r.id}
            title={'Claim credit · ' + r.role}
            on={() => go('Claim', r.id)}
          />
        ))}
        <View style={s.card}>
          <Text style={s.h}>Sources</Text>
          {a.sources.map((u, i) => (
            <View key={u}>{link(i + 1 + ' · ' + u.split('/')[2], u)}</View>
          ))}
        </View>
        {!!episodes.length && (
          <>
            <Text style={s.h}>Episode credits · {episodes.length}</Text>
            {episodes.slice(0, limit).map(({ t, e }) => (
              <View key={e[3]} style={s.rule}>
                {itemButton(
                  e[3].split('/')[2],
                  t.id.toUpperCase() + ' E' + e[0] + ' · ' + e[1],
                )}
              </View>
            ))}
            {limit < episodes.length && (
              <Button title="More episodes" on={() => more(limit + 24)} />
            )}
          </>
        )}
      </>
    )
  }
  function actorsVerified(name: string) {
    return members
      .filter((m) => m.verified.some((r) => r.person === name))
      .map((m) => (
        <View key={m.id} style={s.card}>
          {person(m)}
        </View>
      ))
  }
  type Entry = {
    id: string
    name: string
    kind: string
    story: string[]
    image?: string
    groups: Record<string, { name: string; id: string }[]>
    sources: string[]
    date?: string
    seasons: string[]
  }
  const [entries, index] = useState<Entry[]>([]),
    [entry, open] = useState<Entry | null>(null),
    [filter, filterBy] = useState('')
  useEffect(() => {
    let active = true
    if (page === 'Guide') {
      index([])
      filterBy(id === 'toys' ? 'toys' : '')
      api<Entry[]>('v1/guide' + (id && id !== 'toys' ? '?season=' + id : ''))
        .then((items) => active && index(items))
        .catch(() => active && warn('Guide unavailable.'))
    }
    if (page === 'Entry') {
      open(null)
      api<Entry>('v1/guide/' + encodeURIComponent(id!))
        .then((item) => active && open(item))
        .catch(() => active && warn('Entry unavailable.'))
    }
    return () => {
      active = false
    }
  }, [id, page, revision])
  useEffect(() => more(24), [filter])
  const itemButton = (key: string, title: string) => (
    <Pressable key={key} style={[s.rule, row]} onPress={() => go('Entry', key)}>
      <Text style={[s.text, { flex: 1 }]}>{title}</Text>
      <ChevronRight size={18} color={c.muted} />
    </Pressable>
  )
  function guide() {
    const rows = entries.filter(
      (e) => (!filter || e.kind === filter) && match(e.name),
    )
    return (
      <>
        <Text style={s.title}>
          {id && id !== 'toys' ? label(byId(id)) : 'Encyclopedia'}
        </Text>
        {query('Find an entry')}
        <ScrollView horizontal contentContainerStyle={row}>
          {['', ...new Set(entries.map((e) => e.kind))].map((k) => (
            <Button
              key={k}
              title={k ? k[0].toUpperCase() + k.slice(1) : 'All'}
              primary={filter === k}
              on={() => filterBy(k)}
            />
          ))}
        </ScrollView>
        <Text style={s.cap}>{rows.length} ENTRIES</Text>
        {rows
          .slice(0, limit)
          .map((e) => itemButton(e.id, e.name + '  ·  ' + e.kind))}
        {rows.length > limit && (
          <Button title="More entries" on={() => more(limit + 24)} />
        )}
      </>
    )
  }
  function article(e: Entry) {
    return (
      <>
        <Text style={s.cap}>
          {e.kind.toUpperCase()} {e.date}
        </Text>
        <Text style={s.title}>{e.name}</Text>
        {e.image && (
          <Image
            source={{ uri: e.image }}
            style={{ width: '100%', height: 200 }}
            resizeMode="contain"
          />
        )}
        {e.story.filter(Boolean).map((p, i) => (
          <Text style={s.text} key={i}>
            {p}
          </Text>
        ))}
        <View style={s.wrap}>
          {e.seasons
            .filter((k) => byId(k))
            .map((k) => (
              <Button
                key={k}
                title={label(byId(k))}
                on={() => go('Topic', k)}
              />
            ))}
        </View>
        {Object.entries(e.groups)
          .filter(([, xs]) => xs.length)
          .map(([k, xs]) => (
            <View style={s.card} key={k}>
              <Text style={s.cap}>
                {k.replaceAll('_', ' ').toUpperCase()} · {xs.length}
              </Text>
              {xs.map((x) => itemButton(x.id, x.name))}
            </View>
          ))}
        <Text style={s.h}>Sources</Text>
        {e.sources.map((u, i) => (
          <View key={i}>{link(u.split('/')[2], u)}</View>
        ))}
      </>
    )
  }
  function content() {
    switch (page) {
      case 'Guide':
        return guide()
      case 'Entry':
        return entry ? (
          article(entry)
        ) : (
          <Text style={s.small}>Loading entry…</Text>
        )
      case 'Profile':
        return account()
      case 'Member':
        return member ? (
          <View style={s.card}>
            {person(member)}
            <Text style={s.text}>{member.bio}</Text>
          </View>
        ) : (
          <Text style={s.small}>Loading profile…</Text>
        )
      case 'Product':
        return product(toys.find((t) => t.id === id)!)
      case 'Topic':
        return detail(byId(id!))
      case 'Actor':
        return actor()
      case 'Claim': {
        const r = roles.find((x) => x.id === id)!
        return (
          <View style={s.card}>
            <Text style={s.cap}>PERFORMER VERIFICATION</Text>
            <Text style={s.h}>{credit(r)}</Text>
            {link('Credit source', r.source)}
            <Text style={s.text}>
              If you played this role, submit your public profile or agency
              page. We’ll give you a code to post there for manual review. Never
              upload personal documents.
            </Text>
            {me ? (
              <>
                {field(proof, url, 'https://…', {
                  keyboardType: 'url',
                  autoCorrect: false,
                })}
                <Button
                  title="Request verification"
                  primary
                  on={() =>
                    act(async () => {
                      await api('claims', 'POST', { role: r.id, proof })
                      go('Profile')
                    })
                  }
                />
              </>
            ) : (
              <Button title="Sign in first" on={profile} />
            )}
          </View>
        )
      }
      case 'Cast': {
        const known = new Set(actors.map((a) => a.name))
        const list = [
          ...actors
            .filter(
              (a) =>
                match([a.name, ...a.credits].join(' ')) &&
                (!month || Number(a.birthday?.slice(-5, -3)) === month),
            )
            .sort((a, b) =>
              month
                ? (a.birthday || '')
                    .slice(-2)
                    .localeCompare((b.birthday || '').slice(-2))
                : 0,
            ),
          ...roles.filter(
            (r) => !month && !known.has(r.person) && match(credit(r)),
          ),
        ]
        return (
          <>
            <Text style={s.title}>Cast directory</Text>
            {query('Search actor or character')}
            <Text style={s.cap}>BIRTHDAYS</Text>
            <ScrollView horizontal contentContainerStyle={row}>
              {[
                'All',
                'Jan',
                'Feb',
                'Mar',
                'Apr',
                'May',
                'Jun',
                'Jul',
                'Aug',
                'Sep',
                'Oct',
                'Nov',
                'Dec',
              ].map((m, i) => (
                <Button
                  key={m}
                  title={m}
                  primary={month === i}
                  on={() => choose(i)}
                />
              ))}
            </ScrollView>
            {list.slice(0, limit).map((a) => (
              <Pressable
                key={a.id}
                style={[s.card, s.spread]}
                onPress={() => go('person' in a ? 'Claim' : 'Actor', a.id)}
              >
                {'image' in a && a.image && (
                  <View style={{ width: 54 }}>
                    <Photo url={a.image} />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={s.h}>{'person' in a ? a.person : a.name}</Text>
                  <Text style={s.small}>
                    {'person' in a
                      ? a.role
                      : [a.birthday, ...a.credits].filter(Boolean).join(' · ')}
                  </Text>
                </View>
                <ChevronRight color={c.muted} />
              </Pressable>
            ))}
            {!list.length && <Text style={s.small}>No matching credits</Text>}
            {limit < list.length && (
              <Button title="More credits" on={() => more(limit + 24)} />
            )}
          </>
        )
      }
      case 'Toys':
        return (
          <>
            <Text style={s.cap}>COLLECTOR GUIDE / HASBRO</Text>
            <Text style={s.title}>Lightning Collection</Text>
            <Button
              title="All toy lines · 613 archive entries"
              on={() => go('Guide', 'toys')}
            />
            {query('Figure, wave, barcode or item number')}
            {grid(
              toys.filter((t) =>
                match([t.name, ...Object.values(t.facts)].join(' ')),
              ),
            )}
            {link(
              'Images and release data · Lightning Collectors',
              'https://lightningcollectors.com/',
            )}
          </>
        )
      default:
        return (
          <>
            <Text style={s.cap}>
              AMERICAN TOKUSATSU / {series.length} SERIES
            </Text>
            <Text style={s.title}>Explore the archive</Text>
            {query('Search series and seasons')}
            <Button title="Browse the encyclopedia" on={() => go('Guide')} />
            {grid((q ? topics : series).filter((t) => match(label(t))))}
            {link('Episode data & posters · TVmaze', 'https://www.tvmaze.com/')}
          </>
        )
    }
  }
  const logo = (
    <Pressable onPress={() => go('Series')} style={row}>
      <Zap fill={c.accent} color={c.accent} size={28} />
      <Text
        style={[
          s.h,
          { fontWeight: '900', letterSpacing: 1.2, fontStyle: 'italic' },
        ]}
      >
        AMERISATSU
      </Text>
    </Pressable>
  )
  const menu = (
    <Pressable
      accessibilityLabel="Open menu"
      style={s.center}
      onPress={() => show(true)}
    >
      <Menu color={c.ink} />
    </Pressable>
  )
  const navigation = (vertical: boolean) =>
    tabs.map((t, i) => {
      const Icon = icons[i],
        selected = t === path[0].page,
        color = selected ? c.accent : c.muted
      return (
        <Pressable
          key={t}
          accessibilityRole="button"
          accessibilityState={{ selected }}
          onPress={() => go(t)}
          style={[
            s.center,
            {
              flexDirection: vertical ? 'column' : 'row',
              gap: 5,
              paddingHorizontal: 5,
            },
          ]}
        >
          <Icon color={color} size={22} />
          <Text
            style={{ fontSize: vertical ? 11 : 15, fontWeight: '700', color }}
          >
            {t}
          </Text>
        </Pressable>
      )
    })
  const directory = (
    <ScrollView
      style={{ backgroundColor: c.card }}
      contentContainerStyle={{ padding: 18, gap: 12 }}
    >
      <Text style={s.cap}>SERIES INDEX</Text>
      {series.map((t) => (
        <Pressable key={t.id} onPress={() => go('Topic', t.id)} style={s.rule}>
          <Text style={s.text}>{t.name}</Text>
        </Pressable>
      ))}
    </ScrollView>
  )
  const split = hinge && hinge.x > 250 && size > 285
  const main = (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: c.paper }}
    >
      <View
        style={[
          s.spread,
          {
            paddingHorizontal: 16,
            paddingVertical: 12,
            borderBottomWidth: 1,
            borderColor: c.line,
          },
        ]}
      >
        {logo}
        {wide && <View style={row}>{navigation(false)}</View>}
        {!rail && (
          <View style={row}>
            {!native && !wide && menu}
            {avatar}
          </View>
        )}
      </View>
      {error !== '' && (
        <Pressable
          onPress={() => {
            warn('')
            refresh()
          }}
          style={s.card}
        >
          <Text style={{ color: c.alert }}>{error} · Retry</Text>
        </Pressable>
      )}
      {busy && <Text style={s.cap}>Saving…</Text>}
      <ScrollView
        ref={scroll}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: 18,
          gap: 18,
          paddingBottom: 60,
          maxWidth: 1192,
          width: '100%',
          alignSelf: 'center',
        }}
      >
        {path.length > 1 && (
          <Pressable onPress={back} style={[row, { minHeight: 44 }]}>
            <ChevronLeft color={c.muted} />
            <Text style={s.small}>Back</Text>
          </Pressable>
        )}
        {content()}
      </ScrollView>
      {!rail && !wide && (
        <View
          style={[
            s.spread,
            {
              backgroundColor: c.card,
              paddingHorizontal: 18,
              paddingVertical: 7,
            },
          ]}
        >
          {navigation(true)}
          {native && menu}
        </View>
      )}
    </KeyboardAvoidingView>
  )
  return (
    <ForkSpatialLayout
      panel={
        headset && getSpatialForkCapabilities().metaSpatialWindows
          ? directory
          : null
      }
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: c.paper }}>
        <View
          style={{
            flexDirection: nav.position === 'left' ? 'row-reverse' : 'row',
            flex: 1,
            marginTop: seam ? seam.y + seam.height : 0,
          }}
        >
          {split ? (
            <View style={{ width: hinge.x, marginRight: hinge.width }}>
              {directory}
            </View>
          ) : null}
          <View
            style={{
              flex: 1,
              marginLeft:
                hinge && !split && size > hinge.x ? hinge.x + hinge.width : 0,
              marginRight: hinge && !split && size <= hinge.x ? size : 0,
            }}
          >
            {main}
          </View>
          {rail && (
            <ScrollView
              style={{ maxWidth: 72, backgroundColor: c.card }}
              contentContainerStyle={{
                flexGrow: 1,
                width: 72,
                alignItems: 'center',
                paddingTop: 14,
                paddingBottom: 20,
                gap: 14,
              }}
            >
              {avatar}
              <View style={{ flex: 1 }} />
              {navigation(true)}
              <View style={{ marginTop: 26 }}>{menu}</View>
            </ScrollView>
          )}
        </View>
        <Modal
          animationType="fade"
          transparent
          visible={drawer}
          onRequestClose={() => show(false)}
        >
          <View
            style={{ flex: 1, flexDirection: 'row', backgroundColor: '#0009' }}
          >
            <SafeAreaView
              style={{ backgroundColor: c.card, width: '82%', maxWidth: 360 }}
            >
              <View style={{ padding: 18, gap: 18 }}>
                <View style={s.spread}>
                  {logo}
                  <Pressable
                    accessibilityLabel="Close menu"
                    style={s.center}
                    onPress={() => show(false)}
                  >
                    <X color={c.ink} />
                  </Pressable>
                </View>
                <Button
                  title={me ? '@' + me.handle : 'Sign in or register'}
                  on={profile}
                />
                {tabs.map((t) => (
                  <Button key={t} title={t} on={() => go(t)} />
                ))}
              </View>
              {directory}
            </SafeAreaView>
            <Pressable
              style={{ flex: 1 }}
              accessibilityLabel="Dismiss"
              onPress={() => show(false)}
            />
          </View>
        </Modal>
      </SafeAreaView>
    </ForkSpatialLayout>
  )
}
export function App() {
  return (
    <SafeAreaProvider>
      <Shell />
    </SafeAreaProvider>
  )
}
