// Separate loopback bundle. Only setup and placement are scripted.
// The real server accepts every action and steps the same Match, gate and Havok ball.
import { Match } from '../src/match/game'
import '../server/index'
if (process.env.HOST !== '127.0.0.1' || process.env.NODE_ENV !== 'test') throw Error('Nur lokal')
const tick = Match.prototype.tick
const staged = new WeakMap<Match, number>()
Match.prototype.tick = function () {
  const turn = this.score[0] / 2
  if (turn >= 4) return
  if (staged.get(this) !== turn && (this.phase !== 'Wechsel' || this.elapsed > 0.52)) {
    staged.set(this, turn)
    this.offense = 0
    this.check()
    this.set('Live')
    this.random = () => 0.07
    this.think = undefined
    this.owner = this.last = this.touch = turn % 2
    for (const a of this.actors) {
      Object.assign(a.s, {
        x: [-0.7, -1, 1.3, 1.15, 0.15, 2.1][a.id],
        z: [-2, 2, -3.3, -1.7, 1.6, 3][a.id],
        yaw: a.team ? Math.PI / 2 : -Math.PI / 2,
      })
    }
    const a = this.carrier!
    Object.assign(a.s, { x: turn < 2 ? 2.16 : 2.79, z: 0 })
    this.ball = a.pose(true).ball
  }
  if (this.live && this.carrier && !this.carrier.wind) {
    this.clock = 14
    if (turn === 2) {
      this.carrier.s.x = 2.79
      this.carrier.s.vx = 4
    }
  }
  tick.call(this)
}
