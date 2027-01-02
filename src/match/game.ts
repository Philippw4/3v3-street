import { smooth } from '../game/simulation/dribble'
import { mix } from '../game/simulation/handling'
import { stepFinish, gather, selectFinish, finishPath } from './finish'
import { clamp, court, dt, tuning, tempo, defense, type V } from '../config/game'
import type { BallPhysics } from '../game/physics/ball'
import { chooseMove } from '../game/simulation/context'
import { BasketGate, judge, points, trajectory } from '../game/rules/shots'
import { Actor, dist, neutral, rules, type Action, type Slot, type Point } from './model'

type Phase =
  | 'Vorbereitung'
  | 'Shoot for Ball'
  | 'Check Ball'
  | 'Live'
  | 'Wechsel'
  | 'Foul'
  | 'Aus'
  | 'Zeit ab'
  | 'Ende'
type Pass = {
  next?: number
  to: Actor
  from: Actor
  gather: number
  release: V
  start: V
  end: V
  duration: number
  kind: string
}
const rim = court.rim
export class Match {
  actors: Actor[]
  score = [0, 0]
  offense: number
  owner = -1
  phase: Phase = 'Vorbereitung'
  time = 0
  elapsed = 0
  clock = rules.clock
  order = [0, 0]
  clear = false
  last = -1
  touch = -1
  assist = -1
  received = 0
  ball: V = { ...rim }
  velocity: V = { x: 0, y: 0, z: 0 }
  pass?: Pass
  shot?: { by: Actor; value: number; gate: BasketGate; blocked: boolean }
  age = 0
  ring = false
  board = false
  message = ''
  ttl = 0
  moves: Record<string, number> = {}
  possessions: number[] = []
  possessionTime = 0
  think?: (m: Match, a: Actor) => void
  constructor(
    public physics: BallPhysics,
    public size: number,
    slots: Slot[],
    public level = 1,
    public random = Math.random,
  ) {
    this.offense = random() < 0.5 ? 0 : 1
    this.actors = slots.map((s, i) => new Actor(i, Math.floor(i / size), s, physics))
    this.place(true)
  }
  get carrier() {
    return this.actors[this.owner] as Actor | undefined
  }
  get opening() {
    return this.phase === 'Shoot for Ball'
  }
  get live() {
    return this.phase === 'Live'
  }
  get free() {
    return this.owner < 0 && !this.pass
  }
  team(t: number) {
    return this.actors.filter((a) => a.team === t)
  }
  closest(p: Point, team: number) {
    return this.team(team).sort((a, b) => dist(p, a.s) - dist(p, b.s))[0]
  }
  pressure(a: Actor) {
    if (this.opening) return 0
    return Math.max(
      ...this.team(1 - a.team).map(
        (b) =>
          clamp((2.3 - dist(b.s, a.s)) * 0.54, 0, 1) *
          (b.stun ? 0.2 : b.rise > 0.14 ? 1 : b.input.stance ? 0.93 : 0.54),
      ),
    )
  }
  green(a: Actor) {
    return tuning.green * (1 - 0.74 * this.pressure(a))
  }
  say(msg: string) {
    this.message = msg
    this.ttl = 1.7
  }
  set(phase: Phase) {
    this.phase = phase
    this.elapsed = 0
  }
  restart(phase: Phase, team: number) {
    this.physics.clear()
    this.offense = team
    this.clear = false
    this.clock = rules.clock
    this.shot = this.pass = undefined
    this.assist = this.owner = -1
    this.ring = this.board = false
    if (this.possessionTime > 0) this.possessions.push(this.possessionTime)
    this.possessionTime = 0
    this.set(phase)
    for (const a of this.actors) {
      const { sequence, follow } = a
      a.reset()
      if (phase === 'Wechsel' && sequence && follow) {
        a.sequence = sequence
        a.follow = follow
      }
    }
  }
  place(opening: boolean) {
    const n = this.offense
    const shooter = opening ? this.order[n]++ % this.size : 0
    for (const a of this.actors) {
      const i = (a.id + this.size - (a.team === n ? shooter : 0)) % this.size
      const attack = a.team === n
      Object.assign(a.s, {
        x: i ? (attack ? -0.75 : 1.55) : attack ? -3.35 : opening ? 1.5 : -0.72,
        z: i ? (i === 1 ? -4.1 : 4.1) : attack || !opening ? 0 : 2.55,
        yaw: attack ? -Math.PI / 2 : Math.PI / 2,
      })
    }
    this.owner = this.last = this.touch = n * this.size + shooter
    this.ball = this.carrier!.pose(true).ball
  }
  check() {
    this.restart('Check Ball', this.offense)
    this.place(false)
  }
  foul(a: Actor) {
    a.stat.fouls++
    this.say(a.p.name + ' · Foul')
    this.restart('Foul', 1 - a.team)
  }
  turnover(phase: 'Aus' | 'Zeit ab') {
    const a = this.actors[this.last]
    if (a.team === this.actors[this.touch].team || phase === 'Zeit ab') a.stat.turnovers++
    if (phase === 'Zeit ab') a.stat.violations++
    this.restart(phase, 1 - (phase === 'Aus' ? this.actors[this.touch].team : this.offense))
  }
  control(a: Actor) {
    if (this.pass) this.pass.to.receive = undefined
    if (this.pass && this.pass.to !== a) this.pass.to.queuedShot = false
    const change = a.team !== this.offense
    if (this.shot) {
      if (change) a.stat.def++
      else a.stat.off++
      this.clear = change && (this.ring || (rules.boardClear && this.board))
    } else if (change) {
      a.stat.steals++
      this.actors[this.last].stat.turnovers++
      this.clear = false
    }
    if (change || this.shot) {
      for (const player of this.actors) if (player.slot.bot) player.input.stance = false
      this.clock = rules.clock
      this.possessions.push(this.possessionTime)
      this.possessionTime = 0
    }
    this.assist = this.pass && !change ? this.last : -1
    this.received = this.time
    this.physics.clear()
    this.offense = a.team
    a.release = undefined
    a.sequence = undefined
    a.follow = 0
    this.owner = this.last = this.touch = a.id
    this.shot = this.pass = undefined
    this.ring = this.board = false
    a.call = 0
    a.catchPoint = { ...this.ball }
    a.catchTime = 0.2
    this.ball = a.pose(true).ball
    if (a.queuedShot && !this.clear) a.g.press()
    a.queuedShot = false
  }
  loose(v: V) {
    if (this.pass) {
      this.pass.to.receive = undefined
      this.pass.to.queuedShot = false
    }
    this.carrier?.g.cancelShot()
    this.owner = -1
    this.pass = undefined
    this.age = 0
    this.velocity = v
    this.physics.launch(this.ball, v)
  }
  action(id: number, key: Action, target = -1, hold?: number) {
    const a = this.actors[id]
    if (!a) return
    if (key === 'cancel') {
      if (this.pass?.to === a) this.pass.next = undefined
      a.quick = undefined
      a.g.cancelShot()
      a.input = neutral()
      a.queuedShot = false
      return
    }
    if (!this.live && !this.opening) return
    if (a.stun || a.wind) return
    if (key === 'release') {
      a.queuedShot = false
      if (this.owner === id && a.charge >= 0) this.shoot(a, hold ?? a.charge)
      return
    }
    if (
      this.live &&
      this.pass?.to === a &&
      this.pass.kind !== 'Alley-Oop' &&
      key === 'pass' &&
      (target === -1 || this.actors[target]?.team === a.team) &&
      id !== target
    ) {
      a.queuedShot = false
      this.pass.next = target
      return
    }
    if (this.owner === id) {
      if (key === 'pass' || key === 'shoot' || key === 'finish' || key === 'dribble')
        a.quick = undefined
      if (key === 'shoot' && !this.clear) a.g.press()
      if (!this.live || a.charge >= 0) return
      if (key === 'finish' && !this.clear) {
        if (dist(a.s) <= rules.close) this.finish(a)
        else this.say('Näher zum Korb')
      }
      if (key === 'pass' && this.size > 1) this.throwPass(a, target)
      if (key === 'dribble') {
        const b = this.closest(a.s, 1 - a.team)
        const cmd = chooseMove(a.g, a.input, Math.PI / 2, this.random, b.s, this.clock)
        if (cmd) a.g.action(cmd, a.input)
      }
      return
    }
    if (!this.live) return
    if (key === 'call' && a.team === this.offense) a.call = 1.4
    if (key === 'shoot' && this.pass?.to === a) a.queuedShot = true
    if (a.s.tired || a.s.stamina <= 0) return
    if ((key === 'jump' || key === 'tip' || key === 'finish') && !a.jump) {
      a.jump = rules.jumpDelay
      a.pay(0.37)
      if (key !== 'jump') a.tip = 0.73
    }
    const b = this.carrier
    if (key === 'steal' && b && b.team !== a.team && !a.steal && !a.jump) {
      a.steal = rules.stealDelay
      a.pay(0.24)
      a.swipe = defense.stealWindow
      this.trySteal(a, b)
    }
  }
  private trySteal(a: Actor, b: Actor) {
    const id = a.id
    const d = dist(this.ball, a.s),
      skill = a.p.stats[7] - b.p.stats[1]
    if (a.swipe > dt && dist(a.s, b.s) < 1.55 && (d >= defense.stealRange || this.ball.y >= 1.7))
      return
    a.swipe = 0
    const exposed = Math.max(0, 1 - Math.abs(this.ball.y - 0.8))
    const chance = clamp(
      0.27 +
        skill * 0.005 +
        0.25 * exposed -
        0.26 * d +
        (b.g.dribble.active ? -0.12 : 0) +
        0.001 * a.s.stamina,
      0.04,
      0.68,
    )
    if (d < defense.stealRange && this.ball.y < 1.7 && !b.wind && this.random() < chance) {
      this.touch = id
      this.loose({ x: -2.3, y: 1.75, z: 2 * this.random() - 1 })
      this.say('Steal · Ball frei')
    } else if (dist(a.s, b.s) < 0.81 && this.random() < 0.085) this.foul(a)
    else {
      a.stun = 0.22
      if (!a.slot.bot) this.say('Steal verpasst')
    }
  }
  throwPass(a: Actor, target: number) {
    const peers = this.team(a.team).filter((b) => b !== a)
    const rate = (b: Actor) => {
      const d = dist(a.s, b.s) || 1
      return (
        (3 * (a.input.x * (b.s.x - a.s.x) + a.input.z * (b.s.z - a.s.z))) / d +
        Math.min(dist(b.s, this.closest(b.s, 1 - a.team).s), 3) +
        b.call -
        0.07 * d
      )
    }
    const to =
      target >= 0 ? peers.find((b) => b.id === target) : peers.sort((b, c) => rate(c) - rate(b))[0]
    if (!to) return
    const d = dist(a.s, to.s),
      skill = a.p.stats[2] / 100
    const duration = Math.max(0.16, d / (7 + skill * 7)) / tempo.pass
    const lane = this.team(1 - a.team).some((b) => dist(a.s, b.s) + dist(to.s, b.s) < d + 0.23)
    const kind =
      dist(to.s) < 1.9 && d > 3 && to.p.stats[6] >= 85
        ? 'Alley-Oop'
        : lane
          ? d > 4
            ? 'Overhead'
            : 'Bounce'
          : d < 2.6
            ? 'Push'
            : 'Chest'
    const error = (1.03 - skill) * d * (0.28 + this.pressure(a) * 0.35)
    const extent = kind === 'Overhead' ? 0.32 : 0.58
    const release = {
      x: a.s.x + ((to.s.x - a.s.x) * extent) / Math.max(0.1, d),
      z: a.s.z + ((to.s.z - a.s.z) * extent) / Math.max(0.1, d),
      y:
        ((kind === 'Overhead' || kind === 'Alley-Oop' ? 1.98 : kind === 'Bounce' ? 1.08 : 1.35) *
          a.p.height) /
        183,
    }
    a.g.dribble.active = a.g.dribble.queued = undefined
    a.serve = { point: this.ball, kind }
    const gather =
      kind === 'Overhead' || kind === 'Alley-Oop'
        ? 0.106
        : kind === 'Chest'
          ? Math.min(0.105, Math.max(0.055, duration * 0.14))
          : 0.082
    this.pass = {
      gather,
      release,
      from: a,
      to,
      kind,
      duration,
      start: this.ball,
      end: {
        x: to.s.x + to.s.vx * duration * 0.72 + error * (this.random() - 0.5),
        y: kind === 'Alley-Oop' ? 2.39 : 1.32,
        z: to.s.z + to.s.vz * duration * 0.72 + error * (this.random() - 0.5),
      },
    }
    a.stat.passes++
    a.passTime = 0.21 + gather
    a.pay(0.07)
    this.owner = -1
    this.age = 0
    this.say(kind)
  }
  advancePass(p: Pass) {
    const gather = p.gather
    const k = p.kind
    if (this.age < gather) {
      const t = mix(this.age / gather, smooth(this.age / gather), 0.48)
      this.ball = {
        x: mix(p.start.x, p.release.x, t),
        y: mix(p.start.y, p.release.y, t),
        z: mix(p.start.z, p.release.z, t),
      }
      p.from.serve!.point = this.ball
      return
    }
    p.from.serve!.point = p.release
    const u = Math.min(1, (this.age - gather) / (p.duration - gather))
    this.ball = {
      x: mix(p.release.x, p.end.x, u),
      z: mix(p.release.z, p.end.z, u),
      y:
        k === 'Bounce'
          ? tuning.radius +
            Math.abs(2 * u - 1) * ((u < 0.5 ? p.release.y : p.end.y) - tuning.radius)
          : mix(p.release.y, p.end.y, u) +
            Math.sin(Math.PI * u) *
              (k === 'Overhead' || k === 'Alley-Oop' ? 1.39 : k === 'Push' ? 0.1 : 0.27),
    }
    if (u > 0.62) p.to.receive = this.ball
    for (const a of this.team(1 - this.offense)) {
      if (
        dist(a.s, this.ball) < (a.input.stance ? 0.59 : 0.39) &&
        this.ball.y < a.p.height / 100 + a.rise &&
        this.random() < 0.004 + a.p.stats[7] * 0.00029
      ) {
        this.control(a)
        return
      }
    }
    if (u < 1) return
    const a = p.to
    if (
      dist(a.s, this.ball) < 0.48 + a.p.stats[1] * 0.006 &&
      this.ball.y <= a.p.height / 100 + 0.2 + a.rise
    ) {
      const oop = k === 'Alley-Oop' && a.tip > 0
      this.control(a)
      if (oop && !this.clear) this.finish(a, 'Alley-Oop')
      else if (p.next !== undefined && a.charge < 0) a.quick = p.next
    } else this.loose({ x: (p.end.x - p.start.x) * 0.56, z: (p.end.z - p.start.z) * 0.56, y: -0.8 })
  }
  selection(a: Actor, kind = '') {
    return selectFinish(a, this.closest(a.s, 1 - a.team), this.pressure(a), kind)
  }
  finish(a: Actor, kind = '') {
    const q = (a.sequence = gather(a, this.selection(a, kind)))
    a.finish = kind === 'Tip-in' ? kind : q.dunk ? kind || 'Dunk' : 'Korbleger'
    a.wind = q.duration
    a.jump = a.catchTime = a.follow = 0
    a.g.cancel()
    a.g.dribble.active = a.g.dribble.queued = undefined
    this.say(q.move)
  }
  shoot(a: Actor, hold: number, close = false) {
    const pressure = this.pressure(a)
    const j = judge(a.p, a.s, hold, this.random, { ...a.g.practice, green: this.green(a) })
    const path = close
      ? finishPath(a, a.sequence!, pressure, this.random())
      : trajectory(a.s, a.p, j.onTarget, j.timing === 'Zu früh')
    const delay = close ? 0 : (1 - a.g.preparation) * tuning.gather
    if (!close) a.release = { from: a.pose(true), target: path.start, delay }
    a.g.cancelShot()
    a.g.dribble.active = a.g.dribble.queued = undefined
    a.follow = 0.38 + delay
    a.pay(0.24)
    this.shot = { by: a, value: close ? 2 : j.value, gate: new BasketGate(), blocked: false }
    if (!this.opening) {
      a.stat.attempts++
      if (this.shot.value === 3) a.stat.threeAttempts++
      else a.stat.twoAttempts++
    }
    this.say(
      a.p.name +
        ' · ' +
        (close ? a.sequence!.move : j.feedback) +
        ' · Druck ' +
        Math.round(100 * pressure) +
        ' %',
    )
    this.ball = path.start
    this.loose(path.velocity)
    if (delay) {
      this.age = -delay
      this.ball = a.release!.from.ball
    }
  }
  flight() {
    if (this.age < 0 && this.shot?.by.release) {
      this.ball = this.shot.by.pose(false).ball
      return
    }
    if (this.age <= dt && this.shot?.by.release?.delay) this.ball = this.shot.by.release.target
    const prev = this.ball
    const b = (this.ball = this.physics.step())
    this.velocity = { x: (b.x - prev.x) / dt, y: (b.y - prev.y) / dt, z: (b.z - prev.z) / dt }
    const shot = this.shot
    if (shot) {
      if (Math.hypot(dist(b) - court.rimRadius, b.y - rim.y) < 0.146) this.ring = true
      if (
        Math.abs(b.x - court.board.x) < 0.16 &&
        Math.abs(b.z) < 1 &&
        Math.abs(b.y - court.board.y) < 0.64
      )
        this.board = true
      if (shot.gate.cross(prev, b)) {
        if (this.opening) {
          this.check()
          return
        }
        const { value, by } = shot
        by.stat.points += value
        by.stat.made++
        if (value === 3) by.stat.three++
        else by.stat.two++
        if (this.assist >= 0 && this.time - this.received < 4)
          this.actors[this.assist].stat.assists++
        const total = (this.score[this.offense] += value)
        this.say(this.message + '  +' + value)
        this.restart(
          total >= rules.target && total - this.score[1 - this.offense] >= rules.margin
            ? 'Ende'
            : 'Wechsel',
          this.offense,
        )
        return
      }
      if (this.opening) {
        if ((this.velocity.y < 0 && b.y < 2.82) || this.age > 2.6) {
          this.restart('Shoot for Ball', 1 - this.offense)
          this.place(true)
        }
        return
      }
      if (!this.ring && !shot.blocked && this.velocity.y > 0) {
        for (const a of this.team(1 - this.offense)) {
          if (a.rise < 0.12 || a.stun) continue
          const hand = a.hand(a.pose(false))
          if (Math.hypot(dist(b, hand), b.y - hand.y) < defense.blockRadius) {
            if (this.random() < a.p.stats[8] * 0.0054) {
              shot.blocked = true
              a.stat.blocks++
              this.touch = a.id
              this.say('Block · ' + a.p.name)
              this.loose({ x: -2.75, y: -1.3, z: (this.random() - 0.5) * 5 })
              return
            }
            a.stun = 0.16
          }
        }
      }
    }
    if (Math.abs(b.x) > 5.5 || Math.abs(b.z) > 7.5 || this.age > 9) {
      this.turnover('Aus')
      return
    }
    if (
      this.age < 0.14 ||
      (shot && !shot.blocked && !this.ring && !this.board && this.velocity.y > 0 && this.age < 1)
    )
      return
    const candidates = this.actors.filter(
      (a) =>
        !a.stun &&
        (!shot || a !== shot.by || this.age > 0.52) &&
        b.y < a.p.height / 100 + 0.08 + a.rise &&
        dist(a.s, b) < 0.39 + a.p.stats[9] * 0.0035,
    )
    const cost = (a: Actor) => dist(a.s, b) - a.rise * 0.4 - a.p.stats[9] * 0.003
    const a = candidates.sort((a, c) => cost(a) - cost(c))[0]
    if (a) {
      const tip = shot && a.team === this.offense && a.tip && dist(a.s) < rules.close
      this.control(a)
      if (tip) this.finish(a, 'Tip-in')
    }
  }
  contact() {
    for (const a of this.actors)
      for (const b of this.actors) {
        if (a.id >= b.id) continue
        const d = dist(a.s, b.s),
          gap = 0.32 * (a.p.width + b.p.width) + (a.input.stance || b.input.stance ? 0.09 : 0)
        if (d >= gap) continue
        if (a.team !== b.team) {
          const attacker = a.team === this.offense ? a : b
          if (
            attacker !== this.carrier &&
            attacker.input.stance &&
            Math.hypot(attacker.s.vx, attacker.s.vz) > 1.12 &&
            this.carrier
          ) {
            this.foul(attacker)
            return
          }
        }
        const dx = (a.s.x - b.s.x) / (d || 1),
          dz = d ? (a.s.z - b.s.z) / d : 1
        const guard = a.team === this.offense ? b : a,
          drive = guard === a ? b : a
        const direct =
          drive === this.carrier &&
          guard.team !== drive.team &&
          guard.input.stance &&
          !guard.stun &&
          !guard.jump
        const sign = drive === a ? 1 : -1
        const closing = -sign * (drive.s.vx * dx + drive.s.vz * dz)
        const planted =
          direct &&
          closing > 0 &&
          dist(guard.s) < dist(drive.s) &&
          Math.hypot(guard.s.vx, guard.s.vz) < 2.8
        if (planted) {
          // Remove only the inward component. Keep the tangent for a drive around the hip.
          const slow = sign * closing * defense.contact
          drive.s.vx += slow * dx
          drive.s.vz += slow * dz
        }
        const ma = a.mass * (planted && guard === a ? 2 : 1),
          mb = b.mass * (planted && guard === b ? 2 : 1)
        for (const [actor, f] of [
          [a, mb],
          [b, -ma],
        ] as const) {
          const step = (Math.min(0.075, gap - d) * f) / (ma + mb)
          actor.s.x = clamp(actor.s.x + step * dx, -5.19, 5.19)
          actor.s.z = clamp(actor.s.z + step * dz, -7.19, 7.19)
        }
      }
  }
  mark(a: Actor) {
    const ball = this.carrier
    if (ball && dist(a.s, ball.s) < 1.62) return ball
    return this.closest(a.s, this.offense)
  }
  move(a: Actor) {
    const held = a === this.carrier
    const s = a.s
    for (const k of [
      'jump',
      'steal',
      'stun',
      'call',
      'catchTime',
      'passTime',
      'follow',
      'tip',
    ] as const)
      a[k] = Math.max(0, a[k] - dt)
    if (!a.follow && !a.wind) {
      a.release = undefined
      a.finish = ''
      a.sequence = undefined
    }
    if (a.quick !== undefined && (!held || a.catchTime <= 0.1)) {
      const target = a.quick
      a.quick = undefined
      if (held && !a.slot.bot && a.catchTime > 0) this.action(a.id, 'pass', target)
    }
    if (a.slot.bot) this.think?.(this, a)
    if (a.swipe) {
      a.swipe = Math.max(dt, a.swipe - dt)
      if (this.carrier && this.carrier.team !== a.team) this.trySteal(a, this.carrier)
      else a.swipe = 0
    }
    const stance = a.input.stance
    const defending = stance && a.team !== this.offense && !a.stun && !a.jump
    const mark = defending && this.carrier ? this.mark(a) : undefined
    const scale = a.stun
      ? 0.1
      : a.wind || this.opening
        ? 0
        : stance
          ? held
            ? 0.42
            : defending
              ? defense.speed
              : 0.65
          : 1
    const yaw = s.yaw,
      last = a.observed
    let x = a.input.x * scale,
      z = a.input.z * scale
    if (mark && !this.opening) {
      const d = dist(s, mark.s)
      const input = Math.hypot(x, z)
      if (d < defense.range && input > tuning.deadzone) {
        const offset = clamp((mark.s.z - s.z) * 1.6, -1, 1)
        z += offset * defense.assist * input * (1 - d / defense.range)
        if (d > 0 && d < defense.stop) {
          const nx = (mark.s.x - s.x) / d,
            nz = (mark.s.z - s.z) / d
          const inward = Math.max(0, nx * x + nz * z) * 0.55
          x -= nx * inward
          z -= nz * inward
        }
        const cap = Math.max(1, Math.hypot(x, z) / defense.speed)
        x /= cap
        z /= cap
      }
    }
    a.g.tick({ x, z, sprint: a.input.sprint && scale === 1 }, defending ? defense.response : 1)
    const move = (a.observed = a.g.dribble.last)
    if (move && move !== last && held) {
      this.moves[move.kind] = (this.moves[move.kind] || 0) + 1
      const b = this.closest(s, 1 - a.team),
        spec = rules.ankle
      const wrong = -(b.s.vx * move.dx + b.s.vz * move.dz)
      if (
        !b.jump &&
        dist(b.s, s) < spec.distance &&
        wrong > spec.speed &&
        this.random() <
          spec.chance *
            (a.p.stats[1] / 100) *
            Math.min(1, wrong / 3) *
            (a.g.dribble.chain > 1 ? 1 : 0.6)
      )
        b.stun = spec.duration
    }
    const face = held ? rim : (mark?.s ?? this.carrier?.s ?? this.ball)
    if (
      (stance || a.jump || a.wind || a.follow || (!held && s.intensity < 0.2)) &&
      !a.g.dribble.active
    ) {
      const angle =
        Math.atan2(s.x - face.x, s.z - face.z) +
        (held && stance && a.charge < 0 && !a.wind ? Math.PI : 0)
      s.yaw = yaw
      const e = angle - s.yaw
      s.yaw += clamp(Math.atan2(Math.sin(e), Math.cos(e)), -dt * 15, dt * 15)
    }
    if (held && a.wind) {
      a.wind = Math.max(0, a.wind - dt)
      const q = a.sequence!
      stepFinish(a, q)
      const ball = a.pose(true).ball
      if (ball.y > 1.92) {
        for (const guard of this.team(1 - a.team)) {
          if (guard.stun || guard.rise < 0.16 || q.tried & (1 << guard.id)) continue
          const hand = guard.hand(guard.pose(false))
          if (Math.hypot(dist(ball, hand), ball.y - hand.y) > 0.36) continue
          q.tried |= 1 << guard.id
          if (this.random() < guard.p.stats[8] * 0.0054) {
            this.ball = ball
            q.stop = 1 - a.wind / q.duration
            a.follow = 0.38
            a.wind = 0
            a.stat.attempts++
            a.stat.twoAttempts++
            this.shot = { by: a, value: 2, blocked: true, gate: new BasketGate() }
            guard.stat.blocks++
            this.touch = guard.id
            this.say('Block · ' + guard.p.name)
            this.loose({ x: -2.7, y: -1.3, z: (this.random() - 0.5) * 4 })
            return
          }
        }
      }
      if (!a.wind) this.shoot(a, 0, true)
    }
  }
  tick() {
    if (this.phase === 'Ende') return
    this.time += dt
    this.elapsed += dt
    if (this.ttl > 0) {
      this.ttl -= dt
      if (this.ttl <= 0) this.message = ''
    }
    if (this.phase === 'Vorbereitung') {
      if (this.elapsed >= 1) this.set('Shoot for Ball')
      return
    }
    if (this.phase === 'Check Ball') {
      if (this.elapsed >= rules.check) this.set('Live')
      return
    }
    if (!this.opening && !this.live) {
      for (const a of this.actors)
        if (a.sequence) {
          a.follow = Math.max(0, a.follow - dt)
          if (!a.follow) a.sequence = undefined
        }
      if (this.elapsed > 0.88) this.check()
      return
    }
    if (this.opening && this.carrier && this.elapsed > rules.openingLimit) {
      this.restart('Shoot for Ball', 1 - this.offense)
      this.place(true)
      return
    }
    if (this.live) {
      this.possessionTime += dt
      this.clock = Math.max(0, this.clock - dt)
      if (this.clock < 1e-8 && !this.shot) {
        this.turnover('Zeit ab')
        return
      }
    }
    for (const a of this.actors) {
      if (!this.opening || a === this.carrier) this.move(a)
      if (!this.opening && !this.live) return
    }
    if (this.live) this.contact()
    if (!this.live && !this.opening) return
    if (this.carrier) {
      this.ball = this.carrier.pose(true).ball
      if (this.clear && points(this.carrier.s) === 3) this.clear = false
    } else {
      this.age += dt
      if (this.pass) this.advancePass(this.pass)
      else this.flight()
    }
  }
  snapshot() {
    const v = this.velocity
    const t = Math.max(
      0,
      (v.y + Math.sqrt(v.y * v.y + 19.62 * Math.max(0, this.ball.y - 1))) / 9.81,
    )
    return {
      time: this.time,
      phase: this.phase,
      clock: this.clock,
      score: [...this.score],
      offense: this.offense,
      owner: this.owner,
      clear: this.clear,
      message: this.message,
      ball: { ...this.ball },
      target: this.pass?.to.id ?? -1,
      passer: this.pass?.from.id ?? -1,
      finisher: this.carrier?.wind ? this.owner : undefined,
      finishLabel:
        this.carrier && !this.clear && dist(this.carrier.s) <= rules.close
          ? (this.carrier.sequence?.dunk ?? this.selection(this.carrier).dunk)
            ? 'Dunk'
            : 'Korbleger'
          : '',
      passes: this.actors.map((a) => a.stat.passes),
      indicator:
        this.free && this.live
          ? { x: clamp(this.ball.x + t * v.x, -5.1, 5.1), z: clamp(this.ball.z + t * v.z, -7, 7) }
          : null,
      actors: this.actors.map((a) => ({
        id: a.id,
        ...a.slot,
        team: a.team,
        pose: a.pose(a === this.carrier),
        stride: a.s.stride,
        walk: a.s.intensity,
        brake: a.s.brake,
        energy: a.s.stamina,
        charge: a.charge,
        green: this.green(a),
        call: a.call > 0,
        move: a.g.dribble.active?.kind,
        stat: this.phase === 'Ende' ? { ...a.stat } : undefined,
      })),
    }
  }
}
export type Frame = ReturnType<Match['snapshot']>
