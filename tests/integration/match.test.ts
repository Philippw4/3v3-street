import { readFileSync } from 'node:fs'
import { beforeAll, afterAll, expect, test } from 'vitest'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine'
import Havok from '@babylonjs/havok'
import { HavokBall } from '../../src/game/physics/havok'
import { Match } from '../../src/match/game'
import { lineups, rules } from '../../src/match/model'
const engine = new NullEngine()
let physics: HavokBall
beforeAll(async () => {
  physics = new HavokBall(
    engine,
    await Havok({
      wasmBinary: Uint8Array.from(
        readFileSync('node_modules/@babylonjs/havok/lib/esm/HavokPhysics.wasm'),
      ).buffer,
    }),
  )
})
afterAll(() => {
  physics.dispose()
  engine.dispose()
})
function run(m: Match, n: number) {
  for (let i = 0; i < n; i++) m.tick()
}
function setup(n = 1, live = true) {
  physics.clear()
  const m = new Match(physics, n, lineups(n, [[], []]), 1, () => 0)
  if (live) m.set('Live')
  return m
}
function green(m: Match) {
  const a = m.carrier!
  m.action(a.id, 'shoot')
  run(m, Math.round(a.p.release * 120))
  m.action(a.id, 'release')
}
test('Shoot for Ball, Check, zählender Dreier, Make it take it und Ende', () => {
  const m = setup(2, false)
  run(m, 160)
  expect(m.opening).toBe(true)
  m.action(2, 'steal')
  expect(m.actors[2].steal).toBe(0)
  green(m)
  run(m, 210)
  expect(m.phase).toBe('Check Ball')
  expect(m.clock).toBe(14)
  expect(m.score).toEqual([0, 0])
  run(m, 200)
  green(m)
  run(m, 200)
  expect(m.score).toEqual([3, 0])
  run(m, 300)
  expect(m.owner).toBe(0)
  m.score[0] = 18
  green(m)
  run(m, 260)
  expect(m.phase).toBe('Ende')
  expect(m.score).toEqual([21, 0])
  expect(setup().score).toEqual([0, 0])
})
test('Eröffnung wechselt Team und Schütze nach Fehlversuch', () => {
  const m = setup(3, false)
  run(m, 121)
  m.random = () => 0.999
  for (const id of [0, 3, 1, 4, 2, 5]) {
    expect(m.owner).toBe(id)
    m.action(id, 'shoot')
    m.action(id, 'release')
    for (let i = 0; i < 330 && m.owner < 0; i++) m.tick()
  }
})
test('Anforderung, manueller Pass, Catch-and-Shoot, automatische Auswahl', () => {
  const m = setup(3)
  m.random = () => 0.5
  m.action(1, 'call')
  m.action(0, 'pass', 1)
  expect(m.pass?.to.id).toBe(1)
  m.action(1, 'shoot')
  run(m, 70)
  expect(m.owner).toBe(1)
  expect(m.carrier!.charge).toBeGreaterThan(0)
  m.action(1, 'cancel')
  m.action(1, 'pass')
  expect(m.pass?.to.team).toBe(0)
})
test.each([0, 3])('Nahabschluss für Profil %i', (i) => {
  const m = setup()
  m.carrier!.g.player = m.actors[0].p
  if (i === 3) m.carrier!.g.player = setup(2).actors[3].p
  m.carrier!.s.x = 2.72
  m.action(0, 'finish')
  expect(m.carrier!.finish).toBe(i === 3 ? 'Dunk' : 'Korbleger')
  run(m, 145)
  expect(m.score[0]).toBe(2)
})
test('Shotclock, Aus und neuer Check', () => {
  const m = setup()
  run(m, 1681)
  expect(m.phase).toBe('Zeit ab')
  expect(m.offense).toBe(1)
  run(m, 320)
  m.ball = { x: 5.48, y: 1, z: 0 }
  m.loose({ x: 4, y: 0, z: 0 })
  run(m, 3)
  expect(m.phase).toBe('Aus')
})
test('Steal erzeugt freien Ball, erst Kontrolle wechselt Besitz, Cooldown', () => {
  const m = setup(),
    b = m.actors[1]
  Object.assign(b.s, { x: m.ball.x, z: m.ball.z })
  m.action(1, 'steal')
  expect(m.free).toBe(true)
  expect(b.steal).toBe(rules.stealDelay)
  m.control(b)
  expect(m.clear).toBe(false)
  expect(b.stat.steals).toBe(1)
  m.action(0, 'jump')
  expect(m.actors[0].jump).toBeGreaterThan(0)
})
test('Körperkontakt, Post, Box Out und bewegter Screen', () => {
  const m = setup(2),
    [a, b, c] = m.actors
  a.input.stance = true
  run(m, 40)
  expect(Math.sin(a.s.yaw)).toBeGreaterThan(0.9)
  b.input.stance = true
  c.input.stance = true
  expect(c.mass).toBeGreaterThan(1.3)
  Object.assign(b.s, { x: c.s.x + 0.3, z: c.s.z, vx: 3 })
  m.contact()
  expect(m.phase).toBe('Foul')
  expect(b.stat.fouls).toBe(1)
})
test.each([
  [true, true],
  [false, false],
])('Ringkontakt %s und Clear', (ring, clear) => {
  const m = setup()
  green(m)
  m.ring = ring
  m.board = true
  m.clock = 0.6
  m.control(m.actors[1])
  expect(m.clear).toBe(clear)
  expect(m.clock).toBe(14)
  m.action(1, 'shoot')
  expect(m.actors[1].charge < 0).toBe(clear)
  m.actors[1].s.x = -4
  m.tick()
  expect(m.clear).toBe(false)
})
test('Offensivrebound gibt 14 s, kein Clear. Block nur bei Handkontakt', () => {
  const m = setup(),
    a = m.actors[1]
  green(m)
  m.ring = true
  m.clock = 0.5
  m.control(m.actors[0])
  expect(m.clock).toBe(14)
  expect(m.clear).toBe(false)
  expect(m.actors[0].stat.off).toBe(1)
  green(m)
  a.jump = 0.69
  const hand = a.hand(a.pose(false))
  const v = { x: 0, y: 2, z: 0 }
  m.ball = { ...hand }
  physics.launch(m.ball, v)
  m.flight()
  expect(a.stat.blocks).toBe(1)
  expect(m.free).toBe(true)
})
test('Kein Clear nach Tip-in, Oop nur mit manueller Flugaktion', () => {
  for (const manual of [false, true]) {
    const m = setup(2),
      a = m.actors[1]
    Object.assign(a.s, { x: 2.86, z: 0.2 })
    m.random = () => 0.5
    m.action(0, 'pass', 1)
    expect(m.pass?.kind).toBe('Alley-Oop')
    const count = Math.ceil(m.pass!.duration * 120)
    run(m, count - 29)
    if (manual) m.action(1, 'tip')
    run(m, 31)
    if (manual) {
      expect(a.finish).toBe('Alley-Oop')
      expect(a.charge).toBe(-1)
    } else expect(a.finish).toBe('')
  }
  const m = setup(2)
  green(m)
  const a = m.actors[1]
  Object.assign(a.s, { x: 3, z: 0 })
  m.ring = true
  m.action(1, 'tip')
  m.ball = { x: 3, y: 1.75, z: 0 }
  physics.launch(m.ball, { x: 0, y: -1, z: 0 })
  m.age = 0.8
  m.flight()
  expect(a.finish).toBe('Tip-in')
  expect(m.clear).toBe(false)
})
test('Stehender Screen ist legal, misslungener Steal kostet Ausdauer und bremst', () => {
  const m = setup(2),
    [, a, b] = m.actors
  a.input.stance = true
  Object.assign(a.s, { x: b.s.x + 0.32, z: b.s.z })
  m.contact()
  expect(m.live).toBe(true)
  expect(a.stat.fouls).toBe(0)
  m.random = () => 0.999
  m.action(b.id, 'steal')
  expect(b.stun).toBeGreaterThan(0)
  const energy = b.s.stamina
  expect(energy).toBeLessThan(100)
  run(m, 40)
  const remaining = b.steal
  m.action(b.id, 'steal')
  expect(b.steal).toBe(remaining)
})
test('Druck verkleinert nur die grüne Zone, kontrollierter Pass wird abgefangen', () => {
  const m = setup(2),
    [a, , b] = m.actors
  const green = m.green(a)
  Object.assign(b.s, { x: a.s.x + 0.73, z: a.s.z })
  b.input.stance = true
  expect(m.green(a)).toBeLessThan(green)
  m.action(0, 'pass', 1)
  const p = m.pass!
  m.age = p.duration * 0.21
  Object.assign(b.s, {
    x: p.start.x + 0.21 * (p.end.x - p.start.x),
    z: p.start.z + 0.21 * (p.end.z - p.start.z),
  })
  m.advancePass(p)
  expect(m.owner).toBe(b.id)
  expect(b.stat.steals).toBe(1)
  expect(a.stat.turnovers).toBe(1)
})
test('Direkter Rückpass nur auf Anforderung und nach kontrollierter Annahme', () => {
  for (const cancel of [true, false]) {
    const m = setup(3)
    m.actors[0].slot.bot = m.actors[1].slot.bot = false
    m.random = () => 0.5
    m.action(0, 'pass', 1)
    m.action(1, 'pass', 0)
    if (cancel) m.action(1, 'cancel')
    expect(m.pass?.to.id).toBe(1)
    for (let i = 0; i < 80 && m.owner < 0; i++) m.tick()
    expect(m.owner).toBe(1)
    run(m, 16)
    if (cancel) {
      expect(m.owner).toBe(1)
      expect(m.actors[1].stat.passes).toBe(0)
    } else {
      expect(m.pass?.to.id).toBe(0)
      run(m, 60)
      expect(m.owner).toBe(0)
      expect(m.actors[1].stat.passes).toBe(1)
    }
  }
})
test('Doppelpass hat pro Schritt einen Ball und zwei durchgehende Übergaben', () => {
  const m = setup(3)
  m.random = () => 0.5
  for (const a of m.actors) a.slot.bot = false
  for (const from of [0, 1]) {
    const to = 1 - from
    expect(m.owner).toBe(from)
    const before = m.actors.map((a) => a.stat.passes)
    m.action(from, 'pass', to)
    for (let tick = 0; tick < 100; tick++) {
      const pos = m.ball
      expect(m.owner).toBe(-1)
      expect(m.pass?.to.id).toBe(to)
      m.tick()
      expect(Math.hypot(m.ball.x - pos.x, m.ball.z - pos.z, m.ball.y - pos.y)).toBeLessThan(0.32)
      if (m.owner >= 0) break
    }
    expect(m.owner).toBe(to)
    expect(m.pass).toBeUndefined()
    expect(m.actors[to].pose(true).ball).toEqual(m.ball)
    before[from]++
    expect(m.snapshot().passes).toEqual(before)
    run(m, 12)
  }
  for (const a of m.actors)
    expect(a.stat.steals + a.stat.turnovers + a.stat.assists + a.stat.points).toBe(0)
})
test.each(['Chest', 'Bounce', 'Overhead', 'Push', 'Alley-Oop'])(
  '%s beginnt in der Hand und erreicht den vorgesehenen Höhenbereich',
  (kind) => {
    const m = setup(2),
      [a, b, c] = m.actors
    m.random = () => 0.5
    const d = kind === 'Push' ? 2 : kind === 'Bounce' ? 3.4 : kind === 'Alley-Oop' ? 6.1 : 4.7
    Object.assign(b.s, { x: a.s.x + d, z: 0 })
    Object.assign(c.s, { x: a.s.x + d * 0.5, z: ['Bounce', 'Overhead'].includes(kind) ? 0 : 3 })
    m.action(0, 'pass', 1)
    expect(m.pass?.kind).toBe(kind)
    m.tick()
    expect(a.pose(false).ball).toEqual(m.ball)
    let low = 4,
      high = 0
    while (m.pass) {
      const prev = m.ball
      m.tick()
      expect(Math.hypot(m.ball.x - prev.x, m.ball.z - prev.z, m.ball.y - prev.y)).toBeLessThan(0.36)
      if (m.age > 0.095) {
        low = Math.min(low, m.ball.y)
        high = Math.max(high, m.ball.y)
      }
    }
    if (kind === 'Bounce') expect(low).toBeLessThan(0.18)
    else if (kind === 'Overhead' || kind === 'Alley-Oop') expect(high).toBeGreaterThan(2.5)
    else expect(high).toBeLessThan(2)
  },
)
test('Sehr frühe Freigabe führt den Ball erst zur Wurfhand und landet weich', () => {
  const m = setup(),
    a = m.actors[0]
  m.action(0, 'shoot')
  const origin = m.ball
  m.action(0, 'release')
  expect(m.ball).toEqual(origin)
  while (m.age < 0) {
    const prior = m.ball
    m.tick()
    expect(Math.hypot(m.ball.x - prior.x, m.ball.y - prior.y, m.ball.z - prior.z)).toBeLessThan(0.2)
  }
  expect(a.pose(false).jump).toBeGreaterThan(0.24)
  run(m, 49)
  expect(a.pose(false).jump).toBe(0)
})
