import { test, expect } from 'vitest'
import { Scene } from '@babylonjs/core/scene'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine'
import { avatar } from '../../src/rendering/player'
import { Shapes, Vector3 } from '../../src/rendering/shapes'
import { Training } from '../../src/game/simulation/training'
import { playerPose } from '../../src/game/simulation/pose'
import { roster } from '../../src/game/characters/roster'
import { court, tuning } from '../../src/config/game'
const idle = { x: 0, z: 0, sprint: false }
test('Abstand der Ballmitte zu Bein- und Rumpf-Meshes während der Übergabe', () => {
  const engine = new NullEngine()
  try {
    for (const p of roster) {
      const scene = new Scene(engine)
      const s = new Shapes(scene)
      s.ink = () => s.mat('#ffffff')
      const rig = avatar(s, p)
      const legs = rig.hips.getChildMeshes()
      expect(legs.length).toBeGreaterThanOrEqual(6)
      const g = new Training(p, { launch() {}, step: () => ({ ...court.rim }), clear() {} })
      const ball = new Vector3(),
        closest = new Vector3()
      const torso = rig.body.getChildMeshes(true)
      expect(torso.length).toBeGreaterThan(0)
      const geometry = [...legs, ...torso].map((part) => {
        const indices = part.getIndices()!
        const positions = part.getVerticesData('position')!
        const vertices = Array.from({ length: positions.length / 3 }, () => new Vector3())
        return { part, indices, positions, vertices }
      })
      for (const input of [idle, { x: 1, z: 0.4, sprint: true }, { x: -0.7, z: 1, sprint: true }])
        for (const dir of [-1, 1] as const)
          for (const kind of [
            'legs',
            'cross',
            'behind',
            'spin',
            'hesitation',
            'stepback',
            'doubleCross',
            'sizeUp',
            'inOut',
            'sideHop',
            'retreat',
            'runningCross',
          ] as const) {
            g.reset()
            if (input.sprint) for (let i = 0; i < (input.x > 0 ? 36 : 55); i++) g.tick(input)
            if (dir === -1) g.dribble.hand = p.hand === 1 ? -1 : 1
            expect(g.action({ kind, dir, axis: 0.31 }, input)).toBe(true)
            let min = 2,
              worst = 0
            while (g.dribble.active) {
              const f = playerPose(g)
              rig.animate(f, g.state.intensity, g.state.stride, g.state.brake, 0, false)
              ball.set(f.bx, f.by, f.bz)
              for (const { part, indices, positions, vertices } of geometry) {
                const m = part.computeWorldMatrix(true)
                for (let j = 0; j < vertices.length; j++) {
                  const i = j * 3
                  Vector3.TransformCoordinatesFromFloatsToRef(
                    positions[i],
                    positions[i + 1],
                    positions[i + 2],
                    m,
                    vertices[j],
                  )
                }
                for (let i = 0; i < indices.length; i += 3) {
                  const a = vertices[indices[i]],
                    b = vertices[indices[i + 1]],
                    c = vertices[indices[i + 2]]
                  if (
                    Math.min(a.x, b.x, c.x) > ball.x + 0.2 ||
                    Math.max(a.x, b.x, c.x) < ball.x - 0.2 ||
                    Math.min(a.z, b.z, c.z) > ball.z + 0.2 ||
                    Math.max(a.z, b.z, c.z) < ball.z - 0.2
                  )
                    continue
                  const d = Vector3.ProjectOnTriangleToRef(ball, a, b, c, closest)
                  if (d < min) {
                    min = d
                    worst = g.dribble.phase
                  }
                }
              }
              g.tick(input)
            }
            expect
              .soft(min, p.name + ' ' + dir + ' ' + kind + ' ' + worst.toFixed(2))
              .toBeGreaterThan(tuning.radius)
          }
      scene.dispose()
    }
  } finally {
    engine.dispose()
  }
}, 120000)
