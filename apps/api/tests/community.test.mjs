import { test, expect } from 'bun:test'
import { service } from '../index.mjs'
import { open, review, roles } from '../store.mjs'
import { once } from 'node:events'
test('Separate ratings, two levels of comments and operator-reviewed credits', async () => {
  const db = open(':memory:')
  const server = service(db).listen(0, '127.0.0.1')
  await once(server, 'listening')
  try {
    async function call(
      path,
      token = '',
      body,
      method = body ? 'POST' : 'GET',
      status = 200,
    ) {
      const res = await fetch(
        'http://127.0.0.1:' + server.address().port + '/api/' + path,
        {
          method,
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ' + token,
          },
          body: JSON.stringify(body),
        },
      )
      const json = await res.json()
      expect(res.status, JSON.stringify(json).slice(0, 180)).toBe(status)
      return json
    }
    const register = (handle) =>
      call('register', '', {
        handle,
        password: 'test account 123',
        native: true,
      })
    const a = await register('alice'),
      b = await register('bobby')
    const topic = 's01'
    await call('comments', '', { topic, body: 'test' }, 'POST', 401)
    for (const stars of [1, 4])
      await call('ratings', a.token, { topic, stars }, 'PUT')
    await call('ratings', b.token, { topic, stars: 2 }, 'PUT')
    await call('ratings', a.token, { topic: 'power-rangers', stars: 5 }, 'PUT')
    expect(
      (await call('ratings', a.token)).find((x) => x.topic === topic),
    ).toEqual({ topic, average: 3, count: 2, mine: 4 })
    const post = (t, parent = null, key = topic, status = 201) =>
      call(
        'comments',
        t,
        { parent, body: 'Episode 1', topic: key },
        'POST',
        status,
      )
    const root = await post(a.token),
      reply = await post(b.token, root.id)
    await post(a.token, reply.id, topic, 409)
    await post(b.token, root.id, 's02', 409)
    await call('comments/' + root.id, b.token, {}, 'DELETE', 404)
    await call('comments/' + root.id, a.token, {}, 'DELETE')
    expect((await call('comments?topic=s01'))[0].author).toBeUndefined()
    const role = [...roles.keys()][0]
    const c = await call(
      'claims',
      a.token,
      { role, proof: 'https://example.org/artist' },
      'POST',
      201,
    )
    const member = () => call('members/' + a.user.id, b.token)
    expect((await member()).claims).toBeUndefined()
    expect((await member()).verified).toHaveLength(0)
    review(db, c.id, 'approved', 'Identity independently checked')
    expect((await member()).verified[0].id).toBe(role)
    review(db, c.id, 'revoked', 'Testing revocation')
    expect((await member()).verified).toHaveLength(0)
    await call('logout', a.token, {})
    expect(await call('me', a.token)).toBeNull()
    const pr = await call('v1/series?franchiseId=power-rangers')
    expect(pr.count).toBe(26)
    expect(pr.next).toContain('franchiseId=power-rangers')
    expect((await call('v1/seasons?seriesId=pr-mighty-morphin')).count).toBe(3)
    expect((await call('v1/episodes?seasonId=s01')).count).toBe(60)
    expect(
      (await call('v1/guide?series=pr-mighty-morphin&kind=monsters')).some(
        (x) => x.id === 'monsters-pudgy-pig',
      ),
    ).toBe(true)
    const grid = await call('v1/hardcovers/9781684153435')
    expect(grid.issueIds).toContain('go-go-power-rangers-2017-9')
    expect(
      (await call('v1/comics/go-go-power-rangers-2017-9')).hardcoverIds,
    ).toContain(grid.id)
    expect((await call('v1/comics?publisher=BOOM%21%20Studios')).count).toBe(
      261,
    )
    expect((await call('v1/toys')).count).toBe(175)
    expect((await call('v1/guide/s01e02')).groups.monsters[0].id).toBe(
      'monsters-pudgy-pig',
    )
    expect(
      (
        await call('v1/guide/monsters-pudgy-pig')
      ).groups.episode_appearances.some((e) => e.id === 's01e02'),
    ).toBe(true)
    expect((await call('v1/guide?season=beetleborgs&kind=toys')).length).toBe(
      117,
    )
  } finally {
    server.close()
    db.close()
  }
})

test('preview exposes published articles and rejects all writes', async () => {
  const prev = process.env.AMERISATSU_PREVIEW
  const db = open(':memory:')
  process.env.AMERISATSU_PREVIEW = '1'
  const server = service(db).listen(0, '127.0.0.1')
  try {
    await once(server, 'listening')
    const get = (path, method = 'GET') =>
      fetch('http://127.0.0.1:' + server.address().port + '/api/' + path, {
        method,
      })
    for (const method of ['POST', 'PUT', 'DELETE', 'PATCH'])
      expect((await get('register', method)).status).toBe(405)
    const feed = await (await get('v1/posts')).json()
    expect(feed.count).toBeGreaterThan(0)
    const story = await (await get('v1/posts/' + feed.results[0].slug)).json()
    expect(story.body.length).toBeGreaterThan(0)
    expect(JSON.stringify(feed)).not.toContain('editorNotes')
    expect((await get('v1/posts/not-public')).status).toBe(404)
  } finally {
    server.close()
    db.close()
    if (prev === undefined) delete process.env.AMERISATSU_PREVIEW
    else process.env.AMERISATSU_PREVIEW = prev
  }
})
