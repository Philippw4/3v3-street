import { clamp } from '../../config/game'
import { gestureLimits as g, type Trick } from '../../config/dribbling'

export type Gesture = { kind: Trick; dir: 1 | -1 }
type Sample = { x: number; y: number }

// All coordinates are CSS pixels. Accumulate only one pointer stroke at a time.
export class Stroke {
  private points: Sample[] = []
  private min = 0
  private start = 0
  begin(x: number, y: number, ms: number, shortSide: number) {
    this.points.length = 0
    this.min = clamp(shortSide * g.ratio, g.min, g.max)
    this.start = ms
    this.points.push({ x, y })
  }
  cancel() {
    this.points.length = 0
  }
  add(x: number, y: number) {
    const pts = this.points,
      last = pts.at(-1)
    if (!last || Math.hypot(x - last.x, y - last.y) < this.min * g.minSpacing) return
    if (pts.length >= g.samples) {
      this.cancel()
      return
    }
    pts.push({ x, y })
  }
  end(x: number, y: number, ms: number): Gesture | undefined {
    this.add(x, y)
    const pts = this.points,
      dt = ms - this.start
    try {
      if (!pts.length || dt < 0 || dt > g.circleMs) return
      const dx = x - pts[0].x,
        dy = y - pts[0].y
      const dist = Math.hypot(dx, dy)
      let minX = pts[0].x,
        maxX = minX,
        minY = pts[0].y,
        maxY = minY,
        len = 0
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i],
          b = pts[i - 1]
        len += Math.hypot(a.x - b.x, a.y - b.y)
        minX = Math.min(minX, a.x)
        maxX = Math.max(maxX, a.x)
        minY = Math.min(minY, a.y)
        maxY = Math.max(maxY, a.y)
      }
      const w = maxX - minX,
        h = maxY - minY
      if (dt <= g.tapMs && Math.hypot(w, h) < this.min * g.tapTolerance)
        return { kind: 'hesitation', dir: 1 }
      if (
        pts.length >= g.minPoints &&
        Math.min(w, h) >= this.min &&
        Math.min(w, h) > g.aspect * Math.max(w, h) &&
        dist <= g.closure * Math.max(w, h)
      ) {
        const cx = (minX + maxX) / 2,
          cy = (minY + maxY) / 2
        let angle = 0,
          total = 0,
          last = 0
        for (let i = 0; i < pts.length; i++) {
          const x = pts[i].x - cx,
            y = pts[i].y - cy
          if (Math.hypot(x / w, y / h) < g.innerRadius) return
          const a = Math.atan2(y, x)
          if (i) {
            const diff = Math.atan2(Math.sin(a - last), Math.cos(a - last))
            angle += diff
            total += Math.abs(diff)
          }
          last = a
        }
        if (
          Math.abs(angle) > g.minTurn &&
          Math.abs(angle) < g.maxTurn &&
          Math.abs(angle) > g.coherence * total
        )
          return { kind: 'spin', dir: angle > 0 ? 1 : -1 }
        return
      }
      if (dt > g.swipeMs || dist < this.min || dist < len * g.straightness) return
      const dir = dx < 0 ? -1 : 1
      if (Math.abs(dy) <= Math.abs(dx) * g.tangent) return { kind: 'cross', dir }
      if (Math.abs(dx) <= Math.abs(dy) * g.tangent)
        return { kind: dy < 0 ? 'legs' : 'stepback', dir: 1 }
      return { kind: 'behind', dir }
    } finally {
      this.cancel()
    }
  }
}
