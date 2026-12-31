import { readFileSync } from 'node:fs'
import { beforeAll, afterAll, expect, test } from 'vitest'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine'
import Havok from '@babylonjs/havok'
import { HavokBall } from '../../src/game/physics/havok'
import { Training } from '../../src/game/simulation/training'
import { roster } from '../../src/game/characters/roster'
import { dt, court } from '../../src/config/game'
import { BasketGate, points } from '../../src/game/rules/shots'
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
test('Grüne Würfe an Brett, Grundlinie und Ecken bei beiden Bogen-Grenzen', () => {
  for (const pl of roster)
    for (const arc of [0.95, 1.05])
      for (const x of [-5.19, 3.55, 3.925, 4.33, 5.19])
        for (const z of [-7.19, -1.5, -0.75, 0, 0.75, 1.5, 7.19]) {
          const g = new Training(pl, physics, () => 1)
          g.practice.arc = arc
          Object.assign(g.state, { x, z })
          g.press(0)
          g.release(pl.release * 1000 * (arc === 0.95 ? 0.915 : 1.085))
          for (let i = 0; i < 4 / dt; i++) g.tick(idle)
          expect(g.state.score, JSON.stringify({ name: pl.name, x, z, arc })).toBe(
            x < 0 || Math.abs(z) > 6.6 ? 3 : 2,
          )
          expect(g.ball.state).toBe('held')
        }
}, 30000)
test.each([
  { name: 'Ring', x: 3.59, vx: 0.37, vy: 0.2 },
  { name: 'Brett', x: 3.91, vx: 0.73, vy: 0.65 },
])('Einzelwertung nach echtem Kontakt mit $name', ({ name, x, vx, vy }) => {
  let prev = { x, y: 3.55, z: 0 }
  physics.launch(prev, { x: vx, y: vy, z: 0 })
  const gate = new BasketGate()
  let hit = false,
    points = 0
  for (let i = 0; i < 170; i++) {
    const next = physics.step()
    if (
      name === 'Ring'
        ? next.y > prev.y && prev.y < 3.19 && prev.y > 3.05
        : prev.x > 4.165 && next.x < prev.x
    )
      hit = true
    if (gate.cross(prev, next)) {
      expect(hit).toBe(true)
      points++
    }
    prev = next
  }
  expect(points).toBe(1)
})
test('Echter Havok-Rückfall von unten bleibt ohne Punkt', () => {
  let prev = { ...court.rim, y: 2.7 }
  physics.launch(prev, { x: 0, y: 4, z: 0 })
  const gate = new BasketGate()
  let above = false
  for (let i = 0; i < 120; i++) {
    const next = physics.step()
    if (next.y > court.rim.y) above = true
    expect(gate.cross(prev, next)).toBe(false)
    prev = next
  }
  expect(above).toBe(true)
})
test.each(roster)(
  '$name trifft nach Sprint, Handwechsel und laufendem Stepback genau einmal',
  (player) => {
    for (const kind of ['sprint', 'cross', 'stepback'] as const) {
      const g = new Training(player, physics, () => 1)
      g.state.x = -1.85
      if (kind === 'sprint') {
        for (let i = 0; i < 40; i++) g.tick({ x: 1, z: 0, sprint: true })
      } else {
        g.action({ kind, axis: 0.27, dir: 1 }, idle)
        while (g.dribble.phase < 0.63) g.tick(idle)
      }
      g.press(0)
      for (let i = 1; i <= Math.round(player.release / dt); i++) {
        g.tick(idle)
        g.syncHold(i * dt * 1000)
      }
      const value = kind === 'stepback' ? 3 : 2
      expect(points(g.state)).toBe(value)
      g.release(player.release * 1000)
      expect(g.state.feedback).toBe('Perfekt')
      expect(g.ball.state).toBe('flight')
      for (let i = 0; i < 480; i++) g.tick(idle)
      expect(g.state.score).toBe(value)
      expect(g.ball.state).toBe('held')
    }
  },
)
test.each(roster)(
  '$name trifft nach Behind, Stepback und sofortigem Wurf bei beiden Tempogrenzen',
  (player) => {
    for (const speed of [0.7, 1.3]) {
      const g = new Training(player, physics, () => 1)
      g.practice.shotSpeed = speed
      g.action({ kind: 'behind', axis: 0.2, dir: -1 }, idle)
      while (g.dribble.phase < 0.27) g.tick(idle)
      expect(g.action({ kind: 'stepback', axis: 0.2, dir: 1 }, idle)).toBe(true)
      while (g.dribble.active?.kind === 'behind') g.tick(idle)
      expect(g.dribble.active?.kind).toBe('stepback')
      g.press(0)
      for (let i = 1; i <= Math.floor(g.releaseTime / dt); i++) {
        g.tick(idle)
        g.syncHold(i * dt * 1000)
      }
      g.release(g.releaseTime * 1000)
      expect(g.state.feedback).toBe('Perfekt')
      for (let i = 0; i < 480; i++) g.tick(idle)
      expect(g.state.score).toBe(3)
      expect(g.ball.state).toBe('held')
    }
  },
)
