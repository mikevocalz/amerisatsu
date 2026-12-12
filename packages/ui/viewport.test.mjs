import { test, expect } from 'bun:test'
import { snapshot } from './reserved-regions.web'

test('fold snapshots stay stable until the hinge moves or posture changes', () => {
  const posture = { type: 'folded' }
  const left = { left: 0, right: 400, top: 0, bottom: 750 }
  const right = { left: 422, right: 822, top: 0, bottom: 750 }
  let segments = [left, right]
  const env = globalThis
  const old = env.window
  const prior = env.navigator.devicePosture
  try {
    env.window = {
      viewport: {
        get segments() {
          return segments.map((r) => ({ ...r }))
        },
      },
    }
    env.navigator.devicePosture = posture
    const book = snapshot()
    expect(snapshot()).toBe(book)
    expect(book[0]).toMatchObject({ width: 22, x: 400, separating: true })
    posture.type = 'continuous'
    const flat = snapshot()
    expect(flat).not.toBe(book)
    expect(flat[0]?.separating).toBe(false)
    expect(snapshot()).toBe(flat)
    segments = [
      { ...left, bottom: 360 },
      { ...left, top: 390 },
    ]
    const stacked = snapshot()
    expect(stacked[0]).toMatchObject({ height: 30, orientation: 'horizontal' })
    expect(snapshot()).toBe(stacked)
    segments = []
    expect(snapshot()).toHaveLength(0)
    expect(snapshot()).toBe(snapshot())
  } finally {
    if (old === undefined) delete env.window
    else env.window = old
    if (prior === undefined) delete env.navigator.devicePosture
    else env.navigator.devicePosture = prior
  }
})
