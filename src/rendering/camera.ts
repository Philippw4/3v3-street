import { clamp, court, type V } from '../config/game'

export const broadcast = {
  height: 2.76,
  distance: 7.25,
  yaw: 17,
  pitch: 9.5,
  fov: 40,
  zoom: 1,
  minZoom: 0.8,
  maxZoom: 1.14,
  tracking: 12,
  smoothing: 70,
  offsetX: -0.86,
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
  const rim = court.rim
  const near = clamp((4 - Math.hypot(f.player.x - rim.x, f.player.z)) / 2, 0, 1)
  const height = p.height - 0.12 * near
  const midX = (f.player.x + rim.x) * 0.5
  const midZ = f.player.z * 0.54
  const width = Math.tan((p.fov * rad) / 2)
  const zoom = clamp(p.zoom * (1 + 0.1 * near - 0.18 * f.anticipation), p.minZoom, p.maxZoom)
  const tilt = p.pitch * rad - near * 0.018 - f.anticipation * 0.115
  // Intersect the lateral intervals of both subjects in camera space.
  // Reserve more room for the player's feet and the controls on the left.
  const h = width * aspect
  const u = (f.player.x - midX) * c - (f.player.z - midZ) * s
  const v = (f.player.x - midX) * s + (f.player.z - midZ) * c
  const ru = (rim.x - midX) * c + midZ * s
  const rv = (rim.x - midX) * s - midZ * c
  const left = 0.49 * h,
    right = 0.745 * h
  let d = Math.max(
    p.distance / zoom,
    Math.max(4.65, height / (1.46 * width)) - v,
    4.15 - rv,
    (Math.abs(ru - u) - left * v - right * rv) / (left + right),
  )
  // Reserve the HUD strip above the rim, including at the short baseline.
  const feetAngle = Math.atan(0.775 * width)
  const rimAngle = Math.atan(0.56 * width)
  for (let i = 0; i < 2; i++) {
    const tiltLimit = Math.atan2(height - rim.y, d + rv) + rimAngle
    d = Math.max(d, height / Math.tan(tiltLimit + feetAngle) - v)
  }
  const center = clamp(
    p.offsetX,
    Math.max(u - left * (d + v), ru - right * (d + rv)),
    Math.min(u + left * (d + v), ru + right * (d + rv)),
  )
  if (f.participants)
    for (const point of f.participants) {
      const dx = point.x - midX,
        dz = point.z - midZ
      d = Math.max(d, Math.abs(dx * c - dz * s - center) / (0.68 * h) - dx * s - dz * c)
    }
  // At the apex, gradually open the frame to fit the ball and the shooter.
  const ball = f.ball
  const bv = ball ? (ball.x - midX) * s + (ball.z - midZ) * c : 0
  if (ball) d = Math.max(d, (ball.y + 0.25) / (1.31 * width) - Math.min(v, bv), 3 - bv)
  const minPitch = Math.atan2(height, d + v) - feetAngle
  let maxPitch = Math.atan2(height - rim.y, d + rv) + rimAngle
  if (ball)
    maxPitch = Math.min(
      maxPitch,
      Math.atan2(height - ball.y - 0.15, d + bv) + Math.atan(0.66 * width),
    )
  const pitch = clamp(tilt - p.offsetY / d, minPitch, Math.max(minPitch, maxPitch))
  return {
    x: midX + c * center - s * d,
    y: height,
    z: midZ - s * center - c * d,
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
