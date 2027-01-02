import { clamp, tuning, defense } from '../config/game'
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
  jitter?: number
  snapHz?: number
  metric?: { hz: number; ms: number; now: number }
  private viewed = 0
  private period = 0
  private received = 0
  private flush?: ReturnType<typeof setTimeout>
  diagnostics(now: number) {
    const age = now - (this.samples.at(-1)?.now ?? now)
    const stat = this.metric && now - this.metric.now < 3000 ? this.metric : undefined
    const issue = this.lost
      ? 'Verbindung verloren'
      : age > 250
        ? 'Snapshots fehlen'
        : this.rtt > 200
          ? 'Hoher Ping'
          : (this.jitter ?? 0) > 25
            ? 'Unregelmäßige Pakete'
            : 'Keine Auffälligkeit'
    return {
      rtt: this.rtt || undefined,
      jitter: this.jitter,
      hz: stat?.hz,
      ms: stat?.ms,
      snap: age > 1500 ? undefined : this.snapHz,
      issue,
    }
  }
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
    clearTimeout(this.flush)
    this.flush = undefined
    this.metric = this.snapHz = this.jitter = undefined
    this.rtt = this.period = this.received = this.viewed = 0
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
          this.rtt = Math.max(0, now - d.at)
          break
        case 'metrics':
          this.metric = { hz: d.hz, ms: d.ms, now }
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
          while (this.pending.length && this.pending[0].seq <= d.ack) this.pending.shift()
          const prior = this.samples.at(-1)
          if (prior) {
            const diff = Math.abs(now - prior.now - (d.frame.time - prior.frame.time) * 1000)
            this.jitter = this.jitter === undefined ? diff : this.jitter + (diff - this.jitter) / 16
          }
          if (!this.period) this.period = now
          else if (++this.received && now - this.period >= 1000) {
            this.snapHz = (this.received * 1000) / (now - this.period)
            this.received = 0
            this.period = now
          }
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
      prev.stance === input.stance &&
      (prev.x || prev.z)
    ) {
      this.flush ??= setTimeout(
        () => {
          this.flush = undefined
          this.control(this.input)
        },
        Math.ceil(33 - stamp + this.last),
      )
      return
    }
    clearTimeout(this.flush)
    this.flush = undefined
    this.last = stamp
    const seq = ++this.seq
    this.pending.push({ input, stamp, seq })
    if (this.pending.length > 64) this.pending.shift()
    this.send({ type: 'input', ...input, seq, stamp, action, to, round: this.room.round })
  }
  view(id: number, now = performance.now()) {
    const latest = this.samples.at(-1)
    if (!latest) return
    const smooth = 1 - Math.exp(-Math.max(0, now - (this.viewed || now - 16)) / 32)
    this.viewed = now
    const target = now - clamp(60 + (this.jitter ?? 5) * 2, 60, 130)
    let index = this.samples.length - 1
    while (index > 0 && this.samples[index].now > target) index--
    const a = this.samples[index],
      b = this.samples[index + 1] ?? latest
    const k = clamp((target - a.now) / Math.max(1, b.now - a.now), 0, 1)
    const src = latest.frame
    const ball = { ...src.ball }
    const frame = {
      ...src,
      ball,
      actors: src.actors.map((actor) => ({
        ...actor,
        pose: { ...actor.pose, ball, foot: { ...actor.pose.foot } },
      })),
    }
    if (
      frame.phase !== a.frame.phase ||
      frame.phase !== b.frame.phase ||
      frame.owner !== a.frame.owner ||
      frame.owner !== b.frame.owner
    ) {
      this.dx = this.dz = 0
      return frame
    }
    const blend = (x: number, y: number) => x + (y - x) * k
    if (frame.owner !== id || frame.finisher === id)
      for (const axis of ['x', 'y', 'z'] as const)
        frame.ball[axis] = blend(a.frame.ball[axis], b.frame.ball[axis])
    for (const actor of frame.actors) {
      const i = actor.id,
        p = actor.pose
      if (i !== id || frame.finisher === i) {
        const from = a.frame.actors[i].pose,
          to = b.frame.actors[i].pose
        for (const key of ['x', 'z', 'jump', 'reach', 'lift', 'bx', 'by', 'bz', 'flex'] as const)
          p[key] = blend(from[key], to[key])
        for (const key of ['sink', 'shift', 'split', 'spread', 'open', 'pivot'] as const)
          p.foot[key] = blend(from.foot[key], to.foot[key])
        actor.stride = blend(a.frame.actors[i].stride, b.frame.actors[i].stride)
        actor.walk = blend(a.frame.actors[i].walk, b.frame.actors[i].walk)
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
              (input.stance
                ? actor.team !== frame.offense
                  ? defense.speed
                  : id === frame.owner
                    ? 0.42
                    : 0.65
                : input.sprint && actor.energy > 0
                  ? tuning.sprint
                  : 1)
            x += input.x * v
            z += input.z * v
          }
        }
        this.dx += (x - this.dx) * smooth
        this.dz += (z - this.dz) * smooth
        const originalX = p.x,
          originalZ = p.z
        p.x = clamp(p.x + this.dx, -5.19, 5.19)
        p.z = clamp(p.z + this.dz, -7.19, 7.19)
        if (actor.charge >= 0 && this.held >= 0) actor.charge = (now - this.held) / 1000
        if (frame.owner === id) {
          frame.ball.x += p.x - originalX
          frame.ball.z += p.z - originalZ
        }
      }
    }
    return frame
  }
}
