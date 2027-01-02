import { test, expect } from 'vitest'
import { reaction, coach, seed } from '../../src/match/ai'
import { Match } from '../../src/match/game'
import { lineups, neutral } from '../../src/match/model'
import { court, tuning, dt } from '../../src/config/game'
function make() {
  const m = new Match(
    { clear() {}, launch() {}, step: () => ({ ...court.rim }) },
    1,
    lineups(1, [[], []]),
    1,
    () => 0,
  )
  m.set('Live')
  return m
}
test('Taktik bleibt je Stufe im Reaktionsfenster, Druck verkürzt es', () => {
  const ranges = [
    [700, 1100],
    [450, 750],
    [250, 500],
    [150, 350],
  ]
  for (const [i, [min, max]] of ranges.entries()) {
    expect(reaction(i, 0) * 1000).toBeCloseTo(min)
    expect(reaction(i, 1) * 1000).toBeCloseTo(max)
    expect(reaction(i, 0.5, true)).toBeLessThan(reaction(i, 0.5))
    if (i) expect(reaction(i, 0.5)).toBeLessThan(reaction(i - 1, 0.5))
  }
})
test('Normale KI wartet, steuert dann kontinuierlich mit demselben Bewegungsmodell', () => {
  const m = make()
  m.random = seed(47)
  coach(m)
  const a = m.actors[1],
    human = make().actors[1]
  human.slot.bot = false
  for (let i = 0; i < 100; i++) {
    m.move(a)
    if (i < 54) expect(a.input).toEqual(neutral())
    human.input = { ...a.input }
    m.move(human)
    expect(a.s.x).toBeCloseTo(human.s.x)
    expect(a.s.z).toBeCloseTo(human.s.z)
    expect(Math.hypot(a.s.vx, a.s.vz)).toBeLessThanOrEqual(tuning.speed * tuning.sprint)
    m.time += dt
  }
  expect(Math.hypot(a.s.vx, a.s.vz)).toBeGreaterThan(0)
})
test('Defense richtet aus, jagt nicht von selbst und wechselt seitlich schneller', () => {
  function change(stance: boolean) {
    const m = make(),
      [b, a] = m.actors
    Object.assign(b.s, { x: -1, z: 0.2 })
    Object.assign(a.s, { x: 0, z: 0 })
    a.input.stance = stance
    for (let i = 0; i < 36; i++) m.move(a)
    expect(a.s.x).toBe(0)
    expect(a.s.z).toBe(0)
    expect(Math.sin(a.s.yaw)).toBeGreaterThan(0.9)
    a.input.z = 1
    for (let i = 0; i < 18; i++) m.move(a)
    expect(a.s.vz).toBeGreaterThan(2)
    a.input.z = -1
    for (let i = 0; i < 4; i++) m.move(a)
    return a.s.vz
  }
  expect(change(true)).toBeLessThan(change(false))
})
test('Gute Position stoppt den direkten Drive ohne seitlichen Impuls', () => {
  const m = make(),
    [a, b] = m.actors
  Object.assign(a.s, { x: 0, z: 0, vx: 4, vz: 1 })
  Object.assign(b.s, { x: 0.55, z: 0 })
  b.input.stance = true
  m.contact()
  expect(a.s.vx).toBeLessThan(1)
  expect(a.s.vz).toBe(1)
  expect(b.s.x - 0.55).toBeLessThan(0.03)
  expect(b.s.vx).toBe(0)
})
