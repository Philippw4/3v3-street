import { expect, test } from 'vitest'
import { court, dt, tuning } from '../../src/config/game'
import { localProfile } from '../../src/config/practice'
import { roster } from '../../src/game/characters/roster'
import { BasketGate, judge } from '../../src/game/rules/shots'
import { Training } from '../../src/game/simulation/training'
import { playerPose } from '../../src/game/simulation/pose'
import { broadcast, framing, BroadcastCamera } from '../../src/rendering/camera'
const idle = { x: 0, z: 0, sprint: false }
const run = { x: 1, z: 0, sprint: true }
const game = (i = 0) =>
  new Training(roster[i], { launch() {}, step: () => ({ ...court.rim }), clear() {} })
test('Keine Drift oder Sprintkosten an der Wand, freie Tangente', () => {
  const g = game()
  for (let i = 0; i < 120; i++) g.tick({ ...run, x: 0.005 })
  expect(g.state.x).toBe(tuning.spawn)
  for (let i = 0; i < 240; i++) g.tick(run)
  const { stamina, stride } = g.state
  expect(g.state.vx).toBe(0)
  for (let i = 0; i < 60; i++) g.tick(run)
  expect(g.state.stamina).toBeCloseTo(stamina + 8)
  expect(g.state.stride).toBe(stride)
  expect(g.state.motion).toBe('Idle')
  g.tick({ ...run, z: 1 })
  expect(g.state.vx).toBe(0)
  expect(g.state.vz).toBeGreaterThan(0)
})
test('Bremsweg, Umkehr und maximaler Drehwinkel', () => {
  const g = game()
  for (let i = 0; i < 120; i++) g.tick(run)
  const x = g.state.x
  for (let i = 0; i < 60; i++) g.tick(idle)
  expect(g.state.x - x).toBeLessThan(0.22)
  expect(g.state.vx).toBe(0)
  const angle = g.state.yaw
  g.tick({ ...run, x: -1 })
  expect(g.state.vx).toBeLessThan(0)
  expect(Math.abs(g.state.yaw - angle)).toBeLessThanOrEqual(dt * tuning.turnRate + 1e-8)
})
test('Alle Profile behalten den Ball beim Sprinten, Wenden und im Stand', () => {
  for (let j = 0; j < roster.length; j++) {
    const g = game(j)
    let min = 2,
      max = 0
    for (let i = 0; i < 360; i++) {
      g.tick(i < 120 ? idle : i < 180 ? run : { ...run, x: -1 })
      const { ball } = playerPose(g)
      min = Math.min(min, ball.y)
      max = Math.max(max, ball.y)
    }
    expect(min).toBeGreaterThanOrEqual(tuning.radius)
    expect(min).toBeLessThan(0.15)
    expect(max).toBeGreaterThan(0.8)
    expect(g.ball.state).toBe('held')
  }
})
test('Haltedauer über zwei lange Frames, Abbruch lässt anderen Finger aktiv', () => {
  const g = game()
  g.tick(run)
  g.press(200)
  for (let i = 0; i < 60; i++) g.tick(idle)
  g.release(900)
  expect(g.state.feedback).toBe('Perfekt')
  g.reset()
  g.tick(run)
  g.press(0)
  g.cancelShot()
  g.release(1000)
  expect(g.state.vx).toBeGreaterThan(0)
  expect(g.ball.state).toBe('held')
})
test('Fünf Timingstufen und exakte Grenzwerte pro Profil', () => {
  for (const p of roster)
    expect(
      [0.7, 0.914, 0.915, 1.085, 1.086, 1.25].map(
        (t) => judge(p, idle, p.release * t, () => 1).feedback,
      ),
    ).toEqual(['Zu früh', 'Leicht zu früh', 'Perfekt', 'Perfekt', 'Leicht zu spät', 'Zu spät'])
})
test('Handposition und Havok-Start stimmen auch am Brett überein', () => {
  for (let i = 0; i < 5; i++)
    for (const x of [-3.35, 3.925, 4.33, 5.19]) {
      const g = game(i)
      g.state.x = x
      g.press(0)
      g.syncHold(g.releaseTime * 1000)
      const pose = playerPose(g)
      expect(Math.hypot(pose.x - pose.ball.x, pose.z - pose.ball.z)).toBeLessThan(0.33)
      g.release()
      if (g.ball.state !== 'flight') throw Error('kein Flug')
      for (const key of ['x', 'y', 'z'] as const)
        expect(g.ball.pos[key]).toBeCloseTo(pose.ball[key], 8)
      expect(playerPose(g).x).toBeCloseTo(pose.x, 8)
    }
})
test('Rückfall von unten gesperrt, schneller Abstieg nur einmal, Randfehler ohne Punkt', () => {
  const low = { ...court.rim, y: 2.6 },
    high = { ...court.rim, y: 3.6 }
  const bad = new BasketGate()
  expect(bad.cross(low, high)).toBe(false)
  expect(bad.cross(high, low)).toBe(false)
  const gate = new BasketGate()
  expect(gate.cross(high, low)).toBe(true)
  expect(gate.cross(high, low)).toBe(false)
  const afterRim = new BasketGate()
  expect(afterRim.cross({ ...high, z: 0.28 }, { ...low, z: 0.28 })).toBe(false)
  expect(afterRim.cross(high, court.rim)).toBe(false)
  expect(afterRim.cross(court.rim, low)).toBe(true)
})
test('Defekte lokale Profile dürfen Regeln und Grenzen nicht überschreiben', () => {
  expect(localProfile('{').camera).toEqual(broadcast)
  const p = localProfile(
    '{"camera":{"zoom":22,"maxZoom":1.1,"height":-1,"fov":"bad"},"quality":"bad","practice":{"speed":20,"power":111}}',
  )
  expect(p.camera).toMatchObject({ zoom: 1.1, height: 1.15, fov: 42 })
  expect(p.quality).toBe('Medium')
  expect(p.practice.speed).toBe(5)
  expect(p.practice).not.toHaveProperty('power')
})
test('Kamera bleibt bei einer Wende begrenzt und lässt sich zurücksetzen', () => {
  const camera = new BroadcastCamera()
  const player = { x: 0, y: 0, z: 0 }
  const start = { ...camera.frame({ player, anticipation: 0 }, 2, broadcast, dt) }
  const next = camera.frame({ player: { ...player, z: 7 }, anticipation: 0 }, 2, broadcast, dt)
  expect(Math.abs(next.z - start.z)).toBeLessThanOrEqual(broadcast.tracking * dt + 1e-6)
  camera.reset()
  expect(camera.frame({ player, anticipation: 0 }, 2, broadcast, dt)).toEqual(start)
})
test('Kamera A hält Spieler und Ring im Bild, auch an den Ecken', () => {
  for (const aspect of [4 / 3, 16 / 9, 844 / 390, 2.4])
    for (const x of [-5.19, -3.35, 1.6, 3.925, 5.19])
      for (const z of [-7.19, 0, 7.19]) {
        const player = { x, y: 0, z }
        const a = framing({ player, anticipation: 1 }, aspect, broadcast)
        for (const point of [player, { ...player, y: 2.25 }, court.rim]) {
          const dx = point.x - a.x,
            dz = point.z - a.z,
            dy = point.y - a.y
          const f = dx * Math.sin(a.yaw) + dz * Math.cos(a.yaw)
          const k = (f * Math.cos(a.pitch) - dy * Math.sin(a.pitch)) * Math.tan(a.fov / 2)
          const u = (dx * Math.cos(a.yaw) - dz * Math.sin(a.yaw)) / (k * aspect)
          const v = (f * Math.sin(a.pitch) + dy * Math.cos(a.pitch)) / k
          expect(Math.abs(u)).toBeLessThan(0.88)
          expect(Math.abs(v)).toBeLessThan(0.85)
        }
      }
})
test('Langes Halten landet ohne Zwangsabwurf, danach wird noch geworfen', () => {
  const g = game()
  g.press(0)
  g.syncHold(2500)
  expect(playerPose(g).lift).toBe(0)
  expect(g.ball.state).toBe('charging')
  g.release(2500)
  expect(g.state.feedback).toBe('Zu spät')
  expect(g.ball.state).toBe('flight')
})
test('Wurf aus dem Move bleibt bei 30 bis 144 Hz am Green-Fenster synchron', () => {
  for (let i = 0; i < 5; i++)
    for (const fps of [30, 60, 144])
      for (const speed of [0.7, 1, 1.3])
        for (const kind of ['cross', 'spin', 'stepback', 'legs', 'behind', 'hesitation'] as const) {
          const g = game(i)
          g.practice.shotSpeed = speed
          expect(g.releaseTime).toBeCloseTo(g.player.release / speed, 8)
          g.action({ kind, axis: 0, dir: 1 }, idle)
          g.press(0)
          const target = g.releaseTime * 0.915
          let ticks = 0
          for (let frame = 1; ticks < Math.floor(target / dt); frame++) {
            const time = Math.min(frame / fps, target)
            while (ticks < Math.floor(time / dt)) {
              g.tick(idle)
              ticks++
            }
            g.syncHold(time * 1000)
          }
          g.syncHold(target * 1000)
          const f = playerPose(g)
          expect(g.dribble.active).toBeUndefined()
          expect(f.lift).toBe(1)
          g.release(target * 1000)
          expect(g.state.feedback).toBe('Perfekt')
          expect(g.ball).toMatchObject({ state: 'flight', age: -0 })
          if (g.ball.state === 'flight') {
            for (const k of ['x', 'y', 'z'] as const)
              expect(g.ball.pos[k]).toBeCloseTo(f.ball[k], 8)
          }
        }
})
