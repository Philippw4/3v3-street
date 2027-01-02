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
import { coach, seed } from '../../src/match/ai'
import { appendFileSync } from 'node:fs'
for (const n of [1, 2, 3])
  for (const level of [0, 1, 2, 3])
    for (const k of [47, 193]) {
      test(
        'KI ' + n + 'v' + n + ' Stufe ' + level + ' Seed ' + k,
        () => {
          let physicsMs = 0,
            stepsInFlight = 0
          const measured = {
            clear: () => physics.clear(),
            launch: physics.launch.bind(physics),
            step: () => {
              const then = performance.now()
              const pos = physics.step()
              physicsMs += performance.now() - then
              stepsInFlight++
              return pos
            },
          }
          const m = coach(new Match(measured, n, lineups(n, [[], []]), level, seed(k)))
          let ai = 0,
            steps = 0,
            hk = 0
          const decide = m.think!
          m.think = (game, a) => {
            const t = performance.now()
            decide(game, a)
            ai += performance.now() - t
          }
          const before = performance.now()
          while (m.phase !== 'Ende' && m.time < 600) {
            const flying = m.free && m.live
            const t = flying ? performance.now() : 0
            m.tick()
            if (flying) {
              hk += performance.now() - t
              steps++
            }
          }
          const data = {
            n,
            level,
            k,
            score: m.score,
            seconds: m.time,
            moves: m.moves,
            possessions: m.possessions.length,
            possessionSeconds: m.possessions.reduce((sum, t) => sum + t, 0),
            physicsMs,
            stepsInFlight,
            stats: m.actors.map((a) => ({ name: a.p.name, ...a.stat })),
            ai,
            steps,
            hk,
            ms: performance.now() - before,
          }
          if (process.env.LEAGUE) appendFileSync(process.env.LEAGUE, JSON.stringify(data) + '\n')
          expect(m.phase, JSON.stringify(data)).toBe('Ende')
          expect(Math.max(...m.score)).toBeGreaterThanOrEqual(21)
          for (const a of m.actors) expect(a.s.stamina).toBeGreaterThanOrEqual(0)
        },
        60000,
      )
    }

test('Kontrollierter Ballbesitz der KI zählt Pass und Wurf getrennt', () => {
  physics.clear()
  const m = coach(new Match(physics, 3, lineups(3, [[], []]), 1, () => 0))
  m.set('Live')
  const [guard, wing] = m.actors
  for (const a of m.actors) a.slot.bot = a === guard
  m.time = 1
  m.action(wing.id, 'call')
  m.tick()
  expect(m.pass?.to).toBe(wing)
  expect(guard.stat.passes).toBe(1)
  expect(guard.stat.attempts).toBe(0)
  for (let i = 0; i < 100 && m.pass; i++) m.tick()
  expect(m.owner).toBe(wing.id)
  guard.slot.bot = false
  wing.slot.bot = true
  m.clock = 1.2
  m.random = () => 0.5
  for (let i = 0; i < 130 && !m.shot; i++) m.tick()
  expect(m.shot?.by).toBe(wing)
  expect(wing.stat.attempts).toBe(1)
  expect(wing.stat.passes).toBe(0)
  m.set('Ende')
  const result = m.snapshot()
  expect(result.actors[0].stat?.passes).toBe(1)
  expect(result.actors[1].stat?.attempts).toBe(1)
})
test('Sieben freie Dreier können ein Spiel ohne gegnerischen Ballbesitz beenden', () => {
  physics.clear()
  const m = new Match(physics, 3, lineups(3, [[], []]), 2, () => 0.499)
  const guard = m.actors[0]
  guard.slot.bot = m.actors[1].slot.bot = false
  m.set('Live')
  for (let j = 0; j < 7; j++) {
    expect(m.owner).toBe(guard.id)
    m.action(guard.id, 'shoot')
    for (let i = 0; i < 84; i++) m.tick()
    m.action(guard.id, 'release')
    for (let i = 0; i < 600 && m.score[0] < 3 * (j + 1); i++) m.tick()
    expect(m.score).toEqual([3 * (j + 1), 0])
    for (let i = 0; i < 360 && !m.live && m.phase !== 'Ende'; i++) m.tick()
  }
  expect(m.phase).toBe('Ende')
  for (const bot of m.actors.slice(2)) expect(bot.stat.attempts + bot.stat.passes).toBe(0)
})
