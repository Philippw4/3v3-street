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
