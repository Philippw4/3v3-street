import { clamp, tuning as t, type V } from '../../config/game'
import { releasePoint } from '../rules/shots'
import type { Training } from './training'

const ease = (v: number) => {
  const a = clamp(v, 0, 1)
  return a * a * (3 - 2 * a)
}
const mix = (a: number, b: number, k: number) => a + (b - a) * k
export function playerPose(game: Training) {
  const { state: s, player: p, ball: b } = game
  const flight = b.state === 'flight'
  const age = flight ? b.age : 0
  const progress =
    b.state === 'charging' ? game.preparation : flight ? 1 + Math.min(0, age) / t.gather : 0
  const gather = ease(progress / 0.77)
  const land = flight ? ease(age / 0.4) : 0
  const reach = gather * (1 - land)
  const lift = ease((progress - 0.58) / 0.42) * (1 - land)
  const jump = 0.235 * lift - 0.085 * Math.sin(Math.PI * gather) - 0.035 * s.brake
  const start = flight ? b.start : releasePoint(s, p)
  const a = s.yaw,
    cos = Math.cos(a),
    sin = Math.sin(a)
  const side = -p.hand
  // In player space forward is -Z. Move the whole shooting pose into the
  // gather, keeping the ball at the shooting shoulder even at the baseline.
  const handX = side * 0.16,
    handZ = -0.26
  const offsetX = (flight && age >= 0 ? b.plantX : start.x - s.x) - (cos * handX + sin * handZ)
  const offsetZ = (flight && age >= 0 ? b.plantZ : start.z - s.z) - (-sin * handX + cos * handZ)
  const pivot = reach
  const x = s.x + offsetX * pivot
  const z = s.z + offsetZ * pivot
  const apex = (0.99 - 0.16 * s.intensity) * game.practice.bounce * (p.height / 183)
  const u = 2 * s.bounce - 1
  const height = t.radius + (apex - t.radius) * (1 - u * u)
  const bx = mix(side * (0.4 * p.width + 0.048), handX, gather)
  const bz = mix(-0.27 - 0.18 * s.intensity, handZ, gather)
  const by = mix(height, start.y - 0.43 * (1 - lift), gather)
  let ball: V = { x: x + cos * bx + sin * bz, y: by, z: z - sin * bx + cos * bz }
  if (flight && age >= 0) ball = b.pos
  else if (s.returning) {
    const k = ease(Math.max(gather, 1 - s.rebound / t.recover))
    ball = {
      x: mix(s.returning.x, ball.x, k),
      y: mix(s.returning.y, ball.y, k) + 0.55 * Math.sin(k * Math.PI),
      z: mix(s.returning.z, ball.z, k),
    }
  }
  return { x, z, ball, jump, reach, lift, bx, by, bz }
}
