import { court as c, tuning as t, dt, clamp, type V } from '../../config/game'
import type { Player } from '../characters/roster'
import type { BallPhysics } from '../physics/ball'
import { judge, trajectory, through } from '../rules/shots'
export interface Controls {
  x: number
  z: number
  sprint: boolean
}
type Ball =
  | { state: 'held' }
  | { state: 'charging'; time: number }
  | { state: 'flight'; pos: V; age: number; value: number; scored: boolean; returnAt: number }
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
    score: 0,
    feedback: '',
    success: false,
  }
}
export class Training {
  state = initial()
  ball: Ball = { state: 'held' }
  constructor(
    public player: Player,
    private physics: BallPhysics,
    private random = Math.random,
  ) {}
  reset() {
    this.physics.clear()
    this.state = initial()
    this.ball = { state: 'held' }
  }
  press() {
    if (this.ball.state === 'held') {
      this.ball = { state: 'charging', time: 0 }
      this.state.feedback = ''
      this.state.success = false
    }
  }
  cancel() {
    if (this.ball.state === 'charging') this.ball = { state: 'held' }
    this.state.vx = this.state.vz = 0
    this.state.motion = 'Idle'
  }
  release() {
    if (this.ball.state !== 'charging') return
    const { timing, value, onTarget } = judge(this.player, this.state, this.ball.time, this.random)
    const { start, velocity, duration } = trajectory(
      this.state,
      this.player,
      onTarget,
      timing === 'Zu früh',
    )
    this.physics.launch(start, velocity)
    this.state.feedback = timing
    this.ball = {
      state: 'flight',
      pos: start,
      age: 0,
      value,
      scored: false,
      returnAt: duration + t.returnDelay,
    }
  }
  tick(input: Controls) {
    const s = this.state,
      p = this.player
    const n = Math.hypot(input.x, input.z)
    if (s.stamina <= 0) s.tired = true
    if (s.stamina >= t.restart) s.tired = false
    const sprint = n > 0.01 && input.sprint && !s.tired
    s.stamina = clamp(s.stamina + dt * (sprint ? -p.drain : t.regen), 0, t.stamina)
    const speed = (((t.speed * p.stats[0]) / 100) * (sprint ? t.sprint : 1)) / Math.max(1, n)
    const blend = 1 - Math.exp(-dt * t.response)
    s.vx += (input.x * speed - s.vx) * blend
    s.vz += (input.z * speed - s.vz) * blend
    const limitX = c.length / 2 - t.margin,
      limitZ = c.width / 2 - t.margin
    s.x = clamp(s.x + s.vx * dt, -limitX, limitX)
    s.z = clamp(s.z + s.vz * dt, -limitZ, limitZ)
    s.motion = n < 0.01 ? 'Idle' : sprint ? 'Sprint' : 'Laufen'
    if (n > 0.01) s.stride += (dt * (sprint ? 13 : 9) * p.stats[1]) / 90
    const b = this.ball
    if (b.state === 'charging') b.time += dt
    if (b.state !== 'flight') return
    const prev = b.pos
    b.age += dt
    b.pos = this.physics.step()
    if (!b.scored && through(prev, b.pos)) {
      b.scored = true
      s.score += b.value
      s.success = true
      s.feedback += '  +' + b.value
    }
    if (b.age >= b.returnAt) {
      if (!b.scored) s.feedback += ' · Daneben'
      this.physics.clear()
      this.ball = { state: 'held' }
    }
  }
}
