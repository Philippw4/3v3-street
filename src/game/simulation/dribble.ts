import { combo, moves, styles, type Trick } from '../../config/dribbling'
import { clamp, court, dt, tempo } from '../../config/game'
import type { Player } from '../characters/roster'
import type { Controls } from './training'

export type DribbleCommand = { kind: Trick; dir: 1 | -1; axis: number }
type Position = { x: number; z: number; yaw: number; stamina: number; bounce: number }
type Active = DribbleCommand & {
  elapsed: number
  duration: number
  dx: number
  dz: number
  from: 1 | -1
  cost: number
}
export const smooth = (v: number) => {
  const f = clamp(v, 0, 1)
  return f * f * (3 - 2 * f)
}
export function moveCost(p: Player, kind: Trick, drain: number) {
  return Math.round(((moves[kind].cost * p.drain * drain) / combo.baseDrain) * 100) / 100
}
function travel(u: number, delay: number) {
  return smooth((u - delay) / (1 - delay)) - 0.07 * Math.sin(Math.PI * smooth(u / delay))
}
export class Dribbling {
  active?: Active
  queued?: DribbleCommand
  last?: Active
  chain = 0
  link = 0
  hand: 1 | -1
  reject = 0
  vx = 0
  vz = 0
  spin = 0
  constructor(hand: 1 | -1) {
    this.hand = hand
  }
  get phase() {
    return this.active ? this.active.elapsed / this.active.duration : 0
  }
  request(cmd: DribbleCommand, p: Player, s: Position, input: Controls, drain: number) {
    if (
      !Object.hasOwn(moves, cmd.kind) ||
      !Number.isFinite(cmd.axis) ||
      Math.abs(cmd.axis) > Math.PI ||
      (cmd.dir !== 1 && cmd.dir !== -1)
    )
      return false
    if (this.active) {
      if (this.queued || this.phase < combo.open) return false
      this.queued = { ...cmd }
      return true
    }
    const { kind, dir, axis } = cmd,
      spec = moves[kind]
    const cost = moveCost(p, kind, drain)
    if (s.stamina < cost) {
      this.reject = 0.46
      return false
    }
    s.stamina -= cost
    this.reject = 0
    const skill = (p.stats[1] - 70) / 30
    const chained = this.link > 0
    const duration =
      (spec.duration / tempo.move) *
      (1.24 - 0.31 * skill) *
      (chained ? 1 - 0.085 * skill : 1) *
      (p.position === 'SF' && kind === 'stepback' ? 0.9 : p.position === 'C' ? 1.06 : 1)
    const lateral = kind === 'cross' || kind === 'behind'
    const range = lateral
      ? styles[p.position].cut
      : kind === 'stepback' && p.position === 'SF'
        ? 1.1
        : kind === 'hesitation' && p.position === 'PF'
          ? 1.22
          : 1
    const distance = spec.distance * (0.89 + 0.2 * skill) * range
    let dx = dir * Math.cos(axis),
      dz = -dir * Math.sin(axis)
    const n = Math.hypot(input.x, input.z)
    const rimAngle =
      Math.hypot(s.x - court.rim.x, s.z) > 0.1
        ? Math.atan2(-s.z, court.rim.x - s.x)
        : Math.atan2(-Math.cos(s.yaw), -Math.sin(s.yaw))
    const tx = Math.cos(rimAngle),
      tz = Math.sin(rimAngle)
    const ix = n > 0.08 ? input.x / n : tx,
      iz = n > 0.08 ? input.z / n : tz
    if (kind === 'retreat') {
      dx = -tx + 0.6 * ix
      dz = -tz + 0.6 * iz
    } else if (kind === 'sizeUp') {
      dx *= 0.97
      dz *= 0.97
    } else if (kind === 'runningCross' || kind === 'inOut') {
      dx = 0.78 * ix + 0.22 * dx
      dz = 0.78 * iz + 0.22 * dz
    } else if (kind === 'stepback') {
      dx = -tx - 0.22 * Math.sin(s.yaw) + 0.29 * ix
      dz = -tz - 0.22 * Math.cos(s.yaw) + 0.29 * iz
    } else if (kind === 'legs' || kind === 'hesitation') {
      const side = kind === 'legs' ? this.hand * (p.position === 'PF' ? 0.36 : 0.72) : 0
      dx = ix - tz * side
      dz = iz + tx * side
    } else if (kind === 'spin') {
      dx = 0.77 * ix + dx * 0.23
      dz = 0.77 * iz + dz * 0.23
    }
    const factor = distance / Math.hypot(dx, dz)
    this.chain = chained ? this.chain + 1 : 1
    this.link = 0
    this.last = this.active = {
      ...cmd,
      cost,
      elapsed: 0,
      duration,
      dx: dx * factor,
      dz: dz * factor,
      from: this.hand,
    }
    return true
  }
  // Authored displacements are differentiated at the simulation tick. The
  // training controller resolves their final velocity against the court.
  advance(finishRate = 1) {
    this.reject = Math.max(0, this.reject - dt)
    this.link = Math.max(0, this.link - dt)
    this.vx = this.vz = this.spin = 0
    const a = this.active
    if (!a) return
    const prev = this.phase
    a.elapsed = Math.min(
      a.duration,
      a.elapsed + dt * (this.queued && prev >= combo.recovery ? combo.exitRate : finishRate),
    )
    const t = this.phase
    const delay = moves[a.kind].load
    const speed = (travel(t, delay) - travel(prev, delay)) / dt
    let arc = 0
    if (a.kind === 'doubleCross')
      arc = ((Math.sin(t * 2 * Math.PI) - Math.sin(prev * 2 * Math.PI)) * 0.25) / dt
    if (a.kind === 'sizeUp') arc = ((Math.sin(t * Math.PI) - Math.sin(prev * Math.PI)) * 0.35) / dt
    if (a.kind === 'spin') {
      const delta = (smooth(t) - smooth(prev)) * 0.82 + 0.18 * (t - prev)
      this.spin = a.dir * 2 * Math.PI * delta
      arc = (a.dir * 0.32 * (Math.sin(Math.PI * smooth(t)) - Math.sin(Math.PI * smooth(prev)))) / dt
    }
    this.vx = a.dx * speed - a.dz * arc
    this.vz = a.dz * speed + a.dx * arc
    if (a.kind === 'doubleCross')
      this.hand = t >= 0.25 && t < 0.75 ? (a.from === 1 ? -1 : 1) : a.from
    if (t >= 0.5 && moves[a.kind].swap) this.hand = a.from === 1 ? -1 : 1
  }
  finish(p: Player, s: Position, input: Controls, drain: number) {
    const a = this.active
    if (!a || a.elapsed < a.duration) return
    this.active = undefined
    s.bounce = 0.5
    this.link = combo.link
    const next = this.queued
    this.queued = undefined
    if (next) this.request(next, p, s, input, drain)
  }
}
