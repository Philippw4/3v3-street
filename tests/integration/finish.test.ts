import { readFileSync } from 'node:fs'
import { beforeAll, afterAll, expect, test } from 'vitest'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine'
import Havok from '@babylonjs/havok'
import { HavokBall } from '../../src/game/physics/havok'
import { Match } from '../../src/match/game'
import { lineups } from '../../src/match/model'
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
import { roster } from '../../src/game/characters/roster'
import { encode, decode } from '../../src/network/protocol'
import { dunks, layups } from '../../src/match/finish'
const samples: [number, number, number, number, number?][] = [
  [0, 2.7, -0.64, 0],
  [2, 2.7, 0.64, 0],
  [0, 2.6, 0, 2],
  [0, 2.55, 0, 2, 1.1],
  [0, 4.35, 0.8, 0],
  [0, 1.8, 0, 0],
  [2, 3.04, 0, 0],
  [0, 2.74, 0, 0, 0.76],
  [1, 2.79, 0, 4],
  [4, 2.78, 0, 0],
  [4, 3.25, 0, 0],
  [3, 2.65, 0, 4],
  [3, 4.32, 0.68, 0],
  [3, 2.89, 0, 0],
]
function scene(i: number) {
  const m = setup()
  const [p, x, z, vx, guard] = samples[i],
    a = m.actors[0]
  a.g.player = roster[p]
  Object.assign(a.s, { x, z, vx, yaw: Math.atan2(x - 3.925, z) })
  if (guard) Object.assign(m.actors[1].s, { x: x + guard, z })
  m.ball = a.pose(true).ball
  if (i === 13) {
    m.ball.y = 2.39
    a.catchTime = 0.2
    a.catchPoint = m.ball
    m.finish(a, 'Alley-Oop')
  } else m.action(0, 'finish')
  return m
}
;[...layups, ...dunks].forEach((move, i) =>
  test(move + ' · eine durchgängige Flugbahn bis zum Korb', () => {
    const m = scene(i),
      a = m.actors[0]
    expect(a.sequence?.move).toBe(move)
    expect(decode(encode(m.snapshot())).finishLabel).toBe(i < 8 ? 'Korbleger' : 'Dunk')
    let max = 0,
      board = false
    for (let j = 0; j < 175 && m.live; j++) {
      const old = m.ball
      m.tick()
      board ||= m.board
      max = Math.max(max, Math.hypot(m.ball.x - old.x, m.ball.y - old.y, m.ball.z - old.z))
      if (a.wind) {
        expect(a.pose(true).ball).toEqual(m.ball)
        expect(a.charge).toBe(-1)
      }
    }
    expect(max).toBeLessThan(0.25)
    if (i < 2) expect(board).toBe(true)
    expect(m.score).toEqual([2, 0])
    expect(a.stat.attempts).toBe(1)
    expect(a.stat.made).toBe(1)
  }),
)
test('Keine Fern-Dunks, erschöpfte Spieler legen ab und freie Abschlüsse können verfehlen', () => {
  const m = setup(),
    a = m.actors[0]
  a.g.player = roster[3]
  m.action(0, 'finish')
  expect(a.wind).toBe(0)
  Object.assign(a.s, { x: 2.8, stamina: 2 })
  m.random = () => 0.999
  m.action(0, 'finish')
  expect(a.finish).toBe('Korbleger')
  run(m, 142)
  expect(a.stat.made).toBe(0)
})
test.each([0, 8])('Timing am Ball erlaubt einen echten Block %i', (i) => {
  const m = scene(i),
    b = m.actors[1]
  b.g.player = roster[3]
  Object.assign(b.s, { x: i === 0 ? 3.8 : 3.95, z: i === 0 ? -0.6 : -0.45, yaw: Math.PI / 2 })
  run(m, 16)
  m.action(1, 'jump')
  run(m, 49)
  expect(b.stat.blocks).toBe(1)
  expect(m.score).toEqual([0, 0])
  expect(m.shot?.blocked).toBe(true)
})
