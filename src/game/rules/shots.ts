import { court as c, clamp, dt, tuning as t, type V } from '../../config/game'
import type { Player } from '../characters/roster'
type Point = Pick<V, 'x' | 'z'>
const distance = (p: Point) => Math.hypot(p.x - c.rim.x, p.z)
export function points(p: Point) {
  return (p.x < c.rim.x && distance(p) > c.arc) || Math.abs(p.z) > c.corner ? 3 : 2
}
export function judge(p: Player, origin: Point, time: number, random: () => number) {
  const error = time / p.release - 1
  const green = Math.abs(error) <= t.green + 1e-9
  const timing = green ? 'Perfekt' : error < 0 ? 'Zu früh' : 'Zu spät'
  const value = points(origin)
  const rating = p.stats[value === 3 ? 4 : distance(origin) < t.close ? 5 : 3]
  const onTarget = green || random() < (rating / 100) * Math.max(0, 1 - Math.abs(error) * 1.75)
  return { timing, value, onTarget }
}
// Keep the ascending side of the arc clear of the rim, even under the basket.
export function releasePoint(origin: Point, p: Player): V {
  const offset = 0.3 / Math.max(distance(origin), 0.3)
  const x = origin.x + (c.rim.x - origin.x) * offset
  const z = origin.z * (1 - offset)
  const safeX = c.rim.x - 0.78 + clamp(Math.abs(z) - 0.7, 0, 0.92)
  return { x: Math.min(x, safeX), y: p.height / 100 + 0.23, z }
}
export function trajectory(origin: Point, p: Player, onTarget: boolean, early: boolean) {
  const start = releasePoint(origin, p)
  const target = { ...c.rim }
  if (!onTarget) target.x += early ? -0.36 : 0.24
  const dx = target.x - start.x,
    dz = target.z - start.z
  const duration =
    Math.ceil(
      Math.sqrt((2 * (target.y - start.y) + 2.25 * Math.hypot(dx, dz) + 2.2) / t.gravity) / dt,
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
