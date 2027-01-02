import { Dribbling, type DribbleCommand } from './dribble'
import { combo, styles } from '../../config/dribbling'
import { practiceDefaults, court as c, tuning as t, dt, clamp, type V } from '../../config/game'
import type { Player } from '../characters/roster'
import type { BallPhysics } from '../physics/ball'
import { judge, shotTime, trajectory, BasketGate } from '../rules/shots'
export interface Controls {
  x: number
  z: number
  sprint: boolean
}
type Ball =
  | { state: 'held' }
  | {
      state: 'charging'
      time: number
      started?: number
      windup: number
      finishRate: number
      released?: number
    }
  | {
      state: 'flight'
      pos: V
      age: number
      value: number
      scored: boolean
      returnAt: number
      gate: BasketGate
      start: V
      plantX: number
      plantZ: number
    }
function initial() {
  return {
    x: t.spawn,
    z: 0,
    vx: 0,
    vz: 0,
    stamina: t.stamina,
    tired: false,
    motion: 'Idle',
    stride: 0,
    bounce: 0,
    pulse: 0,
    cut: 0,
    yaw: -Math.PI / 2,
    plantTime: 0,
    intensity: 0,
    brake: 0,
    netTime: 0,
    rebound: 0,
    returning: null as V | null,
    score: 0,
    feedback: '',
    success: false,
  }
}
export class Training {
  readonly practice = { ...practiceDefaults }
  get releaseTime() {
    return shotTime(this.player, this.practice)
  }
  // Overholding settles into a set position. Releasing still launches a
  // jumper and keeps the original timing judgement.
  get preparation() {
    if (this.ball.state !== 'charging') return 0
    if (this.dribble.active) return 0
    const ratio = this.ball.time / this.releaseTime
    const ramp = clamp(
      (this.ball.time - this.ball.windup) /
        Math.max(0.13, 0.91 * this.releaseTime - this.ball.windup),
      0,
      1,
    )
    return ramp - 0.5 * clamp((ratio - 1.11) / 0.34, 0, 1)
  }
  dribble: Dribbling
  action(command: DribbleCommand, input: Controls) {
    if (this.ball.state !== 'held' || this.state.returning) return false
    const accepted = this.dribble.request(
      command,
      this.player,
      this.state,
      input,
      this.practice.drain,
    )
    if (accepted) this.state.feedback = ''
    return accepted
  }
  state = initial()
  ball: Ball = { state: 'held' }
  constructor(
    public player: Player,
    private physics: BallPhysics,
    private random = Math.random,
  ) {
    this.dribble = new Dribbling(player.hand)
  }
  reset() {
    this.physics.clear()
    this.dribble = new Dribbling(this.player.hand)
    this.state = initial()
    this.ball = { state: 'held' }
  }
  press(started?: number) {
    if (this.ball.state === 'held') {
      this.state.plantTime = 0
      this.dribble.queued = undefined
      const a = this.dribble.active
      // Finish the handoff on its authored path. Reserve time to gather
      // before the leading edge of the green window, even on a long spin.
      const remaining = a ? a.duration - a.elapsed : 0
      const finishRate = a
        ? Math.max(a.kind === 'stepback' ? 1.26 : 1.12, remaining / (0.57 * this.releaseTime))
        : 1
      this.ball = {
        state: 'charging',
        time: 0,
        started,
        windup: remaining / finishRate,
        finishRate,
      }
      this.state.feedback = ''
      this.state.success = false
    }
  }
  syncHold(now: number) {
    const b = this.ball
    if (b.state === 'charging' && b.started !== undefined && b.released === undefined)
      b.time = Math.max(0, now - b.started) / 1000
  }
  cancelShot() {
    if (this.ball.state === 'charging') this.ball = { state: 'held' }
  }
  cancel() {
    this.cancelShot()
    this.dribble.queued = undefined
    this.state.intensity = 0
    this.state.vx = this.state.vz = 0
    this.state.motion = 'Idle'
  }
  release(now?: number) {
    if (this.ball.state !== 'charging') return
    if (now !== undefined) this.syncHold(now)
    if (this.dribble.active) {
      this.ball.released = this.ball.time
      return
    }
    const { timing, feedback, value, onTarget } = judge(
      this.player,
      this.state,
      this.ball.time,
      this.random,
      this.practice,
    )
    const gather = this.preparation
    const windup = (1 - gather) * t.gather
    const { start, velocity, duration } = trajectory(
      this.state,
      this.player,
      onTarget,
      timing === 'Zu früh',
      this.practice.arc,
    )
    this.physics.launch(start, velocity)
    this.state.feedback = feedback
    this.ball = {
      state: 'flight',
      pos: start,
      age: -windup,
      plantX: start.x - this.state.x,
      plantZ: start.z - this.state.z,
      start,
      gate: new BasketGate(),
      value,
      scored: false,
      returnAt: duration + t.returnDelay,
    }
  }
  tick(input: Controls, responsiveness = 1) {
    const s = this.state,
      p = this.player
    const options = this.practice
    const n = Math.hypot(input.x, input.z)
    if (s.stamina <= 0) s.tired = true
    if (s.stamina >= t.restart) s.tired = false
    const style = styles[p.position]
    const moves = this.dribble
    moves.advance(this.ball.state === 'charging' ? this.ball.finishRate : 1)
    const move = moves.active
    const wantSprint =
      !move &&
      input.sprint &&
      !s.tired &&
      n >= (s.motion === 'Sprint' ? t.sprintStop : t.sprintStart)
    const speed = (options.speed * p.stats[0]) / 100
    const scale = n < t.deadzone ? 0 : (speed * (wantSprint ? options.sprint : 1)) / Math.max(1, n)
    const push =
      wantSprint && moves.link > combo.link - combo.sprintExit
        ? 1 + (style.burst * (moves.link - combo.link + combo.sprintExit)) / combo.sprintExit
        : 1
    const stick = move
      ? move.kind === 'stepback'
        ? 0
        : move.kind === 'hesitation'
          ? 0.12
          : 0.23
      : push
    if (this.ball.state === 'charging' && !move) s.plantTime += dt
    const plant =
      this.ball.state === 'charging' && !move
        ? Math.max(0, 1 - Math.max(0, s.plantTime - 0.085) * 7.5)
        : 1
    const dx = input.x * scale * stick * plant,
      dz = input.z * scale * stick * plant
    const before = Math.hypot(s.vx, s.vz)
    const reversing = dx * s.vx + dz * s.vz < 0
    const braking = Math.hypot(dx, dz) < before
    const response = reversing
      ? t.reverse * style.drive
      : braking
        ? options.braking
        : options.response * style.drive * (wantSprint ? 1.12 : 1)
    const blend = 1 - Math.exp(-dt * response * responsiveness)
    s.vx += (dx - s.vx) * blend
    s.vz += (dz - s.vz) * blend
    if (!scale && Math.hypot(s.vx, s.vz) < 0.025) s.vx = s.vz = 0
    const x = s.x,
      z = s.z
    const lx = c.length / 2 - t.margin,
      lz = c.width / 2 - t.margin
    s.x = clamp(x + (s.vx + moves.vx) * dt, -lx, lx)
    s.z = clamp(z + (s.vz + moves.vz) * dt, -lz, lz)
    if (s.x * s.vx > 0 && Math.abs(s.x) === lx) s.vx = 0
    if (s.z * s.vz > 0 && Math.abs(s.z) === lz) s.vz = 0
    const moved = Math.hypot(s.x - x, s.z - z)
    const moving = moved > 1e-6
    const sprint = wantSprint && moving
    s.stamina = clamp(
      s.stamina + dt * (move ? 0 : sprint ? -p.drain * options.drain : options.regen),
      0,
      t.stamina,
    )
    s.motion = move ? move.kind : !moving ? 'Idle' : sprint ? 'Sprint' : 'Laufen'
    const ratio = moved / dt / speed
    s.intensity += (Math.min(1, ratio / options.sprint) - s.intensity) * (1 - Math.exp(-dt * 22))
    s.brake = Math.max(s.brake - dt * 5, braking || reversing ? Math.min(1, before / speed) : 0)
    s.stride += moved * (3.4 - 0.75 * s.intensity) * (183 / p.height)
    const [stand, run, fast] = t.dribble
    const hz =
      stand +
      (run - stand) * Math.min(1, ratio) +
      (fast - run) * clamp((ratio - 1) / (options.sprint - 1), 0, 1)
    if (!move && this.ball.state === 'held') {
      s.pulse += dt * (2.45 + 1.6 * s.intensity) * style.pace
      const rhythm = style.pace * (1 + 0.085 * Math.sin(s.pulse) + 0.045 * Math.sin(s.pulse * 1.63))
      s.bounce = (s.bounce + dt * hz * options.rhythm * rhythm * (0.8 + p.stats[1] / 450)) % 1
    }
    s.netTime = Math.max(0, s.netTime - dt)
    s.rebound = Math.max(0, s.rebound - dt)
    if (!s.rebound) s.returning = null
    const faceRun = !move && moving && this.ball.state === 'held' && ratio > 0.2
    if (move?.kind === 'spin') s.yaw += moves.spin
    else if (faceRun || Math.hypot(s.x - c.rim.x, s.z) > 0.1) {
      const target = faceRun ? Math.atan2(x - s.x, z - s.z) : Math.atan2(s.x - c.rim.x, s.z)
      const error = Math.atan2(Math.sin(target - s.yaw), Math.cos(target - s.yaw))
      const limit = ((options.turn * Math.PI) / 180) * dt
      s.yaw += clamp(error, -limit, limit)
    }
    const across = (s.vx * Math.cos(s.yaw) - s.vz * Math.sin(s.yaw)) / speed
    s.cut += (clamp(across, -1, 1) - s.cut) * (1 - Math.exp(-dt * 12))
    moves.finish(p, s, input, options.drain)
    const b = this.ball
    if (b.state === 'charging') {
      if (b.released !== undefined && !moves.active) this.release()
      else if (b.started === undefined && b.released === undefined) b.time += dt
    }
    if (b.state !== 'flight') return
    const prev = b.pos
    b.age += dt
    if (b.age < -1e-8) return
    b.pos = this.physics.step()
    if (!b.scored && b.gate.cross(prev, b.pos)) {
      b.scored = true
      s.netTime = 0.32
      s.score += b.value
      s.success = true
      s.feedback += '  +' + b.value
    }
    if (b.age >= b.returnAt) {
      if (!b.scored) s.feedback += ' · Daneben'
      this.physics.clear()
      moves.hand = p.hand
      s.rebound = t.recover
      s.returning = b.pos
      this.ball = { state: 'held' }
    }
  }
}
