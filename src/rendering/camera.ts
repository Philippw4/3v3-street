import { clamp, court, type V } from '../config/game'

export const broadcast = {
  height: 3.55,
  distance: 8.35,
  yaw: 10.7,
  pitch: 11.71,
  fov: 40,
  zoom: 1,
  minZoom: 0.8,
  maxZoom: 1.14,
  tracking: 10,
  smoothing: 90,
  offsetX: -0.44,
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
  const height = p.height - 0.26 * near
  const midX = (f.player.x + rim.x) * 0.5 + p.offsetX
  const midZ = f.player.z * 0.54
  const width = Math.tan((p.fov * rad) / 2)
  const zoom = clamp(p.zoom * (1 + 0.115 * near - 0.17 * f.anticipation), p.minZoom, p.maxZoom)
  const distance = p.distance / zoom
  const tilt = p.pitch * rad
  const defaultAngle = tilt - (near * 0.025 + f.anticipation * 0.106)
  let d = distance
  const anchors = [f.player, rim, ...(f.participants ?? [])]
  if (f.ball) anchors.push(f.ball)
  // Camera coordinates are relative to the focus, so the perspective fit
  // naturally accounts for objects on opposite sides of the sideline.
  const local = anchors.map((point) => {
    const dx = point.x - midX,
      dz = point.z - midZ
    return { u: c * dx - s * dz, v: s * dx + c * dz, y: point.y }
  })
  for (const [i, a] of local.entries()) {
    const lateral = Math.abs(a.u) / (width * aspect * (i === 0 ? 0.52 : 0.66))
    d = Math.max(d, lateral - a.v, (i === 0 ? 6.95 : i === 1 ? 4.65 : 3) - a.v)
  }
  // Keep the feet above the bottom band and the rim/ball below the score.
  const minPitch = Math.atan2(height, d + local[0].v) - Math.atan(0.75 * width)
  let maxPitch = Math.atan2(height - rim.y, d + local[1].v) + Math.atan(0.56 * width)
  if (f.ball) {
    const b = local[local.length - 1]
    maxPitch = Math.min(
      maxPitch,
      Math.atan2(height - b.y - 0.15, d + b.v) + Math.atan(0.63 * width),
    )
  }
  const pitch = clamp(
    defaultAngle - p.offsetY / d,
    Math.max(0.018, minPitch),
    Math.max(minPitch, maxPitch),
  )
  return { x: midX - s * d, y: height, z: midZ - c * d, pitch, yaw, fov: p.fov * rad }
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
