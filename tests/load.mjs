const { fetch, performance, setTimeout, console } = globalThis
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { setTimeout as wait } from 'node:timers/promises'
import { WebSocket } from 'ws'
import { readFileSync } from 'node:fs'
import process from 'node:process'
const origin = 'http://127.0.0.1:4174'
const server = spawn(process.execPath, ['server-dist/index.mjs'], {
  env: { ...process.env, PORT: '18788', ALLOWED_ORIGINS: origin, HOST: '127.0.0.1' },
})
const health = async () => await (await fetch('http://127.0.0.1:18788/health')).json()
function usage() {
  const stat = readFileSync('/proc/' + server.pid + '/stat', 'utf8').split(' ')
  return { ticks: +stat[13] + +stat[14], rss: (+stat[23] * 4096) / 1048576 }
}
async function until(fn) {
  for (let i = 0; i < 500; i++) {
    if (fn()) return
    await wait(25)
  }
  throw Error('timeout')
}
async function room(rtt) {
  const sockets = []
  let code = '',
    start = 0,
    bytes = 0,
    frames = 0,
    drops = 0,
    agreed = 0,
    errors = 0,
    green = 0,
    move = 0,
    pass = 0
  const ticks = [],
    costs = []
  const scores = new Map(),
    acks = [],
    gaps = []
  for (const team of [0, 1]) {
    const ws = new WebSocket('ws://127.0.0.1:18788/', { origin })
    sockets.push(ws)
    let seq = 0,
      uid = '',
      ready = false,
      started = false,
      touch = 0,
      last = 0,
      have = 0,
      stamp = 0,
      recv = 0
    const sent = new Map()
    const send = (type, d = {}) => {
      if (ws.readyState === 1) ws.send(JSON.stringify({ version: 'alpha-4', type, ...d }))
    }
    const delay = () => (rtt < 0 ? 15 + Math.random() * 100 : rtt / 2)
    const input = (action, x = 0, to) => {
      const now = performance.now(),
        n = ++seq
      sent.set(n, now)
      stamp = Math.max(stamp, now + delay())
      setTimeout(
        () =>
          send('input', {
            seq: n,
            stamp: now,
            x,
            z: 0,
            sprint: false,
            stance: false,
            action,
            to,
            round: 1,
          }),
        stamp - now,
      )
    }
    ws.on('message', (buf) => {
      const d = JSON.parse(buf)
      if (d.type === 'error') throw Error(d.message)
      if (d.type === 'session') {
        uid = d.uid
        code = d.code
        if (team) send('choose', { uid, team: 1, index: 0 })
      }
      if (d.type === 'lobby') {
        const p = d.lobby.members.find((u) => u.uid === uid)
        if (!ready && p.team === team) {
          ready = true
          send('ready', { ready: true })
        }
        if (
          !team &&
          !started &&
          d.lobby.members.length === 2 &&
          d.lobby.members.every((u) => u.ready)
        ) {
          started = true
          send('start')
        }
      }
      if (d.type === 'metrics' && !team) {
        ticks.push(d.hz)
        costs.push(d.ms)
      }
      if (d.type !== 'frame') return
      bytes += buf.length
      frames++
      if (rtt < 0 && frames % 13 === 0) {
        drops++
        return
      }
      const now = performance.now()
      recv = Math.max(recv, now + delay())
      setTimeout(() => {
        const f = d.frame,
          t = performance.now()
        start ||= t
        if (last) gaps.push(t - last)
        last = t
        if (sent.has(d.ack)) {
          acks.push(t - sent.get(d.ack))
          sent.delete(d.ack)
        }
        const s = f.score.join('-')
        if (scores.has(f.time)) {
          agreed++
          if (scores.get(f.time) !== s) errors++
        } else scores.set(f.time, s)
        if (f.message.includes('Perfekt')) green++
        if (f.actors[team * 3][4]) move++
        if (f.target >= 0) pass++
        if (f.owner !== team * 3) {
          have = 0
          return
        }
        have ||= t
        if (t - touch < 1450) return
        if (f.phase === 'Shoot for Ball' || (f.phase === 'Live' && f.clock < 10)) {
          touch = t
          input('shoot')
          setTimeout(() => input('release'), 700)
        } else if (f.phase === 'Live' && !f.clear) {
          touch = t
          if (t - have < 500) {
            input('dribble', 1)
            setTimeout(() => input(undefined), 260)
          } else input('pass', 0, team * 3 + 1)
        }
      }, recv - now)
    })
    await once(ws, 'open')
    send(team ? 'join' : 'create', { code, name: team ? 'TestB' : 'TestA' })
    await until(() => uid)
  }
  await until(() => start)
  return () => {
    for (const ws of sockets) {
      ws.send(JSON.stringify({ type: 'leave' }))
      ws.close()
    }
    const seconds = (performance.now() - start) / 1000
    const quant = (a, p) => Math.round(a.sort((a, b) => a - b)[Math.floor(p * a.length)] ?? 0)
    return {
      rtt,
      samples: ticks.length,
      tickHz: ticks.reduce((v, n) => v + n, 0) / ticks.length,
      msPerTick: costs.reduce((v, n) => v + n, 0) / costs.length,
      seconds: +seconds.toFixed(2),
      frames,
      hz: frames / seconds / 2,
      kBps: bytes / seconds / 2000,
      drops,
      agreed,
      errors,
      green,
      move,
      pass,
      acks: acks.length,
      ack50: quant(acks, 0.5),
      ack95: quant(acks, 0.95),
      gap95: quant(gaps, 0.95),
      score: [...scores.values()].at(-1),
    }
  }
}
try {
  for (let i = 0; i < 120; i++) {
    try {
      if ((await health()).ok) break
    } catch {
      await wait(100)
    }
  }
  const rooms = await Promise.all([0, 50, 100, 150, 250, -1].map(room))
  const before = usage(),
    start = performance.now()
  console.log(await health())
  await wait(30000)
  const end = usage()
  console.log({
    cpuPercent: ((end.ticks - before.ticks) * 1000) / (performance.now() - start),
    rssMiB: end.rss,
  })
  for (const finish of rooms) console.log(JSON.stringify(finish()))
  await wait(800)
  console.log(await health())
} finally {
  server.kill()
}
