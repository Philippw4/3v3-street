import { spawn, type ChildProcess } from 'node:child_process'
import { setTimeout as wait } from 'node:timers/promises'
import { once } from 'node:events'
import { WebSocket } from 'ws'
import { test, afterAll, beforeAll, expect, vi } from 'vitest'
import { decode, version, type Lobby, type encode } from '../../src/network/protocol'
import { neutral } from '../../src/match/model'
const port = 18787,
  url = 'ws://127.0.0.1:' + port,
  origin = 'http://127.0.0.1:4174'
const health = async () => await (await fetch('http://127.0.0.1:' + port + '/health')).json()
let child: ChildProcess
beforeAll(async () => {
  child = spawn(process.execPath, ['server-dist/index.mjs'], {
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', ALLOWED_ORIGINS: origin },
    stdio: 'inherit',
  })
  await vi.waitFor(async () => expect(await health()).toMatchObject({ ok: true, version }), {
    timeout: 20000,
  })
}, 25000)
const peers: Peer[] = []
afterAll(() => {
  for (const p of peers) p.ws.terminate()
  child?.kill()
})
type Packet = {
  hz: number
  ms: number
  type: string
  lobby: Lobby
  frame: ReturnType<typeof encode>
  uid: string
  secret: string
  code: string
  ack: number
  message: string
}
class Peer {
  ws = new WebSocket(url, { origin })
  queue: Packet[] = []
  constructor() {
    peers.push(this)
    this.ws.on('message', (buf) => this.queue.push(JSON.parse(buf.toString())))
  }
  send(type: string, rest: object = {}) {
    this.ws.send(JSON.stringify({ version, type, ...rest }))
  }
  async read(type: string, filter: (p: Packet) => boolean = () => true) {
    for (let i = 0; i < 500; i++) {
      const index = this.queue.findIndex((p) => p.type === type && filter(p))
      if (index >= 0) return this.queue.splice(index, 1)[0]
      await wait(15)
    }
    throw Error('Keine Antwort ' + type)
  }
}
async function open() {
  const p = new Peer()
  await once(p.ws, 'open')
  return p
}
test('Origin, Versionsabgleich, Gastname und Code', async () => {
  const denied = new WebSocket(url, { origin: 'https://example.invalid' })
  await once(denied, 'error')
  const a = await open()
  a.send('create', { version: 'old' })
  expect((await a.read('error')).message).toContain('Version')
  a.send('join', { name: 'Test', code: '!' })
  expect((await a.read('error')).message).toContain('Lobby')
  a.send('create', { name: '<> ' })
  expect((await a.read('error')).message).toContain('Gastname')
  a.ws.close()
}, 15000)
test.each([1, 2, 3])(
  'Echte Lobby %iv, Charaktere, Eingaben, KI, Tokenwechsel und Freigabe',
  async (size) => {
    const a = await open(),
      b = await open()
    a.send('create', { name: 'Eins' })
    const session = await a.read('session'),
      code = session.code
    a.send('settings', { limit: 2, size, level: 2, fill: true })
    await a.read('lobby', (p) => p.lobby.limit === 2)
    b.send('join', { name: 'Zwei', code })
    const other = await b.read('session')
    b.send('start')
    await b.read('error')
    b.send('choose', { uid: other.uid, team: 0, index: 0 })
    await b.read('error')
    b.send('choose', { uid: other.uid, team: size === 1 ? 1 : 0, index: 2 })
    await b.read('lobby', (p) => p.lobby.members[1]?.index === 2)
    a.send('ready', { ready: true })
    b.send('ready', { ready: true })
    await a.read(
      'lobby',
      (p) => p.lobby.members.length === 2 && p.lobby.members.every((u) => u.ready),
    )
    a.send('start')
    const first = decode((await a.read('frame')).frame)
    expect(first.actors.length).toBe(2 * size)
    expect(first.actors.filter((a) => a.bot)).toHaveLength(size * 2 - 2)
    expect(first.score).toEqual(decode((await b.read('frame')).frame).score)
    b.send('choose', { uid: other.uid, index: 4, team: 1 })
    await b.read('error')
    a.send('input', { ...neutral(), round: 1, seq: 1, stamp: 20, x: 88, score: [999, 0] })
    expect((await a.read('frame')).ack).toBe(0)
    a.send('input', { ...neutral(), round: 1, seq: 2, stamp: 21, score: [999, 0], energy: 999 })
    a.send('input', { ...neutral(), round: 1, seq: 2, stamp: 21, x: 1 })
    const ack = decode((await a.read('frame', (p) => p.ack === 2)).frame)
    expect(ack.score).toEqual([0, 0])
    expect(ack.actors[0].energy).toBeLessThanOrEqual(100)
    a.ws.terminate()
    await b.read('lobby', (p) => p.lobby.host === other.uid)
    await b.read('frame', (p) => p.frame.actors[0][3])
    const c = await open()
    c.send('resume', { code, secret: 'not-a-ticket' })
    await c.read('error')
    c.send('resume', { code, secret: session.secret })
    expect((await c.read('session')).secret).not.toBe(session.secret)
    const resumed = decode((await c.read('frame')).frame)
    expect(resumed.actors[0].bot).toBe(false)
    expect(resumed.time).toBeGreaterThanOrEqual(ack.time)
    const perf = await c.read('metrics')
    expect(perf.hz).toBeGreaterThan(0)
    expect(perf.ms).toBeGreaterThan(0)
    expect(perf.hz).toBeLessThan(122)
    expect(resumed.actors[0].index).toBe(first.actors[0].index)
    c.send('leave')
    b.send('leave')
    await expect.poll(health, { timeout: 5000 }).toMatchObject({ rooms: 0 })
  },
  30000,
)
