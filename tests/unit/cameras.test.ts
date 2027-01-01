import { expect, test } from 'vitest'
import { presets, localProfile } from '../../src/config/practice'
import { framing, BroadcastCamera } from '../../src/rendering/camera'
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
        const f = framing({ player: { x, y: 0, z }, anticipation: 1 }, aspect, p)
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
  expect(heights[0]).toBeGreaterThan(heights[1] + 42)
  expect(heights[1]).toBeGreaterThan(heights[2] + 42)
  expect(heights[0]).toBeGreaterThan(240)
})
test.each(Object.values(presets))('Dribbling und Wurf blicken zum Korb bei $distance m', (p) => {
  for (const aspect of [4 / 3, 16 / 9, 844 / 390, 2.4])
    for (const x of [-5.19, -3.35, 0, 3.925, 5.19])
      for (const z of [-7.19, 0, 7.19]) {
        const player = { x, y: 0, z }
        for (const anticipation of [0, 0.25, 0.5, 0.75, 1]) {
          const f = framing({ player, anticipation }, aspect, p)
          expect(Object.values(f).every(Number.isFinite)).toBe(true)
          expect(f.yaw).toBeCloseTo((p.yaw * Math.PI) / 180)
          expect(f.x).toBeLessThan(x - 2)
          expect(Math.abs(f.z)).toBeLessThan(8.35)
          for (const y of [0, 2.1]) {
            const [u, v] = project(x, y, z, f, aspect)
            expect(Math.max(Math.abs(u), Math.abs(v))).toBeLessThan(0.91)
          }
        }
      }
})
test('Freie Kamera beim Dribbeln, Zoomgrenzen wirken nur am Anschlag', () => {
  const subject = { player: { x: -3.35, y: 0, z: 0 }, anticipation: 0 }
  const camera = (options: Partial<typeof presets.Balanced>) =>
    framing(subject, 2, { ...presets.Balanced, ...options })
  for (const key of [
    'height',
    'distance',
    'yaw',
    'pitch',
    'fov',
    'zoom',
    'offsetX',
    'offsetY',
  ] as const)
    expect(camera({ [key]: presets.Balanced[key] + 0.1 })).not.toEqual(camera({}))
  expect(camera({ zoom: 0.7, minZoom: 0.9 })).toEqual(camera({ zoom: 0.9 }))
  expect(camera({ zoom: 1.2, maxZoom: 1.05 })).toEqual(camera({ zoom: 1.05 }))
})
test('Tracking und Glättung steuern den Nachlauf getrennt', () => {
  const delta = (tracking: number, smoothing: number) => {
    const follow = new BroadcastCamera()
    const frame = (x: number) =>
      follow.frame(
        { player: { x, y: 0, z: 0 }, anticipation: 0 },
        2,
        { ...presets.Balanced, tracking, smoothing },
        1 / 60,
      ).x
    const start = frame(0)
    return frame(1) - start
  }
  expect(delta(20, 50)).toBeGreaterThan(delta(4, 50))
  expect(delta(20, 50)).toBeGreaterThan(delta(20, 150))
})
test('An der Grundlinie bleibt der Blick vor dem Korbständer', () => {
  for (const p of Object.values(presets))
    for (const z of [-7, -2, 0, 2, 3.2, 4, 7]) {
      const f = framing({ player: { x: 5.19, y: 0, z }, anticipation: 0 }, 844 / 390, p)
      expect(f.x).toBeLessThan(5.9)
    }
})
test('Alle Brettecken, sechs Figuren und hoher Ball im Querformat', () => {
  for (const a of [4 / 3, 568 / 260, 844 / 390, 932 / 320]) {
    const team = [
      [-5, -6],
      [-4, 6],
      [-1, 0],
      [4, 2],
      [5, -5],
      [2, 6],
    ].map(([x, z]) => ({ x, y: 0, z }))
    const ball = { x: 1, y: 5.7, z: 1 }
    for (const player of team) {
      const f = framing(
        { player, participants: team, ball, anticipation: 0.55, safeFraction: 0.05 },
        a,
        { ...presets.Balanced, height: 3.89 },
      )
      for (const { x, y, z } of [
        ...team,
        ...team.map((p) => ({ ...p, y: 2.22 })),
        ball,
        ...[-0.9, 0.9].flatMap((z) => [2.9, 3.95].map((y) => ({ x: 4.33, y, z }))),
      ]) {
        const [u, v] = project(x, y, z, f, a)
        expect(Math.abs(u)).toBeLessThan(0.86)
        expect(Math.abs(v)).toBeLessThan(0.85)
      }
    }
  }
})
