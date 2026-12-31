import { expect, test } from 'vitest'
import { presets, localProfile } from '../../src/config/practice'
import { framing } from '../../src/rendering/camera'
import { court } from '../../src/config/game'
function project(x: number, y: number, z: number, frame: ReturnType<typeof framing>, a: number) {
  const dx = x - frame.x,
    dz = z - frame.z,
    dy = y - frame.y
  const d = dx * Math.sin(frame.yaw) + dz * Math.cos(frame.yaw)
  const w = (d * Math.cos(frame.pitch) - dy * Math.sin(frame.pitch)) * Math.tan(frame.fov / 2)
  return [
    (dx * Math.cos(frame.yaw) - dz * Math.sin(frame.yaw)) / (a * w),
    (d * Math.sin(frame.pitch) + dy * Math.cos(frame.pitch)) / w,
  ]
}
test.each(Object.values(presets))('Sichtbarkeit bei $height m Höhe', (p) => {
  expect(localProfile(JSON.stringify({ camera: p })).camera).toEqual(p)
  for (const aspect of [4 / 3, 16 / 9, 844 / 390, 2.4])
    for (const x of [-5.19, -3.35, 0, 3.925, 5.19])
      for (const z of [-7.19, -2, 0, 2, 7.19]) {
        const f = framing({ player: { x, y: 0, z }, anticipation: 0 }, aspect, p)
        for (const [px, py, pz] of [
          [x, 0, z],
          [x, 2.28, z],
          [court.rim.x, court.rim.y, 0],
        ]) {
          const [u, v] = project(px, py, pz, f, aspect)
          expect(Math.abs(u), JSON.stringify({ x, z, aspect, px })).toBeLessThan(0.88)
          expect(Math.abs(v), JSON.stringify({ x, z, aspect, py })).toBeLessThan(0.85)
        }
      }
})
test('Nahmodus vergrößert die Figur auf dem Smartphone', () => {
  const heights = Object.values(presets).map((p) => {
    const a = 844 / 390
    const f = framing({ player: { x: -3.35, y: 0, z: 0 }, anticipation: 0 }, a, p)
    return (project(-3.35, 1.83, 0, f, a)[1] - project(-3.35, 0, 0, f, a)[1]) * 195
  })
  expect(heights[0]).toBeGreaterThan(heights[1] + 10)
  expect(heights[1]).toBeGreaterThan(heights[2] + 10)
  expect(heights[0]).toBeGreaterThan(155)
})
