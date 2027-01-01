import { clamp, tuning } from '../config/game'
import { roster } from '../game/characters/roster'
import type { Frame } from '../match/game'
import { neutral, type Action, type Input } from '../match/model'
import { decode, limits, version, type Lobby } from './protocol'
const storage = '3v3-street:session'
export function serverURL() {
  const local = ['localhost', '127.0.0.1'].includes(location.hostname)
  const value = import.meta.env.VITE_SERVER_URL || (local ? 'ws://127.0.0.1:8787/' : '')
  if (!value) return ''
  try {
    const u = new URL(value)
    if (
      u.protocol === 'wss:' ||
      (local && u.protocol === 'ws:' && ['127.0.0.1', 'localhost'].includes(u.hostname))
    )
      return u.href
  } catch {
    /* no endpoint */
  }
  return ''
}
type Session = { code: string; uid: string; secret: string }
type Sample = { frame: Frame; now: number }
export class Client {
  ws?: WebSocket
  session?: Session
  room?: Lobby
  pending: { seq: number; stamp: number; input: Input }[] = []
  input = neutral()
  seq = 0
  last = 0
  rtt = 0
  held = -1
  retry = 0
  lost = 0
  timer = 0
  heartbeat = 0
  seen = 0
  onFrame?: (f: Frame) => void
  samples: Sample[] = []
  dx = 0
  dz = 0
  constructor(
    public status: (s: string) => void,
    public lobby: (r: Lobby, id: string) => void,
  ) {}
  send(data: unknown) {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(data))
  }
  resume() {
    try {
      const session = JSON.parse(sessionStorage.getItem(storage) ?? 'null')
      if (session?.secret) {
        this.session = session
        this.connect({ type: 'resume', ...session })
        return true
      }
    } catch {
      /* no session */
    }
    return false
  }
  close() {
    clearTimeout(this.timer)
    clearInterval(this.heartbeat)
    this.send({ type: 'leave' })
    const ws = this.ws
    this.ws = undefined
    ws?.close()
    this.session = this.room = undefined
    this.retry = this.lost = 0
    this.reset()
    try {
      sessionStorage.removeItem(storage)
    } catch {
      /* optional */
    }
  }
  reset() {
    this.seq = this.last = this.dx = this.dz = 0
    this.pending = []
    this.samples = []
    this.held = -1
    this.input = neutral()
  }
  connect(data: Record<string, unknown>) {
    const url = serverURL()
    if (!url) {
      this.status(
        'Online-Server noch nicht eingerichtet. Training und lokale Spiele sind verfügbar.',
      )
      return
    }
    clearTimeout(this.timer)
    clearInterval(this.heartbeat)
    this.ws?.close()
    this.status(this.session ? 'Verbindung wird wiederhergestellt …' : 'Verbinde …')
    const ws = (this.ws = new WebSocket(url))
    this.seen = performance.now()
    ws.onopen = () => {
      if (ws === this.ws) this.send({ ...data, version })
    }
    this.heartbeat = window.setInterval(() => {
      const now = performance.now()
      if (now - this.seen > limits.timeout) {
        ws.close()
        return
      }
      this.send({ type: 'ping', at: now })
      if (
        this.room?.running &&
        now - this.last > 600 &&
        this.samples.at(-1)?.frame.phase !== 'Ende'
      )
        this.control(this.input)
    }, 800)
    ws.onmessage = (e) => {
      if (ws !== this.ws) return
      const d = JSON.parse(e.data)
      const now = (this.seen = performance.now())
      switch (d.type) {
        case 'pong':
          this.rtt = clamp(now - d.at, 0, 500)
          break
        case 'session':
          this.session = { uid: d.uid, secret: d.secret, code: d.code }
          try {
            sessionStorage.setItem(storage, JSON.stringify(this.session))
          } catch {
            /* tab only */
          }
          this.retry = this.lost = 0
          this.reset()
          this.status('')
          break
        case 'error':
          if (data.type === 'resume' && d.message.includes('Sitzung')) {
            if (this.retry < 5) ws.close()
            else this.close()
          }
          this.status(d.message)
          break
        case 'lobby': {
          const room: Lobby = d.lobby
          if (this.room?.round !== room.round || !room.running) this.reset()
          this.room = room
          this.lobby(room, this.session!.uid)
          break
        }
        case 'frame': {
          if (this.room?.round !== d.round) return
          this.pending = this.pending.filter((p) => p.seq > d.ack)
          const frame = decode(d.frame)
          this.samples.push({ now, frame })
          if (this.samples.length > 5) this.samples.shift()
          this.onFrame?.(frame)
          break
        }
      }
    }
    ws.onclose = () => {
      if (ws !== this.ws) return
      clearInterval(this.heartbeat)
      if (!this.session) {
        this.status('Server nicht erreichbar. Erneut versuchen oder lokal spielen.')
        return
      }
      this.lost ||= Date.now()
      if (Date.now() - this.lost > limits.grace) {
        this.close()
        this.status('Sitzung abgelaufen. Bitte zurück zur Auswahl.')
        return
      }
      this.status('Verbindung verloren · KI übernimmt')
      this.timer = window.setTimeout(
        () => this.connect({ type: 'resume', ...this.session }),
        Math.min(4500, 450 * 2 ** this.retry++),
      )
    }
  }
  control(input: Input, action?: Action, to?: number) {
    const stamp = performance.now()
    const prev = this.input
    this.input = input
    if (!this.room?.running || this.ws?.readyState !== 1 || !this.samples.length) return
    if (action === 'shoot') this.held = stamp
    if (action === 'release' || action === 'cancel') this.held = -1
    if (
      !action &&
      stamp - this.last < 33 &&
      (input.x || input.z) &&
      prev.sprint === input.sprint &&
      prev.stance === input.stance
    )
      return
    this.last = stamp
    const seq = ++this.seq
    this.pending.push({ input, stamp, seq })
    if (this.pending.length > 64) this.pending.shift()
    this.send({ type: 'input', ...input, seq, stamp, action, to, round: this.room.round })
  }
  view(id: number) {
    const now = performance.now(),
      latest = this.samples.at(-1)
    if (!latest) return
    const target = now - 70
    const a = this.samples.filter((s) => s.now <= target).at(-1) ?? this.samples[0]
    const b = this.samples.find((s) => s.now > target) ?? latest
    const k = clamp((target - a.now) / Math.max(1, b.now - a.now), 0, 1)
    const frame = structuredClone(latest.frame)
    if (frame.phase !== a.frame.phase || frame.phase !== b.frame.phase) return frame
    const blend = (x: number, y: number) => x + (y - x) * k
    for (const axis of ['x', 'y', 'z'] as const)
      frame.ball[axis] = blend(a.frame.ball[axis], b.frame.ball[axis])
    for (const actor of frame.actors) {
      const i = actor.id,
        p = actor.pose
      if (i !== id) {
        const from = a.frame.actors[i].pose,
          to = b.frame.actors[i].pose
        for (const key of ['x', 'z', 'jump', 'reach', 'bx', 'by', 'bz', 'flex'] as const)
          p[key] = blend(from[key], to[key])
        const angle = to.yaw - from.yaw
        p.yaw = from.yaw + k * Math.atan2(Math.sin(angle), Math.cos(angle))
      } else {
        let x = 0,
          z = 0
        if (frame.phase === 'Live' && actor.charge < 0 && !actor.move) {
          const cmds = this.pending.length
            ? this.pending
            : [{ stamp: latest.now - this.rtt / 2, input: this.input }]
          for (let j = 0; j < cmds.length; j++) {
            const { stamp, input } = cmds[j]
            const dt =
              clamp((cmds[j + 1]?.stamp ?? now) - Math.max(stamp, now - 120), 0, 120) / 1000
            const v =
              ((dt * tuning.speed * roster[actor.index].stats[0]) / 100) *
              (input.stance ? 0.5 : input.sprint && actor.energy > 0 ? tuning.sprint : 1)
            x += input.x * v
            z += input.z * v
          }
        }
        this.dx += (x - this.dx) * 0.42
        this.dz += (z - this.dz) * 0.42
        p.x = clamp(p.x + this.dx, -5.19, 5.19)
        p.z = clamp(p.z + this.dz, -7.19, 7.19)
        if (actor.charge >= 0 && this.held >= 0) actor.charge = (now - this.held) / 1000
        if (frame.owner === id) {
          if (a.frame.owner === id && b.frame.owner === id) frame.ball = { ...latest.frame.ball }
          frame.ball.x += this.dx
          frame.ball.z += this.dz
        }
      }
    }
    return frame
  }
}
