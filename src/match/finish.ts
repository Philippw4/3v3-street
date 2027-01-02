import { court, clamp, dt, tuning, type V } from '../config/game'
import { smooth } from '../game/simulation/dribble'
import { mix } from '../game/simulation/handling'
import type { playerPose } from '../game/simulation/pose'
import type { Actor } from './model'
const { rim } = court
type Pose = ReturnType<typeof playerPose>
export const layups = [
  'Rechts',
  'Links',
  'Finger Roll',
  'Eurostep',
  'Reverse Layup',
  'Floater',
  'Power Layup',
  'Kontaktkorbleger',
] as const
export const dunks = [
  'Einhändig',
  'Beidhändig',
  'Power Dunk',
  'Tomahawk',
  'Reverse Dunk',
  'Alley-Oop Dunk',
] as const
type Move = (typeof layups)[number] | (typeof dunks)[number] | 'Tip-in'
export function selectFinish(a: Actor, b: Actor, pressure: number, special = '') {
  const { p, s } = a
  const dx = rim.x - s.x,
    d = Math.hypot(dx, s.z),
    toward = (dx * s.vx - s.z * s.vz) / Math.max(0.15, d)
  const gap = Math.hypot(b.s.x - s.x, b.s.z - s.z)
  const behind = dx < -0.06
  const contact = gap < 0.42 * (p.width + b.p.width) && !b.stun
  const front = (b.s.x - s.x) * dx - (b.s.z - s.z) * s.z > 0
  const hand = Math.abs(s.z) > 0.32 ? -Math.sign(s.z) : p.hand
  const skill = p.stats[6],
    big = p.height > 190,
    strong = p.width > 1.06
  const runway = clamp(toward / 4, 0, 1)
  const oop = special === 'Alley-Oop'
  const leap =
    skill + (p.height - 180) * 0.38 + runway * 17 - pressure * (front ? 14 : 7) - (contact ? 6 : 0)
  const dunk =
    special !== 'Tip-in' &&
    s.stamina > 13 &&
    !s.tired &&
    d < 1.38 + runway * 0.36 + (oop ? 0.18 : 0) &&
    (oop || leap >= 87 || (skill >= 65 && runway > 0.77 && pressure < 0.12 && d < 1.03 && !behind))
  let move: Move
  if (special === 'Tip-in') move = 'Tip-in'
  else if (dunk) {
    if (oop) move = 'Alley-Oop Dunk'
    else if (behind && big) move = 'Reverse Dunk'
    else if (skill === 100 && runway > 0.58 && !contact) move = 'Tomahawk'
    else if (strong && skill >= 75 && (contact || runway > 0.82 || d < 0.8)) move = 'Power Dunk'
    else if (skill >= 85 && (strong || runway < 0.86)) move = 'Beidhändig'
    else move = 'Einhändig'
  } else if (behind) move = 'Reverse Layup'
  else if (contact) move = 'Kontaktkorbleger'
  else if (d > 1.8 || (d > 1.52 && pressure > 0.58)) move = 'Floater'
  else if (strong && d < 1.13) move = 'Power Layup'
  else if (front && pressure > 0.24 && toward > 1.25 && p.stats[5] >= 90) move = 'Eurostep'
  else if (toward > 1.55 && pressure < 0.24) move = 'Finger Roll'
  else move = hand === 1 ? 'Rechts' : 'Links'
  return { move, dunk, hand, d, toward, contact, pressure }
}
export function gather(a: Actor, pick: ReturnType<typeof selectFinish>) {
  const { move, dunk, hand, d } = pick
  const start: Pose = a.pose(true)
  const air = move === 'Alley-Oop Dunk' || move === 'Tip-in'
  const reverse = move.startsWith('Reverse')
  const power = move.startsWith('Power')
  const two = power || move === 'Beidhändig' || move === 'Alley-Oop Dunk'
  const duration = air
    ? 0.18
    : move === 'Eurostep'
      ? 0.53
      : move === 'Floater'
        ? 0.35
        : power
          ? 0.45
          : dunk
            ? 0.43
            : 0.39
  const angle = Math.atan2(start.z, start.x - rim.x)
  const targetAngle = reverse ? -hand * 1.52 : Math.abs(angle) < 1.55 ? -hand * 1.72 : angle
  const radius = dunk
    ? 0.47
    : move === 'Floater'
      ? Math.max(1.45, d - 0.28)
      : move === 'Finger Roll'
        ? 1.13
        : 1.04
  const x = rim.x + radius * Math.cos(targetAngle),
    z = radius * Math.sin(targetAngle)
  const yaw = Math.PI / 2 - targetAngle + (reverse ? hand * 2.52 : hand * (two ? 0 : 0.24))
  const turn = yaw - start.yaw
  const peak = dunk
    ? 1.08 + (a.p.stats[6] - 65) * 0.002
    : move === 'Floater'
      ? 0.34
      : power
        ? 0.61
        : 0.51
  return {
    ...pick,
    start,
    air,
    reverse,
    power,
    two,
    duration,
    peak,
    dx: x - start.x,
    dz: z - start.z,
    turn: Math.atan2(Math.sin(turn), Math.cos(turn)),
    stop: 1,
    tried: 0,
  }
}
export type Sequence = ReturnType<typeof gather>
export function stepFinish(a: Actor, q: Sequence) {
  const t = 1 - a.wind / q.duration,
    prev = Math.max(0, t - dt / q.duration)
  const step = smooth(t) - smooth(prev)
  const cut = (v: number) =>
    q.move === 'Eurostep' ? 0.31 * Math.sin(v * 2 * Math.PI) * Math.sin(v * Math.PI) : 0
  a.s.x += q.dx * step
  a.s.z += q.dz * step + q.hand * (cut(t) - cut(prev))
  a.s.yaw = q.start.yaw + q.turn * smooth(t)
  a.s.vx = a.s.vz = 0
}
export function locate(f: Pose, ball: V) {
  const x = ball.x - f.x,
    z = ball.z - f.z,
    c = Math.cos(f.yaw),
    s = Math.sin(f.yaw)
  f.bx = c * x - s * z
  f.bz = s * x + c * z
  f.by = ball.y
  f.ball = ball
}
export function finishPose(a: Actor, f: Pose, q: Sequence) {
  const { hand: h, move, dunk, start, power, reverse, two } = q
  const u = Math.min(q.stop, 1 - a.wind / q.duration)
  const land = a.follow ? 1 - a.follow / 0.38 : 0
  const release = smooth((u - 0.34) / 0.66)
  const step = Math.sin(Math.PI * u),
    swing = Math.sin(2 * Math.PI * u)
  const rise = q.air
    ? smooth(u)
    : Math.sin(Math.PI * 0.5 * clamp((u - (power ? 0.42 : 0.31)) / (power ? 0.58 : 0.69), 0, 1))
  f.x = a.s.x
  f.z = a.s.z
  f.yaw = a.s.yaw
  f.jump = mix(start.jump, q.peak, rise) * (1 - smooth(land / 0.85))
  f.flex =
    (q.air ? 0 : (power ? 0.22 : 0.13) * Math.sin(Math.PI * clamp(u / 0.5, 0, 1))) +
    0.13 * Math.sin(Math.PI * smooth((land - 0.57) / 0.43))
  f.reach = mix(start.reach, 1, smooth(u / 0.4)) * (1 - smooth((land - 0.22) / 0.78))
  f.lift = rise * (1 - smooth(land))
  const cross = move === 'Eurostep'
  Object.assign(f.foot, {
    hand: two ? 0 : -h,
    shift: h * (cross ? 0.17 : 0.065) * swing,
    split: h * (power ? 0.06 : 0.22) * swing,
    spread: step * (power ? 0.19 : 0.075),
    open: reverse ? step * 0.7 : h * 0.28 * swing,
    pivot: h * (power ? 0.14 : 0.94) * f.lift,
  })
  const c = Math.cos(f.yaw),
    s = Math.sin(f.yaw)
  const tom = move === 'Tomahawk'
  const contact = move === 'Kontaktkorbleger'
  const reach = move === 'Finger Roll' ? 0.51 : move === 'Floater' ? 0.19 : 0.34
  const bx = -h * (two ? 0.05 : tom ? 0.43 : contact ? 0.47 : 0.31) + (cross ? 0.33 * h * swing : 0)
  const bz = reverse
    ? 0.35 * release - 0.44 * (1 - release)
    : tom
      ? -0.38 + 0.58 * step
      : -0.43 + (0.43 - reach) * release
  const y =
    a.p.height / 100 +
    f.jump +
    (dunk ? 0.36 : move === 'Floater' ? 0.32 : move === 'Finger Roll' ? 0.04 : 0.17)
  const lift = smooth((u - 0.17) / 0.62)
  const ball = {
    x: f.x + c * bx + s * bz,
    z: f.z - s * bx + c * bz,
    y: mix(q.air ? start.ball.y : power ? 0.94 : 1.17, y, lift),
  }
  if (dunk) {
    // Approach above the front lip, then drive down through the hoop.
    const clearance = smooth((ball.y - 2.44) / 0.41)
    const radius = Math.hypot(f.x - rim.x, f.z)
    const dx = (f.x - rim.x) / Math.max(0.01, radius),
      dz = f.z / Math.max(0.01, radius)
    const pull = Math.max(0, 0.39 - ((ball.x - rim.x) * dx + ball.z * dz)) * clearance
    ball.x += dx * pull
    ball.z += dz * pull
    const slam = smooth((u - 0.76) / 0.24)
    ball.x = mix(ball.x, rim.x, slam)
    ball.z *= 1 - slam
    ball.y = mix(ball.y, 3.27, slam)
  } else {
    // Leave enough radial clearance for the ascending ball.
    const d = Math.hypot(ball.x - rim.x, ball.z)
    if (d < 0.72) {
      ball.x = rim.x + ((ball.x - rim.x) * 0.72) / Math.max(0.01, d)
      ball.z *= 0.72 / Math.max(0.01, d)
    }
  }
  ball.x = mix(ball.x, Math.min(4.045, ball.x), smooth((ball.y - 1.6) / 0.9))
  for (const k of ['x', 'y', 'z'] as const)
    ball[k] = mix(start.ball[k], ball[k], smooth(u / (q.air ? 0.57 : 0.36)))
  ball.y -= q.peak * smooth(land)
  locate(f, ball)
  return f
}
export function finishPath(a: Actor, q: Sequence, pressure: number, roll: number) {
  const start = a.pose(true).ball
  const { move, dunk } = q
  const chance = clamp(
    0.19 +
      a.p.stats[dunk ? 6 : 5] * 0.0075 -
      0.052 * q.d -
      0.22 * pressure -
      (q.contact ? 0.09 : 0) -
      (100 - a.s.stamina) * 0.0019 +
      (move === 'Finger Roll' ? 0.04 : move === 'Floater' ? -0.055 : q.reverse ? -0.035 : 0),
    0.09,
    0.96,
  )
  const hit = roll < chance
  const duration = dunk
    ? q.power
      ? 0.074
      : 0.105
    : move === 'Floater'
      ? 0.74
      : move === 'Finger Roll'
        ? 0.56
        : 0.61
  const bank =
    !dunk && (move === 'Rechts' || move === 'Links') && Math.abs(start.z) > 0.42 && start.x < 3.51
  const targetX = bank ? 4.18 + (4.18 - rim.x) / 0.71 : rim.x
  return {
    start,
    duration,
    velocity: {
      x: (targetX - start.x - (hit ? 0 : 0.32)) / duration,
      y: (rim.y - start.y) / duration + (tuning.gravity * (duration + dt)) / 2,
      z: (-start.z + (hit ? 0 : q.hand * 0.12)) / duration,
    },
  }
}
