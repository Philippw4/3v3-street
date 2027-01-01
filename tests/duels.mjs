import { WebSocket } from 'ws'
import { once } from 'node:events'
import { setTimeout as wait } from 'node:timers/promises'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import process from 'node:process'
const { performance, console, setTimeout } = globalThis
async function game(n) {
  let code,
    start = false,
    results = [],
    total = 0
  const clients = []
  for (let i = 0; i < 2 * n; i++) {
    const ws = new WebSocket('ws://127.0.0.1:18789', { origin: 'http://127.0.0.1:4175' })
    clients.push(ws)
    let seq = 0,
      uid = '',
      ready = false,
      settings = false,
      last = 0,
      id = -1
    const send = (type, data = {}) => ws.send(JSON.stringify({ version: 'alpha-3', type, ...data }))
    const input = (action) =>
      send('input', {
        x: 0,
        z: 0,
        sprint: false,
        stance: false,
        seq: ++seq,
        round: 1,
        stamp: performance.now(),
        action,
      })
    ws.on('message', (buf) => {
      const d = JSON.parse(buf)
      if (d.type === 'error') throw Error(d.message)
      if (d.type === 'session') {
        uid = d.uid
        code = d.code
      }
      if (d.type === 'lobby') {
        const r = d.lobby
        id = r.members.find((u) => u.uid === uid).id
        if (i === 0 && !settings) {
          settings = true
          send('settings', { size: n, level: 3, limit: 2 * n, fill: false })
          return
        }
        if (!r.fill && !ready) {
          ready = true
          send('ready', { ready: true })
        }
        if (!i && !start && r.members.length === 2 * n && r.members.every((u) => u.ready)) {
          start = true
          send('start')
        }
      }
      if (d.type !== 'frame') return
      total++
      assert(d.frame.actors.every((a) => !a[3]))
      const f = d.frame
      if (f.phase === 'Ende') {
        assert(Math.max(...f.score) >= 21)
        results.push([f.time, f.score.join('-')])
        return
      }
      if (
        f.owner === id &&
        ['Live', 'Shoot for Ball'].includes(f.phase) &&
        performance.now() - last > 1500
      ) {
        last = performance.now()
        input('shoot')
        setTimeout(() => input('release'), 700)
      }
    })
    await once(ws, 'open')
    send(i ? 'join' : 'create', { name: 'Gast' + i, code })
    for (let j = 0; j < 200 && !ready; j++) await wait(30)
    assert(ready)
  }
  for (let j = 0; j < 2400 && results.length < clients.length; j++) await wait(100)
  assert.equal(results.length, n * 2)
  assert(results.every(([t, s]) => s === results[0][1] && t === results[0][0]))
  for (const c of clients) c.send(JSON.stringify({ type: 'leave' }))
  console.log(n, total, results)
}
const server = spawn(process.execPath, ['server-dist/index.mjs'], {
  env: {
    ...process.env,
    PORT: '18789',
    HOST: '127.0.0.1',
    NODE_ENV: 'test',
    ALLOWED_ORIGINS: 'http://127.0.0.1:4175',
  },
})
try {
  for (let i = 0; i < 200; i++) {
    const response = await globalThis.fetch('http://127.0.0.1:18789/health').catch(() => undefined)
    if (response?.ok) {
      assert.equal((await response.json()).version, 'alpha-3')
      break
    }
    assert.equal(server.exitCode, null)
    await wait(100)
  }
  await Promise.all([game(1), game(2), game(3)])
} finally {
  server.kill()
}
