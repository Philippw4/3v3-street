import { clamp, court, type V } from '../config/game'

export const broadcast = {
  height: 3.15,
  distance: 5.15,
  yaw: 90,
  pitch: 14.9,
  fov: 42,
  zoom: 1,
  minZoom: 0.8,
  maxZoom: 1.14,
  tracking: 20,
  smoothing: 55,
  offsetX: 0.28,
  offsetY: 0,
}
export type CameraOptions = typeof broadcast
export interface Focus {
  player: V
  ball?: V
  anticipation: number
  safeFraction?: number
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
  // World +X points to the one basket. Bounds are expressed in the
  // camera's horizontal basis. Accumulate depth constraints for both teams.
  const team = f.participants ?? []
  const margin = (team.length > 3 ? 0.71 : 0.77) - (f.safeFraction ?? 0)
  let d = base,
    left = -Infinity,
    right = Infinity
  const rim = court.rim
  const u = (rim.x - player.x) * c + player.z * s
  const v = (rim.x - player.x) * s - player.z * c
  const lead = clamp(u * 0.38, -2.5, 2.5) + offsetX
  let center = lead
  for (const a of team) {
    const dx = a.x - player.x,
      dz = a.z - player.z
    left = Math.max(left, dx * c - dz * s)
    right = Math.min(right, dx * c - dz * s)
  }
  if (team.length) center = 0.45 * lead + 0.55 * (left + right) * 0.5
  const close = !team.length && base < 3.6
  const bottom = Math.atan(
      (team.length ? 0.74 : close ? 0.895 - 0.08 * f.anticipation : 0.81) * width,
    ),
    top = Math.atan(((close ? 0.93 : team.length ? 0.82 : 0.89) - 0.075 * f.anticipation) * width)
  let near = 0
  for (const a of team) {
    const dx = a.x - player.x,
      dz = a.z - player.z,
      depth = dx * s + dz * c
    d = Math.max(d, Math.abs(dx * c - dz * s - center) / (margin * h) - depth)
    near = Math.min(near, depth)
  }
  const boardDepth = v + (court.board.x - rim.x) * s
  const edge = (Math.abs(c) * court.boardSize.z) / 2
  const boardHeight = court.board.y + court.boardSize.y / 2
  const boardSpan = Math.abs(u + (court.board.x - rim.x) * c - center) + court.boardSize.z / 2
  const action = f.anticipation
  d = Math.max(
    d,
    base - near * 0.86,
    Math.abs(center) / (0.61 * h),
    Math.abs(u - center) / (0.74 * h) - v,
    boardSpan / ((team.length ? 0.64 : 0.76) * h) - boardDepth + edge,
    3.8 - v,
  )
  const min = (distance: number) => Math.atan2(height, distance + near) - bottom
  const ballDepth = ball ? (ball.x - player.x) * s + (ball.z - player.z) * c : 0
  if (ball)
    d = Math.max(
      d,
      Math.abs((ball.x - player.x) * c - (ball.z - player.z) * s - center) / (0.76 * h) - ballDepth,
    )
  const max = (distance: number) => {
    const cap =
      Math.atan2(
        height - boardHeight,
        distance + boardDepth + (height > boardHeight ? edge : -edge),
      ) + top
    return ball
      ? Math.min(
          cap,
          Math.atan2(height - ball.y - 0.15, distance + ballDepth) + Math.atan(0.76 * width),
        )
      : cap
  }
  if (min(d) > max(d)) {
    let a = d,
      b = d + 18
    for (let i = 0; i < 10; i++) {
      const m = (a + b) / 2
      if (min(m) > max(m)) a = m
      else b = m
    }
    d = b
  }
  const pitch = clamp(tilt - 0.04 * action, min(d), max(d))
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
