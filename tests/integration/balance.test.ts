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
import { roster } from '../../src/game/characters/roster'
const teams: number[][][] = []
for (let i = 0; i < 5; i++) {
  for (let j = i + 1; j < 5; j++) teams.push([[i], [j]])
  const ring = [0, 1, 2, 3, 4].map((k) => (k + i) % 5)
  const [a, b, c, d, e] = ring
  // Each omitted (2v2) or mirrored (3v3) profile yields three distinct partitions.
  teams.push(
    [
      [a, b],
      [c, d],
    ],
    [
      [a, b, c],
      [c, d, e],
    ],
  )
  teams.push(
    [
      [a, c],
      [b, d],
    ],
    [
      [a, d, c],
      [c, b, e],
    ],
  )
  teams.push(
    [
      [a, d],
      [b, c],
    ],
    [
      [a, e, c],
      [c, b, d],
    ],
  )
}
for (const pair of teams)
  for (const level of [0, 1, 2, 3])
    for (const k of [47, 193])
      for (const first of [0, 1]) {
        const n = pair[0].length
        test(
          'Liga ' + JSON.stringify(pair) + ' Stufe ' + level + ' Seed ' + k + ' Start ' + first,
          () => {
            physics.clear()

            const slots = lineups(
              n,
              pair.map((indices) =>
                (first ? indices.slice().reverse() : indices).map((index) => ({
                  index,
                  bot: true,
                  name: roster[index].name,
                })),
              ),
            )
            const random = seed(k)
            let opening = true
            const m = coach(
              new Match(physics, n, slots, level, () => {
                if (opening) {
                  opening = false
                  return first
                }
                return random()
              }),
            )
            // Alternate first live possession independently of shot luck in Shoot for Ball.
            m.check()
            const variants: Record<string, number> = {}
            const finishes = m.actors.map(() => ({ dunks: 0, layups: 0 }))
            while (m.phase !== 'Ende' && m.time < 600) {
              const shot = m.shot
              m.tick()
              if (m.shot && m.shot !== shot) {
                const a = m.shot.by
                if (a.sequence) variants[a.sequence.move] = (variants[a.sequence.move] ?? 0) + 1
                if (a.finish === 'Dunk' || a.finish === 'Alley-Oop') finishes[a.id].dunks++
                else if (a.finish === 'Korbleger') finishes[a.id].layups++
              }
            }
            const data = {
              n,
              level,
              k,
              first,
              score: m.score,
              variants,
              seconds: m.time,
              stats: m.actors.map((a) => ({
                name: a.p.name,
                team: a.team,
                ...a.stat,
                ...finishes[a.id],
              })),
            }
            if (process.env.BALANCE)
              appendFileSync(process.env.BALANCE, JSON.stringify(data) + '\n')
            expect(m.phase, JSON.stringify(data)).toBe('Ende')
            for (const t of [0, 1])
              expect(m.team(t).reduce((s, a) => s + a.stat.points, 0)).toBe(m.score[t])
          },
          60000,
        )
      }
