import { tuning as t, type V } from '../../config/game'
import { releasePoint } from '../rules/shots'
import type { Training } from './training'

import { handling, mix } from './handling'
import { smooth as ease } from './dribble'
export function playerPose(game: Training) {
  const { state: s, player: p, ball: b } = game
  const flight = b.state === 'flight'
  const age = flight ? b.age : 0
  const progress =
    b.state === 'charging' ? game.preparation : flight ? 1 + Math.min(0, age) / t.gather : 0
  const gather = ease(progress / 0.72)
  const land = flight ? ease(age / 0.36) : 0
  const reach = gather * (1 - land)
  const lift = ease((progress - 0.52) / 0.48) * (1 - land)
  const foot = handling(game)
  const jump = 0.265 * lift
  const flex =
    0.135 * Math.sin(Math.PI * gather) +
    (b.state === 'charging' && b.windup > 0 ? 0.045 * ease(b.time / 0.08) * (1 - gather) : 0) +
    (flight ? 0.087 * ease((age - 0.22) / 0.15) * (1 - ease((age - 0.37) / 0.25)) : 0)
  const yaw = s.yaw + foot.open * -Math.sin(s.yaw)
  const start = flight ? b.start : releasePoint(s, p)
  const a = yaw,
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
  const bx = mix(foot.x, handX, gather)
  const bz = mix(foot.z, handZ, gather) - 0.15 * Math.sin(Math.PI * gather)
  const by = mix(foot.y, start.y - 0.43 * (1 - lift), gather)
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
  return { x, z, ball, jump, reach, lift, bx, by, bz, foot, flex, yaw }
}
