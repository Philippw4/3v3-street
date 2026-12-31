import { clamp, court, type V } from '../config/game'

export const broadcast = {
  height: 1.94,
  distance: 4.45,
  yaw: 10,
  pitch: 10.4,
  fov: 42,
  zoom: 1,
  minZoom: 0.8,
  maxZoom: 1.14,
  tracking: 20,
  smoothing: 55,
  offsetX: 1.22,
  offsetY: 0,
}
export type CameraOptions = typeof broadcast
export interface Focus {
  player: V
  ball?: V
  anticipation: number
  participants?: readonly V[]
}
const rad = Math.PI / 180
export function framing(f: Focus, aspect: number, p: CameraOptions) {
  const yaw = p.yaw * rad,
    c = Math.cos(yaw),
    s = Math.sin(yaw)
  const { player, ball } = f
  const { height, offsetX, offsetY } = p
  const width = Math.tan((p.fov * rad) / 2)
  const h = width * aspect
  const base = p.distance / clamp(p.zoom, p.minZoom, p.maxZoom)
  const tilt = p.pitch * rad - Math.atan2(offsetY, base)
  // Keep the lens on the playable side of the basket post and fences.
  // Change the framing along the right axis only, preserving depth and yaw.
  const safeOffset = clamp(
    offsetX,
    (-7.3 - player.x + s * base) / c,
    (5.86 - player.x + s * base) / c,
  )
  let d = base,
    center = safeOffset,
    pitch = tilt

  // Stay on the handler until the gather. Only then fit both subjects
  // in the fixed camera axes, without changing lens or orbiting.
  const blend = clamp(f.anticipation, 0, 1)
  if (blend > 0) {
    const rim = court.rim
    const u = (rim.x - player.x) * c + player.z * s
    const v = (rim.x - player.x) * s - player.z * c
    const left = 0.49 * h,
      right = 0.64 * h
    let fit = Math.max(base, 3.8, 4.15 - v, (Math.abs(u) - right * v) / (left + right))
    const feet = Math.atan(0.755 * width),
      top = Math.atan(0.54 * width)
    // Monotone angular span for presets. Keep a safe upper bound even
    // with an extreme lens and a low custom viewpoint.
    const fits = (depth: number) =>
      Math.atan2(height, depth) - feet <= Math.atan2(height - rim.y, depth + v) + top
    if (!fits(fit)) {
      let near = fit,
        far = fit + 14
      for (let i = 0; i < 11; i++) {
        const mid = (near + far) / 2
        if (fits(mid)) far = mid
        else near = mid
      }
      fit = far
    }
    const aim = clamp(
      u * 0.44,
      Math.max(-left * fit, u - right * (fit + v)),
      Math.min(left * fit, u + right * (fit + v)),
    )
    const low = Math.atan2(height, fit) - feet
    const high = Math.atan2(height - rim.y, fit + v) + top
    let angle = clamp(tilt - 0.09, low, Math.max(low, high))
    if (ball) {
      const depth = (ball.x - player.x) * s + (ball.z - player.z) * c
      angle = Math.min(
        angle,
        Math.atan2(height - ball.y - 0.15, fit + depth) + Math.atan(0.68 * width),
      )
    }
    center += (aim - center) * blend
    pitch += (angle - pitch) * blend
    d += (fit - d) * blend
  }
  if (f.participants)
    for (const point of f.participants) {
      const dx = point.x - player.x,
        dz = point.z - player.z
      d = Math.max(d, Math.abs(dx * c - dz * s - center) / (0.68 * h) - dx * s - dz * c)
    }
  return {
    x: player.x + c * center - s * d,
    y: height,
    z: player.z - s * center - c * d,
    pitch,
    yaw,
    fov: p.fov * rad,
  }
}
export class BroadcastCamera {
  private current?: ReturnType<typeof framing>
  reset() {
    this.current = undefined
  }
  frame(f: Focus, aspect: number, p: CameraOptions, elapsed: number) {
    const to = framing(f, aspect, p)
    const a = (this.current ??= to)
    const w = 1 - Math.exp((-Math.LN2 * elapsed * 1000) / p.smoothing)
    const step = Math.min(
      w,
      (p.tracking * elapsed) / Math.max(0.001, Math.hypot(to.x - a.x, to.z - a.z)),
    )
    for (const key of ['x', 'y', 'z'] as const) a[key] += (to[key] - a[key]) * step
    for (const key of ['pitch', 'yaw', 'fov'] as const) a[key] += (to[key] - a[key]) * w
    return a
  }
}
