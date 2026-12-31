import { practiceDefaults, court as c, clamp, dt, tuning as t, type V } from '../../config/game'
import type { Player } from '../characters/roster'
type Point = Pick<V, 'x' | 'z'>
const distance = (p: Point) => Math.hypot(p.x - c.rim.x, p.z)
export function points(p: Point) {
  return (p.x < c.rim.x && distance(p) > c.arc) || Math.abs(p.z) > c.corner ? 3 : 2
}
export function shotTime(p: Player, options = practiceDefaults) {
  return p.release / options.shotSpeed
}
export function judge(
  p: Player,
  origin: Point,
  time: number,
  random: () => number,
  options = practiceDefaults,
) {
  const error = time / shotTime(p, options) - 1
  const green = Math.abs(error) <= options.green + 1e-9
  const timing = green ? 'Perfekt' : error < 0 ? 'Zu früh' : 'Zu spät'
  const value = points(origin)
  const rating = p.stats[value === 3 ? 4 : distance(origin) < t.close ? 5 : 3]
  const onTarget = green || random() < (rating / 100) * Math.max(0, 1 - Math.abs(error) * 1.75)
  const feedback =
    !green && Math.abs(error) <= t.slight + 1e-9
      ? error < 0
        ? 'Leicht zu früh'
        : 'Leicht zu spät'
      : timing
  return { timing, feedback, value, onTarget }
}
// The feet and both arms follow this same gather, including the side step at the board.
export function releasePoint(origin: Point, p: Player): V {
  const d = Math.max(0.45, distance(origin))
  const forward = (c.rim.x - origin.x) / d
  const side = -origin.z / d
  const x = origin.x + 0.26 * forward - 0.16 * p.hand * side
  const z = origin.z + 0.26 * side + 0.16 * p.hand * forward
  // Leave room for the ascending ball on either side of the rim. Bound the
  // approach angle from the corners so the whole sphere clears the glass.
  const behind = clamp((origin.x - 3.05) / 0.95, 0, 1)
  const wing = z + behind * p.hand * 0.65 * clamp(1 - Math.abs(z) / 2, 0, 1)
  const span = Math.max(0, 0.72 - Math.abs(wing))
  const edge = c.rim.x + 0.14 + 0.19 * Math.max(0, Math.abs(wing) - 1.1)
  const safeX =
    span > 0
      ? c.rim.x - Math.sqrt(span * (0.72 + Math.abs(wing)))
      : Math.min(edge, c.rim.x + Math.abs(wing) - 0.72)
  return { x: Math.min(x, safeX), y: p.height / 100 + 0.23, z: wing }
}
export function trajectory(origin: Point, p: Player, onTarget: boolean, early: boolean, arc = 1) {
  const start = releasePoint(origin, p)
  const target = { ...c.rim }
  if (!onTarget) {
    const dist = Math.hypot(start.x - c.rim.x, start.z)
    const error = (early ? 0.34 : -0.34) / dist
    target.x += (start.x - c.rim.x) * error
    target.z += (start.z - c.rim.z) * error
  }
  const dx = target.x - start.x,
    dz = target.z - start.z
  const duration =
    Math.ceil(
      Math.sqrt((2 * (target.y - start.y) + 2.25 * arc * Math.hypot(dx, dz) + 2.2) / t.gravity) /
        dt,
    ) * dt
  // Semi-implicit Euler integrates gravity once before every position update.
  const velocity = {
    x: dx / duration,
    z: dz / duration,
    y: (target.y - start.y) / duration + (t.gravity * (duration + dt)) / 2,
  }
  return { start, velocity, duration }
}
export function through(a: V, b: V) {
  if (a.y <= c.rim.y || b.y > c.rim.y) return false
  const f = (a.y - c.rim.y) / (a.y - b.y)
  return (
    Math.hypot(a.x + (b.x - a.x) * f - c.rim.x, a.z + (b.z - a.z) * f) <
    c.rimRadius - t.radius - c.tube
  )
}

// One gate per attempt. Interpolate all crossings, even when a step spans
// both the rim and the lower plane. A return from underneath is ineligible.
export class BasketGate {
  private invalid = false
  private entered = false
  private complete = false
  cross(a: V, b: V) {
    if (this.complete || this.invalid) return false
    if (through(b, a)) this.invalid = true
    if (this.invalid) return false
    if (b.y > a.y && b.y >= c.rim.y) this.entered = false
    if (through(a, b)) this.entered = true
    const bottom = c.rim.y - t.radius
    if (!this.entered || a.y <= bottom || b.y > bottom) return false
    const u = (a.y - bottom) / (a.y - b.y)
    const r = Math.hypot(a.x + (b.x - a.x) * u - c.rim.x, a.z + (b.z - a.z) * u)
    this.entered = false
    this.complete = r < c.rimRadius
    return this.complete
  }
}
