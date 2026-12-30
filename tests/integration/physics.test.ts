import { readFileSync } from 'node:fs'
import { beforeAll, afterAll, expect, test } from 'vitest'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine'
import Havok from '@babylonjs/havok'
import { HavokBall } from '../../src/game/physics/havok'
import { Training } from '../../src/game/simulation/training'
import { roster } from '../../src/game/characters/roster'
import { dt, court } from '../../src/config/game'
import { points } from '../../src/game/rules/shots'
const engine = new NullEngine()
let physics: HavokBall
const idle = { x: 0, z: 0, sprint: false }
beforeAll(async () => {
  const wasmBinary = Uint8Array.from(
    readFileSync('node_modules/@babylonjs/havok/lib/esm/HavokPhysics.wasm'),
  ).buffer
  physics = new HavokBall(engine, await Havok({ wasmBinary }))
})
afterAll(() => {
  physics?.dispose()
  engine.dispose()
})
test.each(roster)('$name trifft Grün im gesamten Feld genau einmal', (player) => {
  const game = new Training(player, physics, () => 1)
  for (const x of [-5.19, -3.35, 0, 2.4, 3.8, court.rim.x, 4.35, 5.19]) {
    for (const z of [-7.19, -3, -0.4, 0, 0.4, 3, 7.19]) {
      game.reset()
      Object.assign(game.state, { x, z })
      game.press()
      for (let i = 0; i < Math.round(player.release / dt); i++) game.tick(idle)
      game.release()
      expect(game.state.feedback).toBe('Perfekt')
      for (let i = 0; i < 4 / dt; i++) game.tick(idle)
      expect(game.state.score, JSON.stringify({ x, z })).toBe(points({ x, z }))
      expect(game.ball.state).toBe('held')
    }
  }
})
test('Boden, Brett und Ring lenken den Ball ab', () => {
  physics.launch({ x: 0, y: 0.15, z: 0 }, { x: 0, y: -4, z: 0 })
  for (let i = 0; i < 8; i++) physics.step()
  expect(physics.step().y).toBeGreaterThan(0.15)
  physics.launch({ x: 4, y: 3.6, z: 0 }, { x: 5, y: 0, z: 0 })
  for (let i = 0; i < 19; i++) physics.step()
  expect(physics.step().x).toBeLessThan(4)
  physics.launch({ ...court.rim, x: court.rim.x - court.rimRadius, y: 3.25 }, { x: 0, y: -3, z: 0 })
  for (let i = 0; i < 12; i++) physics.step()
  expect(physics.step().y).toBeGreaterThan(3.21)
})
