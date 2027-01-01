import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { WebSocketServer, WebSocket } from 'ws'
import Havok from '@babylonjs/havok'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine'
import { HavokBall } from '../src/game/physics/havok'
import { Clock } from '../src/core/clock'
import { clamp } from '../src/config/game'
import { Match } from '../src/match/game'
import { actions, lineups, neutral, type Slot } from '../src/match/model'
import { coach, seed } from '../src/match/ai'
import { encode, limits, version, type Settings, type Guest } from '../src/network/protocol'

const hk = await Havok({
  wasmBinary: Uint8Array.from(
    readFileSync('node_modules/@babylonjs/havok/lib/esm/HavokPhysics.wasm'),
  ).buffer,
})
const engine = new NullEngine()
const origins = (
  process.env.ALLOWED_ORIGINS || 'http://127.0.0.1:4174,http://localhost:3000,http://127.0.0.1:3000'
)
  .split(',')
  .map((s) => s.trim())
const http = createServer((req, res) => {
  if (req.url !== '/health') {
    res.writeHead(404)
    res.end()
    return
  }
  res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
  res.end(JSON.stringify({ ok: true, version, rooms: rooms.size }))
})
const wss = new WebSocketServer({
  noServer: true,
  maxPayload: limits.maxBytes,
  perMessageDeflate: false,
})
http.on('upgrade', (req, socket, head) => {
  if (req.url !== '/' || !origins.includes(req.headers.origin ?? '') || wss.clients.size >= 128) {
    socket.destroy()
    return
  }
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req))
})
const send = (ws: WebSocket | undefined, data: unknown) => {
  if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data))
}
const token = (n = 24) => randomBytes(n).toString('base64url')
type User = Guest & {
  ws?: WebSocket
  secret: string
  expiry: number
  seq: number
  stamp: number
  offset?: number
  press?: number
  at: number
}
type Game = {
  m: Match
  physics: HavokBall
  clock: Clock
  last: number
  update: number
  started: number
  ticks: number
  cost: number
  final: boolean
}
type Room = {
  code: string
  host: string
  members: User[]
  settings: Settings
  round: number
  game?: Game
  touched: number
}
const rooms = new Map<string, Room>()
function lobby(r: Room) {
  const members = r.members.map(({ uid, name, team, index, ready, online, id }) => ({
    uid,
    name,
    team,
    index,
    ready,
    online,
    id,
  }))
  for (const u of r.members)
    send(u.ws, {
      type: 'lobby',
      lobby: {
        code: r.code,
        host: r.host,
        members,
        ...r.settings,
        round: r.round,
        running: !!r.game,
      },
    })
}
function dispose(r: Room) {
  r.game?.physics.dispose()
  r.game = undefined
}
function drop(r: Room, u: User, permanent = false) {
  if (!r.members.includes(u)) return
  u.ws = undefined
  u.online = u.ready = false
  u.expiry = Date.now() + limits.grace
  if (r.game) {
    const a = r.game.m.actors[u.id]
    a.quick = undefined
    if (r.game.m.pass?.to === a) r.game.m.pass.next = undefined
    a.slot.bot = true
    a.input = neutral()
  }
  if (permanent) r.members = r.members.filter((p) => p !== u)
  if (!r.members.length) {
    dispose(r)
    rooms.delete(r.code)
    return
  }
  if (r.host === u.uid) r.host = r.members.find((p) => p.online)?.uid ?? r.members[0].uid
  lobby(r)
}
function start(r: Room) {
  if (
    !r.members.every((u) => u.ready && u.online) ||
    (!r.settings.fill && r.members.length !== r.settings.size * 2)
  )
    throw Error('Alle Plätze besetzen und Bereitschaft bestätigen.')
  const { size, level } = r.settings
  const teams: Slot[][] = [[], []]
  for (const u of r.members) {
    u.id = u.team * size + teams[u.team].length
    u.seq = u.stamp = 0
    u.offset = u.press = undefined
    teams[u.team].push({ index: u.index, name: u.name, bot: false })
  }
  const slots = lineups(size, teams)
  const physics = new HavokBall(engine, hk)
  const m = coach(
    new Match(
      physics,
      size,
      slots,
      level,
      process.env.NODE_ENV === 'test' ? seed(47) : Math.random,
    ),
  )
  r.round++
  r.game = {
    m,
    physics,
    clock: new Clock(2),
    last: performance.now(),
    update: 0,
    started: performance.now(),
    ticks: 0,
    cost: 0,
    final: false,
  }
}
function transmit(r: Room, g: Game) {
  const frame = JSON.stringify(encode(g.m.snapshot()))
  for (const u of r.members)
    if (
      u.ws?.readyState === WebSocket.OPEN &&
      (g.m.phase === 'Ende' || u.ws.bufferedAmount < 64000)
    )
      u.ws.send(`{"type":"frame","round":${r.round},"ack":${u.seq},"frame":${frame}}`)
  g.final = g.m.phase === 'Ende'
}
function int(x: unknown, min: number, max: number): x is number {
  return typeof x === 'number' && Number.isSafeInteger(x) && x >= min && x <= max
}
type Packet = Record<string, unknown>
function input(r: Room, u: User, d: Packet) {
  const { seq, x, z, sprint, stance, action, to, stamp, round } = d
  const game = r.game?.m
  if (
    !game ||
    game.phase === 'Ende' ||
    round !== r.round ||
    !int(seq, u.seq + 1, u.seq + 500) ||
    typeof stamp !== 'number' ||
    stamp < u.stamp ||
    !Number.isFinite(stamp)
  )
    return
  if (
    typeof x !== 'number' ||
    typeof z !== 'number' ||
    !Number.isFinite(x + z) ||
    Math.hypot(x, z) > 1.00001 ||
    typeof sprint !== 'boolean' ||
    typeof stance !== 'boolean'
  )
    return
  if (
    (action !== undefined && !actions.some((a) => a === action)) ||
    (to !== undefined && !int(to, 0, 5))
  )
    return
  const now = performance.now()
  u.offset ??= now - stamp
  const delta = now - stamp - u.offset
  if (delta > 1400 || delta < -500) {
    u.offset = undefined
    return
  }
  u.offset += clamp(delta, -3, 3)
  u.seq = seq
  u.stamp = stamp
  u.at = now
  const a = game.actors[u.id]
  if (a.slot.bot) return
  a.input = { x, z, sprint, stance }
  const key = actions.find((a) => a === action)
  if (!key) return
  let hold: number | undefined
  if (key === 'shoot' && a.charge < 0 && game.owner === u.id) u.press = stamp
  if (key === 'release' && u.press !== undefined && a.charge >= 0) {
    const window = limits.lag / 1000
    hold = clamp((stamp - u.press) / 1000, Math.max(0, a.charge - window), a.charge + window)
  }
  if (key === 'release' || key === 'cancel') u.press = undefined
  game.action(u.id, key, typeof to === 'number' ? to : -1, hold)
}
function update(r: Room, u: User, d: Packet) {
  const host = r.host === u.uid,
    settings = r.settings
  if (d.type === 'input') {
    input(r, u, d)
    return
  }
  if (r.game) {
    if (d.type !== 'rematch' || r.game.m.phase !== 'Ende') throw Error('Spiel läuft.')
    dispose(r)
    for (const p of r.members) {
      p.ready = false
      p.id = -1
    }
  } else if (d.type === 'settings' && host) {
    const { size, limit, level, fill } = d
    if (
      !int(size, 1, 3) ||
      !int(level, 0, 3) ||
      !int(limit, r.members.length, 2 * size) ||
      typeof fill !== 'boolean' ||
      (!fill && limit !== size * 2) ||
      [0, 1].some((t) => r.members.filter((m) => m.team === t).length > size)
    )
      throw Error('Teamgröße oder Spielerlimit prüfen.')
    r.settings = { size, level, limit, fill }
    for (const p of r.members) p.ready = false
  } else if (d.type === 'choose') {
    const p = d.uid === u.uid ? u : host ? r.members.find((p) => p.uid === d.uid) : undefined
    const { team, index } = d
    if (!p || !int(team, 0, 1) || !int(index, 0, 4) || (p !== u && index !== p.index))
      throw Error('Auswahl ungültig.')
    const mates = r.members.filter((a) => a.team === team && a !== p)
    if (mates.length >= settings.size || mates.some((a) => a.index === index))
      throw Error('Team voll oder Figur schon vergeben.')
    p.team = team
    p.index = index
    p.ready = false
  } else if (d.type === 'ready' && typeof d.ready === 'boolean') u.ready = d.ready
  else if (d.type === 'start' && host) start(r)
  else throw Error('Aktion nicht möglich.')
  lobby(r)
}
const failures = new Map<string, { time: number; n: number }>()
const alive = new Map<WebSocket, number>()
wss.on('connection', (ws, req) => {
  const ip = req.socket.remoteAddress ?? ''
  let r: Room | undefined,
    u: User | undefined,
    rate = 0,
    window = Date.now()
  const joined = window
  alive.set(ws, window)
  ws.on('pong', () => alive.set(ws, Date.now()))
  ws.on('error', () => ws.terminate())
  ws.on('close', () => {
    alive.delete(ws)
    if (r && u && u.ws === ws) drop(r, u)
  })
  ws.on('message', (buf, binary) => {
    const now = Date.now()
    if (now - window >= 1000) {
      rate = 0
      window = now
    }
    if (binary || ++rate > limits.rate) {
      ws.close(1008)
      return
    }
    try {
      const d = JSON.parse(buf.toString()) as Packet
      if (!d || typeof d !== 'object' || Array.isArray(d)) throw Error('Nachricht ungültig.')
      if (d.type === 'ping') {
        send(ws, { type: 'pong', at: d.at })
        return
      }
      if (r && u) {
        if (u.ws !== ws) return
        r.touched = now
        if (d.type === 'leave') {
          drop(r, u, true)
          ws.close()
          return
        }
        update(r, u, d)
        return
      }
      if (d.version !== version) throw Error('Version inkompatibel. Bitte neu laden.')
      const attempts = failures.get(ip)
      if (attempts && attempts.time > now && attempts.n >= 12)
        throw Error('Zu viele Versuche. Eine Minute warten.')
      if (typeof d.type !== 'string' || !['create', 'join', 'resume'].includes(d.type))
        throw Error('Lobby auswählen.')
      let room: Room | undefined
      if (d.type === 'create') {
        if (rooms.size >= limits.rooms) throw Error('Server ausgelastet.')
        let code = ''
        do {
          code = randomBytes(4).toString('hex').toUpperCase()
        } while (rooms.has(code))
        room = {
          code,
          members: [],
          settings: { size: 3, limit: 6, fill: true, level: 1 },
          host: '',
          round: 0,
          touched: now,
        }
      } else if (typeof d.code === 'string' && /^[A-F0-9]{8}$/.test(d.code))
        room = rooms.get(d.code)
      const prior = room?.members.find((p) => p.secret === d.secret && p.expiry > now && !p.online)
      if (!room || (d.type === 'resume' && !prior)) {
        if (attempts && attempts.time > now) attempts.n++
        else failures.set(ip, { time: now + 60000, n: 1 })
        throw Error('Lobby oder Sitzung nicht verfügbar.')
      }
      if (prior && d.type === 'resume') {
        u = prior
        u.seq = u.stamp = 0
        u.offset = u.press = undefined
        if (room.game) {
          const a = room.game.m.actors[prior.id]
          a.slot.bot = false
          a.input = neutral()
          room.game.final = false
        }
      } else {
        if (
          typeof d.name !== 'string' ||
          !/^([\p{L}\p{N}_-] ?){1,16}$/u.test(d.name) ||
          d.name.length > 16
        )
          throw Error('Gastname mit 1 bis 16 Buchstaben oder Ziffern eingeben.')
        if (room.game || room.members.length >= room.settings.limit)
          throw Error('Lobby voll oder Spiel läuft.')
        const team = room.members.filter((p) => p.team === 0).length < room.settings.size ? 0 : 1
        const index = [0, 1, 2, 3, 4].find(
          (i) => !room.members.some((p) => p.team === team && p.index === i),
        )!
        u = {
          uid: token(12),
          name: d.name,
          team,
          index,
          ready: false,
          online: true,
          id: -1,
          secret: '',
          expiry: 0,
          seq: 0,
          stamp: 0,
          at: 0,
        }
        room.members.push(u)
      }
      r = room
      r.touched = now
      rooms.set(r.code, r)
      u.ws = ws
      u.online = true
      u.secret = token()
      if (!r.members.find((p) => p.online && p.uid === room.host)) r.host = u.uid
      send(ws, { type: 'session', uid: u.uid, secret: u.secret, code: r.code })
      lobby(r)
    } catch (e) {
      send(ws, {
        type: 'error',
        message:
          e instanceof SyntaxError ? 'JSON ungültig.' : e instanceof Error ? e.message : 'Fehler',
      })
    }
  })
  const timeout = setTimeout(() => {
    if (!u && Date.now() - joined >= 9000) ws.close()
  }, 10000)
  ws.once('close', () => clearTimeout(timeout))
})
setInterval(() => {
  const now = Date.now()
  for (const [ws, t] of alive)
    if (now - t > limits.timeout) ws.terminate()
    else if (ws.readyState === 1) ws.ping()
  for (const [ip, a] of failures) if (a.time < now) failures.delete(ip)
  for (const r of rooms.values()) {
    for (const u of r.members.slice())
      if (
        (!u.online && u.expiry < now) ||
        ((!r.game || r.game.final) && now - r.touched > limits.idle)
      ) {
        u.ws?.close()
        drop(r, u, true)
      }
  }
}, limits.heartbeat)
setInterval(() => {
  const now = performance.now()
  for (const r of rooms.values()) {
    const g = r.game
    if (!g || g.final) continue
    for (const u of r.members)
      if (u.online && now - u.at > 1500) {
        const current = g.m.actors[u.id].input
        if (current.x || current.z || current.sprint || current.stance)
          g.m.actors[u.id].input = neutral()
      }
    const start = performance.now()
    g.clock.advance((now - g.last) / 1000, () => {
      g.m.tick()
      g.ticks++
    })
    g.cost += performance.now() - start
    if (now - g.started >= 1000 && g.ticks) {
      const metric = {
        type: 'metrics',
        hz: Math.round((g.ticks * 10000) / (now - g.started)) / 10,
        ms: +(g.cost / g.ticks).toFixed(4),
      }
      for (const u of r.members) if (u.ws && u.ws.bufferedAmount < 64000) send(u.ws, metric)
      g.started = now
      g.cost = g.ticks = 0
    }
    g.last = now
    if (now >= g.update || g.m.phase === 'Ende') {
      transmit(r, g)
      g.update += 50
      if (g.update < now) g.update = now + 50
    }
  }
}, 8)
http.listen(Number(process.env.PORT ?? 8787), process.env.HOST ?? '0.0.0.0', () =>
  console.log('Streetball', version, 'ready'),
)
