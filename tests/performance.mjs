import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { setTimeout as wait } from 'node:timers/promises'
import process from 'node:process'
const { fetch, console } = globalThis
const origin = 'http://127.0.0.1:4175'
const baseURL = origin + '/3v3-street/'
const env = {
  ...process.env,
  PORT: '8787',
  HOST: '127.0.0.1',
  ALLOWED_ORIGINS: origin,
  NODE_ENV: 'test',
}
const servers = ['server-dist/index.mjs', 'tests/e2e/serve.mjs'].map((file) =>
  spawn(process.execPath, [file], { env }),
)
const browser = await chromium.launch({
  args: ['--enable-unsafe-swiftshader', '--enable-precise-memory-info'],
})
try {
  for (const endpoint of [baseURL, 'http://127.0.0.1:8787/health']) {
    for (let i = 0; i < 100; i++) {
      if (
        await fetch(endpoint)
          .then((r) => r.ok)
          .catch(() => false)
      )
        break
      await wait(150)
    }
  }
  for (const mode of (
    process.env.MODES || 'training,local1,local2,local3,online1,online2,online3'
  ).split(',')) {
    const p = await browser.newPage({
      viewport: { width: 844, height: 390 },
      isMobile: true,
      hasTouch: true,
    })
    p.setDefaultTimeout(75000)
    p.on('pageerror', (e) => console.error(e.message))
    let bytes = 0,
      frames = 0
    p.on('websocket', (s) =>
      s.on('framereceived', ({ payload }) => {
        bytes += payload.length
        if (JSON.parse(payload.toString()).type === 'frame') frames++
      }),
    )
    await p.addInitScript(() => {
      const w = globalThis
      w.sample = { calls: 0, triangles: 0, dry: false }
      for (const key of [
        'drawElements',
        'drawArrays',
        'drawElementsInstanced',
        'drawArraysInstanced',
      ]) {
        const proto = w.WebGL2RenderingContext.prototype
        const draw = proto[key]
        proto[key] = function (...args) {
          w.sample.calls++
          w.sample.triangles += args[key.startsWith('drawElements') ? 1 : 2] / 3
          if (!w.sample.dry) return draw.apply(this, args)
        }
      }
      let seed = 47
      w.Math.random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296
    })
    await p.goto(baseURL)
    await p.waitForSelector('#start:enabled')
    const size = +mode.at(-1)
    if (mode === 'training') await p.locator('#start').tap()
    else {
      if (mode.startsWith('online')) {
        await p.locator('#online').tap()
        await p.locator('#guest').fill('Bench')
        await p.locator('#create').tap()
        await p.locator('#format').selectOption({ index: size - 1 })
        await p.waitForFunction(
          (n) => globalThis.document.querySelector('#limit').options.length === n * 2,
          size,
        )
        await p.locator('#difficulty').selectOption({ index: 1 })
        await p.waitForTimeout(500)
        await p.locator('#ready').tap()
        await p.locator('#launch').tap()
      } else {
        await p.locator('#solo').tap()
        await p.locator('#size').selectOption({ index: size - 1 })
        await p.locator('#level').selectOption({ index: 1 })
        await p.locator('#go').tap()
      }
      await p.waitForSelector('#arena[data-phase="Shoot for Ball"]')
      await p.keyboard.down('Space')
      await p.waitForTimeout(700)
      await p.keyboard.up('Space')
    }
    await p.waitForTimeout(2500)
    const cdp = await p.context().newCDPSession(p)
    await cdp.send('Performance.enable')
    const stats = async () =>
      Object.fromEntries(
        (await cdp.send('Performance.getMetrics')).metrics.map((v) => [v.name, v.value]),
      )
    const a = await stats()
    frames = bytes = 0
    const sample = async (dry) =>
      p.evaluate(async (dry) => {
        const w = globalThis
        w.sample.dry = dry
        const samples = []
        let t = w.performance.now()
        for (let n = 0; n < 27; n++) {
          await new w.Promise((resolve) => w.requestAnimationFrame(resolve))
          const now = w.performance.now()
          if (n >= 3) samples.push([now - t, w.sample.calls, w.sample.triangles])
          t = now
          w.sample.calls = w.sample.triangles = 0
        }
        const sorted = (i) => samples.map((a) => a[i]).sort((a, b) => a - b)
        const times = sorted(0)
        return {
          fps: +(24000 / times.reduce((a, b) => a + b)).toFixed(2),
          median: +times[11].toFixed(1),
          p95: +times[22].toFixed(1),
          calls: sorted(1)[11],
          triangles: Math.round(sorted(2)[11]),
        }
      }, dry)
    const real = await sample(false)
    const b = await stats(),
      seconds = b.Timestamp - a.Timestamp
    const net = { hz: +(frames / seconds).toFixed(2), kBps: +(bytes / seconds / 1000).toFixed(2) }
    const dry = mode === 'local3' || mode === 'training' ? await sample(true) : undefined
    console.log(
      JSON.stringify({
        mode,
        ...real,
        scriptMs: +(((b.ScriptDuration - a.ScriptDuration) * 1000) / 27).toFixed(2),
        heapMB: +(b.JSHeapUsedSize / 1e6).toFixed(2),
        ...net,
        dry,
      }),
    )
    await p.close()
  }
} finally {
  await browser.close()
  for (const s of servers) s.kill()
}
