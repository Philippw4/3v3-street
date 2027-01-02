import { test, expect, type Page } from '@playwright/test'
import { decode } from '../../src/network/protocol'
import type { Frame } from '../../src/match/game'

async function player(p: Page, i: number, fixture = false) {
  await p.addInitScript((fixture) => {
    const original = WebSocket
    window.WebSocket = class extends original {
      constructor(url: string | URL, protocols?: string | string[]) {
        super(fixture ? String(url).replace('127.0.0.1:8787', '127.0.0.1:8788') : url, protocols)
        Object.assign(window, { gameSocket: this })
      }
    }
  }, fixture)
  await p.goto('./')
  await expect(p.locator('#start')).toBeEnabled({ timeout: 90000 })
  await p.locator('#fps').tap()
  await p.locator('#online').tap()
  await p.locator('#guest').fill(i ? 'GastB' : 'GastA')
}
async function keys(p: Page, id: number) {
  await p.evaluate((id) => {
    const area = document.getElementById('arena')!
    let touched = 0,
      passed = 0
    function key(code: string, ms: number) {
      window.dispatchEvent(new KeyboardEvent('keydown', { code }))
      setTimeout(() => window.dispatchEvent(new KeyboardEvent('keyup', { code })), ms)
    }
    window.setInterval(() => {
      const now = performance.now()
      if (area.hidden || area.dataset.owner !== String(id) || now - touched < 1150) return
      if (area.dataset.phase === 'Shoot for Ball') {
        key('Space', id ? 665 : 700)
        touched = now
      }
      if (area.dataset.phase === 'Live') {
        if (passed < 2) {
          key('Digit1', 45)
          passed++
        } else if (passed === 2) {
          // Make-it-take-it can otherwise end 21–0 without any offensive touch for a bot.
          key('Digit2', 45)
          passed++
        } else key('Space', id ? 665 : 700)
        touched = now
      }
    }, 75)
  }, id)
}
test('Zwei Browser, vier Bots, vollständiges 3v3 und Revanche @cdp', async ({
  browser,
  baseURL,
}, info) => {
  test.setTimeout(600000)
  const errors: string[] = []
  const contexts = await Promise.all(
    [0, 1].map((i) =>
      browser.newContext({
        baseURL,
        isMobile: true,
        hasTouch: true,
        viewport: { width: 740, height: 360 },
        recordVideo:
          process.env.CAPTURE && i === 0
            ? { dir: info.outputPath('video'), size: { width: 740, height: 360 } }
            : undefined,
      }),
    ),
  )
  const pages = await Promise.all(contexts.map((c) => c.newPage()))
  const [a, b] = pages
  const records: Frame[][] = [[], []]
  const taken: boolean[] = []
  const seen = new Set<string>()
  try {
    await Promise.all(
      pages.map(async (p, i) => {
        p.setDefaultTimeout(75000)
        p.on('pageerror', (e) => errors.push(e.message))
        p.on('websocket', (ws) =>
          ws.on('framereceived', ({ payload }) => {
            const d = JSON.parse(payload.toString())
            if (d.type !== 'frame' || d.round !== 1) return
            const f = decode(d.frame)
            records[i].push(f)
            if (!i) {
              const event = f.phase + ' ' + f.score.join('-')
              if (!seen.has(event)) {
                seen.add(event)
                console.log(event, Math.round(f.time))
              }
              if (taken.at(-1) !== f.actors[1].bot) taken.push(f.actors[1].bot)
            }
          }),
        )
        await player(p, i)
      }),
    )
    await a.locator('#create').tap()
    await expect(a.locator('#code')).toHaveText(/^[A-F0-9]{8}$/)
    await b.locator('#invite').fill((await a.locator('#code').innerText()).trim())
    await b.locator('#join').tap()
    await expect(b.locator('#character')).toHaveValue('1')
    await b.locator('#character').selectOption('2')
    await expect(a.locator('#members')).toContainText('Paul')
    await b.locator('#character').selectOption('1')
    await expect(a.locator('#members')).toContainText('Wolfgang')
    await a.locator('#character').selectOption('0')
    await expect(a.locator('#difficulty')).toHaveValue('1')
    await a.locator('#difficulty').selectOption('2')
    await expect(b.locator('#difficulty')).toHaveValue('2')
    for (const p of pages) await p.locator('#ready').tap()
    await expect(a.locator('#launch')).toBeEnabled()
    await a.screenshot({ path: info.outputPath('Lobby.png') })
    await Promise.all(pages.map(keys))
    await a.locator('#launch').tap()
    await Promise.all(
      pages.map((p, i) =>
        expect(p.locator('#arena')).toHaveAttribute('data-id', String(i), { timeout: 60000 }),
      ),
    )
    const log = records[0]
    expect(log[0].actors.map((a) => a.bot)).toEqual([false, false, true, true, true, true])
    await expect.poll(() => log.some((f) => f.phase === 'Live'), { timeout: 90000 }).toBe(true)
    await a.screenshot({ path: info.outputPath('Online.png') })
    await expect
      .poll(() => log.some((f) => f.target === 1) && log.some((f) => f.target === 0), {
        timeout: 90000,
      })
      .toBe(true)
    await Promise.all([a.keyboard.down('KeyA'), b.keyboard.down('KeyD')])
    await a.waitForTimeout(650)
    await Promise.all([a.keyboard.up('KeyA'), b.keyboard.up('KeyD')])
    await b.evaluate(() => (window as unknown as { gameSocket: WebSocket }).gameSocket.close())
    await expect.poll(() => taken.join(','), { timeout: 35000 }).toContain('false,true,false')
    await b.keyboard.down('KeyW')
    await b.waitForTimeout(700)
    await b.keyboard.up('KeyW')
    await expect(a.locator('#winner')).toBeVisible({ timeout: 360000 })
    const winner = (await a.locator('#winner').textContent()) ?? ''
    await expect(b.locator('#winner')).toHaveText(winner, { timeout: 45000 })
    await a.screenshot({ path: info.outputPath('Result.png') })
    const final = log.at(-1)!
    expect(Math.max(...final.score)).toBeGreaterThanOrEqual(21)
    expect(final.actors.every((a) => a.stat)).toBe(true)
    expect(final.actors.slice(2).some((a) => a.stat!.attempts > 0 || a.stat!.passes > 0)).toBe(true)
    expect(log.some((f) => f.actors[0].pose.z > 0.3)).toBe(true)
    expect(log.some((f) => f.actors[1].pose.z < -4.4)).toBe(true)
    const others = new Map(records[1].map((f) => [f.time, f.score.join('-')]))
    const pairs = log.filter((f) => others.has(f.time))
    expect(pairs.length).toBeGreaterThan(50)
    expect(pairs.every((f) => others.get(f.time) === f.score.join('-'))).toBe(true)
    console.log(
      'Gemeinsame Zustände',
      pairs.length,
      'Spielzeit',
      final.time,
      'Statistik',
      JSON.stringify(final.actors.map((a) => a.stat)),
    )
    await a.locator('#again').tap()
    for (const p of pages) await p.locator('#ready').tap()
    await a.locator('#launch').tap()
    for (const p of pages)
      await expect(p.locator('#teams')).toContainText('Wir 0 – 0 Gegner', { timeout: 35000 })
    expect(errors).toEqual([])
  } finally {
    await Promise.all(contexts.map((c) => c.close()))
    if (process.env.CAPTURE) await a.video()?.saveAs(info.outputPath('spiel.webm'))
  }
})
test('Direkter Doppelpass über zwei private Clients @cdp', async ({ browser, baseURL }, info) => {
  test.setTimeout(300000)
  const pages = await Promise.all(
    [0, 1].map(() =>
      browser.newPage({
        baseURL,
        isMobile: true,
        hasTouch: true,
        viewport: { width: 740, height: 360 },
        deviceScaleFactor: 0.65,
      }),
    ),
  )
  const [a, b] = pages
  const caught = new Set<string>()
  const errors: string[] = []
  const frames = [new Map<number, Frame>(), new Map<number, Frame>()]
  try {
    pages.forEach((page, i) =>
      page.on('websocket', (ws) => {
        let flight: Frame | undefined, previous: Frame | undefined
        ws.on('framereceived', ({ payload }) => {
          const d = JSON.parse(payload.toString())
          if (d.type !== 'frame') return
          const f = decode(d.frame)
          frames[i].set(f.time, f)
          if (f.phase !== 'Live' || f.actors[0].bot || f.actors[1].bot) {
            flight = previous = undefined
            return
          }
          if (f.target >= 0) {
            if (f.owner !== -1) errors.push('Besitz während Pass')
            if (!flight && previous && previous.passes[f.passer] + 1 !== f.passes[f.passer])
              errors.push('Passzählung')
            if (!i && !flight) console.log('Passversuch', f.passer, f.target, f.time)
            flight = f
          } else {
            if (flight && f.owner === flight.target && flight.passer < 2 && flight.target < 2) {
              const key = flight.passer + '>' + flight.target
              if (!i) console.log('Annahme', key, f.time)
              caught.add(i + ':' + key)
            }
            flight = undefined
          }
          previous = f
        })
      }),
    )
    await Promise.all(
      pages.map(async (p, i) => {
        p.setDefaultTimeout(75000)
        p.on('pageerror', (e) => errors.push(e.message))
        await player(p, i)
      }),
    )
    await a.locator('#create').tap()
    await expect(a.locator('#code')).toHaveText(/^[A-F0-9]{8}$/)
    await b.locator('#invite').fill((await a.locator('#code').innerText()).trim())
    await b.locator('#join').tap()
    await expect(b.locator('#character')).toHaveValue('1')
    for (const p of pages) await p.locator('#ready').tap()
    await a.screenshot({ path: info.outputPath('Room.png') })
    await Promise.all(
      pages.map((p, id) =>
        p.evaluate((id) => {
          const area = document.getElementById('arena')!
          let last = 0
          function key(code: string, ms: number) {
            window.dispatchEvent(new KeyboardEvent('keydown', { code }))
            setTimeout(() => window.dispatchEvent(new KeyboardEvent('keyup', { code })), ms)
          }
          function receive() {
            if (
              area.hidden ||
              (area.dataset.owner !== String(id) && area.dataset.target !== String(id)) ||
              performance.now() - last < 440
            )
              return
            if (area.dataset.phase === 'Shoot for Ball' && performance.now() - last > 1600) {
              key('Space', id ? 665 : 700)
              last = performance.now()
            } else if (area.dataset.phase === 'Live') {
              key('Digit1', 32)
              last = performance.now()
            }
          }
          new MutationObserver(receive).observe(area, {
            attributes: true,
            attributeFilter: ['data-owner', 'data-target', 'data-phase'],
          })
          setInterval(receive, 120)
        }, id),
      ),
    )
    await a.locator('#launch').tap()
    await expect
      .poll(() => [...caught].sort(), { timeout: 170000 })
      .toEqual(['0:0>1', '0:1>0', '1:0>1', '1:1>0'])
    const pairs = [...frames[0].values()].filter((f) => frames[1].has(f.time) && f.phase === 'Live')
    const compared = new Set<string>()
    for (const f of pairs) {
      const other = frames[1].get(f.time)!
      expect(other.owner).toBe(f.owner)
      if (f.target < 0 || f.passer >= 2 || f.target >= 2) continue
      compared.add(f.passer + '>' + f.target)
      expect(other.ball).toEqual(f.ball)
      expect(other.passes).toEqual(f.passes)
      expect(other.actors.map((a) => a.pose)).toEqual(f.actors.map((a) => a.pose))
      expect(f.actors[f.passer].pose.reach).toBeGreaterThanOrEqual(0)
    }
    expect([...compared].sort()).toEqual(['0>1', '1>0'])
    expect(pairs.some((f) => f.target >= 0 && f.actors[f.passer].pose.reach > 0.4)).toBe(true)
    console.log('Gemeinsame Live-Bilder', pairs.length)
    await a.screenshot({ path: info.outputPath('Pass.png') })
    expect(errors).toEqual([])
  } finally {
    await Promise.all(pages.map((p) => p.close()))
  }
})

test('Abschlüsse von beiden Clients mit identischen Posen, Ball und Punkten', async ({
  browser,
  baseURL,
}, info) => {
  test.setTimeout(240000)
  const pages = await Promise.all(
    [0, 1].map((i) =>
      browser.newPage({
        baseURL,
        isMobile: true,
        hasTouch: true,
        viewport: { width: 844, height: 390 },
        recordVideo:
          process.env.CAPTURE && i === 0
            ? { dir: info.outputPath('finish'), size: { width: 844, height: 390 } }
            : undefined,
      }),
    ),
  )
  const states = [new Map<number, Frame>(), new Map<number, Frame>()]
  const [a, b] = pages
  try {
    await Promise.all(
      pages.map(async (p, i) => {
        p.on('websocket', (ws) =>
          ws.on('framereceived', ({ payload }) => {
            const d = JSON.parse(payload.toString())
            if (d.type === 'frame') {
              const f = decode(d.frame)
              states[i].set(f.time, f)
            }
          }),
        )
        await player(p, i, true)
      }),
    )
    await a.locator('#create').tap()
    await expect(a.locator('#code')).toHaveText(/^[A-F0-9]{8}$/)
    await b.locator('#invite').fill((await a.locator('#code').innerText()).trim())
    await b.locator('#join').tap()
    await b.locator('#character').selectOption('3')
    await expect(a.locator('#members')).toContainText('Sam')
    await a.locator('#character').selectOption('1')
    for (const p of pages) await p.locator('#ready').tap()
    await a.locator('#launch').tap()
    for (let turn = 0; turn < 4; turn++) {
      const id = turn % 2,
        p = pages[id],
        label = turn < 2 ? 'Korbleger' : 'Dunk'
      const button = p.getByText(label, { exact: true })
      await expect(button).toBeVisible({ timeout: 60000 })
      if (turn === 0) {
        await Promise.all(
          pages.map((p, i) => p.screenshot({ path: info.outputPath('Team' + i + '.png') })),
        )
      }
      await button.tap()
      await expect
        .poll(
          () =>
            states.every((s) => Array.from(s.values()).some((f) => f.score[0] === 2 * (turn + 1))),
          { timeout: 25000 },
        )
        .toBe(true)
      const motion = Array.from(states[0].values()).filter(
        (f) => f.score[0] === turn * 2 && f.actors[id].pose.jump > 0.22 && states[1].has(f.time),
      )
      expect(motion.length).toBeGreaterThan(1)
      for (const f of motion) expect(states[1].get(f.time)).toEqual(f)
      expect(Math.max(...motion.map((f) => f.actors[id].pose.jump)) > 0.9).toBe(turn >= 2)
    }
  } finally {
    await Promise.all(pages.map((p) => p.close()))
    if (process.env.CAPTURE) await a.video()?.saveAs(info.outputPath('finishes.webm'))
  }
})
