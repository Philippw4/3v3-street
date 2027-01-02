import { smooth } from '../game/simulation/dribble'
import { mix } from '../game/simulation/handling'
import { locate, finishPose, type Sequence } from './finish'
import { court, clamp, type V } from '../config/game'
import { roster } from '../game/characters/roster'
import type { BallPhysics } from '../game/physics/ball'
import { Training } from '../game/simulation/training'
import { playerPose } from '../game/simulation/pose'

export const rules = {
  target: 21,
  margin: 1,
  clock: 14,
  boardClear: false,
  check: 1.55,
  openingLimit: 12,
  close: 2.35,
  ankle: { distance: 1.55, duration: 0.32, chance: 0.42, speed: 0.7, window: 0.24 },
  stealDelay: 1.12,
  jumpDelay: 0.84,
}
export const difficulties = ['Einfach', 'Normal', 'Schwer', 'Profi']
export const actions = [
  'shoot',
  'release',
  'finish',
  'pass',
  'dribble',
  'call',
  'steal',
  'jump',
  'cancel',
  'tip',
] as const
export type Action = (typeof actions)[number]
export const neutral = () => ({ x: 0, z: 0, sprint: false, stance: false })
export type Input = ReturnType<typeof neutral>
export type Point = { x: number; z: number }
export const dist = (a: Point, b: Point = court.rim) => Math.hypot(a.x - b.x, a.z - b.z)
export type Slot = { index: number; bot: boolean; name: string }
export function lineups(size: number, teams: Slot[][]) {
  if (![1, 2, 3].includes(size) || teams.length !== 2) throw Error('Modus')
  return teams.flatMap((t, team) => {
    const slots = t.slice()
    if (
      slots.length > size ||
      new Set(slots.map((a) => a.index)).size !== slots.length ||
      slots.some((a) => !roster[a.index])
    )
      throw Error('Aufstellung')
    const order = team ? [1, 3, 2, 4, 0] : [0, 4, 2, 3, 1]
    while (slots.length < size) {
      const needsBig = slots.length > 0 && slots.every((a) => a.index < 3)
      const index = order.find(
        (i) => !slots.some((a) => a.index === i) && (needsBig ? i >= 3 : true),
      )!
      slots.push({ index, name: roster[index].name, bot: true })
    }
    return slots
  })
}
export const stats = () => ({
  points: 0,
  attempts: 0,
  made: 0,
  two: 0,
  three: 0,
  twoAttempts: 0,
  threeAttempts: 0,
  passes: 0,
  assists: 0,
  steals: 0,
  blocks: 0,
  off: 0,
  def: 0,
  turnovers: 0,
  fouls: 0,
  violations: 0,
})
export function impact(s: ReturnType<typeof stats>) {
  return (
    s.points +
    2 * s.assists +
    s.off +
    s.def +
    2 * (s.blocks + s.steals) -
    2 * s.turnovers -
    s.fouls -
    (s.attempts - s.made) * 0.5
  )
}
export class Actor {
  g: Training
  observed?: Training['dribble']['last']
  input = neutral()
  stat = stats()
  jump = 0
  steal = 0
  stun = 0
  call = 0
  catchPoint?: V
  catchTime = 0
  swipe = 0
  passTime = 0
  follow = 0
  tip = 0
  quick?: number
  queuedShot = false
  finish = ''
  release?: { from: ReturnType<typeof playerPose>; target: V; delay: number }
  serve?: { point: V; kind: string }
  receive?: V
  sequence?: Sequence
  wind = 0
  constructor(
    public id: number,
    public team: number,
    public slot: Slot,
    physics: BallPhysics,
  ) {
    this.g = new Training(roster[slot.index], physics)
  }
  get s() {
    return this.g.state
  }
  get p() {
    return this.g.player
  }
  get charge() {
    return this.g.ball.state === 'charging' ? this.g.ball.time : -1
  }
  get rise() {
    const t = clamp((rules.jumpDelay - this.jump) / 0.64, 0, 1)
    return Math.sin(t * Math.PI) * (0.25 + 0.0036 * this.p.stats[8] + 0.0013 * this.p.stats[6])
  }
  get mass() {
    return ((this.p.width * this.p.height) / 183) * (this.input.stance ? 1.8 : 1)
  }
  pay(cost: number) {
    this.s.stamina = Math.max(0, this.s.stamina - this.p.drain * cost)
  }
  reset() {
    this.release = undefined
    this.serve = undefined
    this.receive = undefined
    this.sequence = undefined
    this.catchPoint = undefined
    this.quick = undefined
    this.g.cancel()
    this.g.dribble.active = this.g.dribble.last = undefined
    this.g.dribble.hand = this.p.hand
    this.input = neutral()
    this.swipe =
      this.jump =
      this.steal =
      this.stun =
      this.call =
      this.catchTime =
      this.passTime =
      this.follow =
      this.tip =
      this.wind =
        0
    this.finish = ''
    this.queuedShot = false
  }
  pose(held: boolean): ReturnType<typeof playerPose> {
    const f = playerPose(this.g)
    if (this.sequence) return finishPose(this, f, this.sequence)
    if (this.stun > 0) {
      f.foot.shift += 0.14
      f.foot.sink += 0.18
      f.foot.split += 0.17
    }
    if (this.input.stance) {
      // A low base in the post, a planted screen or a lateral shuffle facing the ball.
      const lateral = (this.s.vx * Math.cos(f.yaw) - this.s.vz * Math.sin(f.yaw)) / 4
      f.foot.sink += held ? 0.135 : 0.105
      f.foot.spread += held ? 0.07 : 0.105 + 0.055 * Math.abs(lateral)
      f.foot.shift += 0.05 * lateral
      f.foot.split += held ? 0.13 : 0.045 * Math.sin(this.s.stride)
      f.foot.pivot += 0.5 * lateral * Math.sin(this.s.stride)
    }
    if (this.release && this.follow) {
      const { from, target, delay } = this.release
      const t = 0.38 - this.follow
      const up = delay ? smooth(1 + t / delay) : 1
      const land = smooth(t / 0.34)
      const reach = 1 - smooth((t - 0.12) / 0.26)
      f.lift = (1 - land) * mix(from.lift, 1, up)
      f.reach = reach * mix(from.reach, 1, up)
      f.jump = (1 - land) * mix(from.jump, 0.265, up)
      f.flex = 0.104 * Math.sin(Math.PI * smooth((t - 0.21) / 0.17))
      f.foot.hand = -this.p.hand
      const yaw = from.yaw
      f.yaw = yaw
      f.x = mix(from.x, target.x + Math.cos(yaw) * 0.16 * this.p.hand + Math.sin(yaw) * 0.26, up)
      f.z = mix(from.z, target.z - Math.sin(yaw) * 0.16 * this.p.hand + Math.cos(yaw) * 0.26, up)
      f.x = mix(f.x, this.s.x, land)
      f.z = mix(f.z, this.s.z, land)
      locate(f, {
        x: mix(from.ball.x, target.x, up),
        y: mix(from.ball.y, target.y, up) - 0.26 * land,
        z: mix(from.ball.z, target.z, up),
      })
      f.bz -= 0.12 * Math.sin(Math.PI * smooth(t / 0.36))
      return f
    }
    if (this.jump > rules.jumpDelay - 0.64) {
      const k = clamp(this.rise * 3, 0, 1)
      f.reach = f.lift = k
      f.jump = this.rise
      f.foot.hand = -this.p.hand
      f.foot.pivot = 0.48 * k * this.p.hand
      f.bx = -this.p.hand * 0.16
      f.bz = -0.3 - 0.1 * k
      f.by = this.p.height / 100 + f.jump + 0.22
      if (held) f.ball = this.hand(f)
    } else if (!held) {
      f.foot.hand = 0
      if (this.jump) f.flex += 0.12 * Math.sin((Math.PI * this.jump) / 0.2)
      const steal = this.steal > rules.stealDelay - 0.28
      if (this.passTime && this.serve) {
        f.reach = smooth(this.passTime / 0.2)
        f.foot.hand = this.serve.kind === 'Push' ? -this.p.hand : 0
        locate(f, this.serve.point)
        f.flex = this.serve.kind === 'Bounce' ? 0.09 * f.reach : 0
      } else if (this.receive) {
        f.reach = 0.8
        locate(f, this.receive)
      } else if (steal || this.input.stance || this.call) {
        const swipe = steal ? Math.sin((Math.PI * (rules.stealDelay - this.steal)) / 0.28) : 0
        f.reach = steal ? swipe : 0.68
        f.by = this.call ? 1.94 : steal ? 1.21 - 0.25 * swipe : 1.26
        f.bx = steal ? this.p.hand * (0.29 - 0.52 * swipe) : 0
        f.bz = steal ? -0.36 - 0.39 * swipe : -0.34
        f.foot.shift += swipe * 0.073 * this.p.hand
      }
    }
    // Keep the ball at the physical contact point, then guide it into the hand.
    if (held && this.catchPoint && this.catchTime > 0) {
      const u = clamp(this.catchTime / 0.2, 0, 1)
      const w = u * u * (3 - 2 * u)
      for (const axis of ['x', 'y', 'z'] as const)
        f.ball[axis] += (this.catchPoint[axis] - f.ball[axis]) * w
      locate(f, f.ball)
      f.reach = Math.max(f.reach, 0.85 * w)
    }
    return f
  }
  hand(f: ReturnType<typeof playerPose>) {
    return {
      x: f.x + Math.cos(f.yaw) * f.bx + Math.sin(f.yaw) * f.bz,
      y: f.by - 0.08,
      z: f.z - Math.sin(f.yaw) * f.bx + Math.cos(f.yaw) * f.bz,
    }
  }
}
