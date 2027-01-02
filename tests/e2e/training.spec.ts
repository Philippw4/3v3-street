import { test, expect, type Page } from '@playwright/test'
const issues = new WeakMap<Page, string[]>()
test.beforeEach(async ({ page }) => {
  const errors: string[] = []
  issues.set(page, errors)
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('requestfailed', (r) => errors.push(r.url() + ' ' + r.failure()?.errorText))
  page.on('response', (res) => {
    const url = new URL(res.url())
    if (res.status() >= 400 || !url.pathname.startsWith('/3v3-street/'))
      errors.push(String(res.status()) + ' ' + res.url())
  })
  await page.clock.install()
  await page.goto('./')
  await expect(page.locator('#start')).toBeEnabled()
})
test.afterEach(async ({ page }) => {
  await expect(page.getByRole('alert')).toBeHidden()
  expect(issues.get(page)).toEqual([])
})
async function pauseTime(page: Page) {
  const time = await page.evaluate(() => Date.now())
  await page.clock.pauseAt(time + 5000)
  await page.clock.fastForward(50)
}
async function advance(page: Page, ms: number) {
  while (ms > 0) {
    const dt = Math.min(200, ms)
    await page.clock.fastForward(dt)
    ms -= dt
  }
}
test('Unterpfad, Reload, Profile, FPS und Hochformat', async ({ page }) => {
  const binary = page.waitForResponse((r) => r.url().endsWith('.wasm'))
  await page.reload()
  await expect(page.locator('#start')).toBeEnabled()
  await expect(page.locator('#view')).toBeVisible()
  const response = await binary
  expect(response.ok()).toBe(true)
  expect(response.headers()['content-type']).toContain('application/wasm')
  for (const [i, name] of ['Philipp', 'Wolfgang', 'Paul', 'Sam', 'Tim'].entries()) {
    await page.locator('#list button').nth(i).click()
    await expect(page.locator('#name')).toHaveText(name)
    await expect(page.locator('#stats > div')).toHaveCount(10)
    await expect(page.locator('#ovr')).toContainText(String([85, 86, 86, 85, 85][i]))
  }
  await page.locator('#fps').click()
  await expect(page.locator('#frames')).toContainText('FPS')
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.locator('#turn')).toBeVisible()
  await page.setViewportSize({ width: 844, height: 390 })
  await page.locator('#start').click()
  await expect(page.locator('#active')).toHaveText('Tim')
  await page.locator('#back').click()
  await expect(page.locator('#menu')).toBeVisible()
})
test('Tastatur, Fokusverlust, perfekter Dreier und Reset', async ({ page }) => {
  await page.locator('#start').click()
  const hud = page.locator('#hud')
  await expect(hud).toBeVisible()
  await pauseTime(page)
  await page.keyboard.down('Shift')
  await page.keyboard.down('ArrowLeft')
  await page.keyboard.down('s')
  await advance(page, 400)
  await expect(hud).toHaveAttribute('data-motion', 'Sprint')
  expect(Number(await hud.getAttribute('data-x'))).toBeLessThan(-3.35)
  expect(Number(await hud.getAttribute('data-z'))).toBeGreaterThan(0)
  expect(Number(await page.locator('#energy').getAttribute('aria-valuenow'))).toBeLessThan(100)
  await page.keyboard.down('Space')
  await advance(page, 150)
  await expect(page.locator('#meter')).toBeVisible()
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  for (const key of ['s', 'ArrowLeft', 'Shift', 'Space']) await page.keyboard.up(key)
  await advance(page, 100)
  await expect(hud).toHaveAttribute('data-ball', 'held')
  await page.keyboard.down('Space')
  await advance(page, 700)
  await page.keyboard.up('Space')
  await advance(page, 100)
  await expect(hud).toHaveAttribute('data-ball', 'flight')
  await expect(page.locator('#feedback')).toContainText('Perfekt')
  await advance(page, 3300)
  await expect(page.locator('#score')).toHaveText('3')
  await expect(hud).toHaveAttribute('data-ball', 'held')
  await page.clock.resume()
  await page.locator('#reset').click()
  await expect(page.locator('#score')).toHaveText('0')
  await expect(hud).toHaveAttribute('data-x', '-3.350')
})
test.describe('Touch', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 844, height: 390 } })
  test('Touch-Auswahl, Wurf und Zurücksetzen', async ({ page }) => {
    await page.locator('#list button').nth(2).tap()
    await page.locator('#start').tap()
    await expect(page.locator('#active')).toHaveText('Paul')
    await page.locator('#shoot').tap()
    await expect(page.locator('#feedback')).toContainText('Zu früh')
    await page.locator('#reset').tap()
    await expect(page.locator('#feedback')).toBeEmpty()
  })
  test(
    'Drei Kontakte für Bewegung, Sprint und Wurf, dann Touch-Abbruch',
    { tag: '@cdp' },
    async ({ page }) => {
      await page.locator('#start').tap()
      const hud = page.locator('#hud')
      const session = await page.context().newCDPSession(page)
      const send = (
        type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel',
        ...touchPoints: { x: number; y: number; id: number }[]
      ) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
      const stick = { x: 100, y: 262, id: 1 },
        move = { ...stick, x: 167 },
        sprint = { x: 658, y: 265, id: 2 },
        shoot = { x: 763, y: 316, id: 3 }
      await send('touchStart', stick)
      await send('touchMove', move)
      await send('touchStart', move, sprint)
      await send('touchStart', move, sprint, shoot)
      await expect(hud).toHaveAttribute('data-motion', 'Sprint')
      await expect(hud).toHaveAttribute('data-ball', 'charging')
      expect(Number(await hud.getAttribute('data-z'))).toBeLessThan(0)
      await send('touchCancel')
      await expect(hud).toHaveAttribute('data-motion', 'Idle')
      await expect(hud).toHaveAttribute('data-ball', 'held')
      await send('touchStart', stick)
      await send('touchMove', move)
      await send('touchStart', move, shoot)
      await expect(hud).toHaveAttribute('data-ball', 'charging')
      await send('touchEnd')
      await expect(hud).toHaveAttribute('data-ball', 'flight')
    },
  )
})
test('Kameraprofil, lokaler Reload, Messbericht und Zurücksetzen', async ({ page }) => {
  await page.locator('#start').click()
  const panel = page.locator('#lab')
  await expect(panel).toBeHidden()
  await page.locator('#points').dblclick()
  await expect(panel).toBeVisible()
  await expect(panel.locator('input[type=range]')).toHaveCount(12)
  await page.locator('#presets').selectOption('Close')
  await expect(panel.locator('[name=height]')).toHaveValue('1.86')
  await page.locator('#tabs').selectOption('perf')
  await expect(page.locator('#fade')).toHaveValue('40 %')
  await page.locator('#fade').selectOption('60 %')
  await page.locator('#tabs').selectOption('camera')
  await page.locator('#copy').click()
  await expect(page.locator('#export')).toHaveValue(/"height": 1.86/)
  await page.reload()
  await page.locator('#start').click()
  await page.keyboard.press('F8')
  await expect(panel.locator('[name=height]')).toHaveValue('1.86')
  await page.locator('#tabs').selectOption('perf')
  await expect(page.locator('#fade')).toHaveValue('60 %')
  await page.locator('#quality').selectOption('Low')
  await page.locator('#showMetrics').check()
  await expect(page.locator('#metrics')).toContainText('Draw Calls')
  await page.locator('#copy').click()
  await expect(page.locator('#export')).toHaveValue(
    /Low[\s\S]*Physik 8.33 ms[\s\S]*nicht verfügbar/,
  )
  await page.locator('#defaults').click()
  await expect(page.locator('#fade')).toHaveValue('40 %')
  await expect(page.locator('#quality')).toHaveValue('Medium')
  await page.locator('#tabs').selectOption('camera')
  await expect(panel.locator('[name=height]')).toHaveValue('3.15')
  await page.locator('#closeLab').click()
  await expect(panel).toBeHidden()
})

test('Dribbling-Hilfe, Combo über Tastatur, Stepback und Dreier', async ({ page }) => {
  await page.locator('#start').click()
  const hud = page.locator('#hud')
  await expect(page.locator('#help')).toBeHidden()
  await page.keyboard.press('h')
  await expect(page.locator('#help')).toContainText('Between the Legs')
  await pauseTime(page)
  await page.keyboard.press('c')
  await advance(page, 340)
  await expect(hud).toHaveAttribute('data-move', 'behind')
  await page.keyboard.press('x')
  await advance(page, 360)
  await expect(hud).toHaveAttribute('data-move', 'stepback')
  await expect(page.locator('#lastTrick')).toContainText('Stepback  ×2')
  await advance(page, 230)
  await page.keyboard.down('Space')
  await advance(page, 700)
  await page.keyboard.up('Space')
  await advance(page, 80)
  await expect(page.locator('#feedback')).toContainText('Perfekt')
  await advance(page, 3300)
  await expect(page.locator('#score')).toHaveText('3')
  await expect(hud).toHaveAttribute('data-ball', 'held')
})
test.describe('Dribble auf Touch', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 844, height: 390 } })
  test('Tippen, Rücksetzen und alle Kamera-Presets', async ({ page }) => {
    await page.locator('#start').tap()
    await page.locator('#guide').tap()
    await page.locator('#dribble').tap()
    await expect(page.locator('#lastTrick')).toHaveText(/Hesitation|Size-up|Between the Legs/)
    await page.locator('#reset').tap()
    await expect(page.locator('#help')).toBeHidden()
    await page.keyboard.press('F8')
    const preset = page.locator('#presets')
    await expect(preset).toHaveValue('Balanced')
    for (const [name, value] of [
      ['Wide', '4.75'],
      ['Balanced', '3.15'],
      ['Close', '1.86'],
    ]) {
      await preset.selectOption(name)
      await expect(page.locator('[name=height]')).toHaveValue(value)
    }
  })
  test(
    'Parallele Eingaben, Wischen, Abbruch und Wiederaufnahme',
    { tag: '@cdp' },
    async ({ page }) => {
      await page.locator('#start').tap()
      const hud = page.locator('#hud')
      await page.locator('#guide').tap()
      const session = await page.context().newCDPSession(page)
      let timestamp = Date.now() / 1000
      const send = (
        type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel',
        ...touchPoints: { x: number; y: number; id: number }[]
      ) =>
        session.send('Input.dispatchTouchEvent', {
          type,
          touchPoints,
          timestamp: (timestamp += 0.04),
        })
      const stick = { x: 100, y: 265, id: 1 },
        move = { ...stick, x: 167 },
        sprint = { x: 658, y: 265, id: 2 },
        button = { x: 765, y: 211, id: 3 },
        end = { ...button, x: 700 }
      await send('touchStart', button)
      await send('touchMove', end)
      await send('touchCancel')
      await expect(page.locator('#lastTrick')).toContainText('tippen')
      await pauseTime(page)
      await send('touchStart', stick)
      await send('touchMove', move)
      await send('touchStart', move, sprint)
      await advance(page, 100)
      await expect(hud).toHaveAttribute('data-motion', 'Sprint')
      await send('touchStart', move, sprint, button)
      await send('touchMove', move, sprint, end)
      await send('touchEnd', end)
      await advance(page, 150)
      await expect(hud).toHaveAttribute('data-move', 'cross')
      await expect(page.locator('#lastTrick')).toContainText('Crossover')
      await advance(page, 600)
      await expect(hud).toHaveAttribute('data-motion', 'Sprint')
      await send('touchCancel')
      await advance(page, 300)
      await expect(hud).toHaveAttribute('data-motion', 'Idle')
    },
  )
})
test('Wurftempo, lokale Migration, JSON und erster Wurf nach Reload', async ({ page }) => {
  await page.evaluate(() => {
    localStorage.removeItem('3v3-street:training:4')
    localStorage.setItem(
      '3v3-street:training:1',
      JSON.stringify({
        camera: { height: 3.18 },
        quality: 'Low',
        practice: { release: 1.1, regen: 17 },
      }),
    )
  })
  await page.reload()
  await page.locator('#start').click()
  await page.keyboard.press('F8')
  await expect(page.locator('#presets')).toHaveValue('Balanced')
  await page.locator('#tabs').selectOption('play')
  const speed = page.locator('[name=shotSpeed]')
  await expect(speed).toHaveValue('1')
  await speed.fill('1.25')
  await page.locator('#copy').click()
  expect(JSON.parse(await page.locator('#export').inputValue())).toMatchObject({
    practice: { shotSpeed: 1.25, regen: 17 },
    quality: 'Low',
  })
  await page.reload()
  await page.locator('#start').click()
  await page.keyboard.press('F8')
  await page.locator('#tabs').selectOption('play')
  await expect(speed).toHaveValue('1.25')
  await page.locator('#closeLab').click()
  await pauseTime(page)
  await page.keyboard.down('Space')
  await advance(page, 560)
  await page.keyboard.up('Space')
  await advance(page, 80)
  await expect(page.locator('#feedback')).toContainText('Perfekt')
  await advance(page, 3300)
  await page.clock.resume()
  await page.keyboard.press('F8')
  await page.locator('#defaults').click()
  await expect(speed).toHaveValue('1')
})
test('Standalone-Manifest, App-Symbole, Vollbildhilfe und Aktualisierung', async ({ page }) => {
  const manifest = await page.evaluate(async () => {
    const m = await (
      await fetch(document.querySelector<HTMLLinkElement>('link[rel=manifest]')!.href)
    ).json()
    for (const { src } of m.icons) {
      const image = new Image()
      image.src = src
      await image.decode()
    }
    return m
  })
  expect(manifest.start_url).toBe('/3v3-street/')
  expect(manifest.scope).toBe('/3v3-street/')
  expect(manifest.display).toBe('standalone')
  expect(manifest.orientation).toBe('landscape')
  await page.evaluate(() => Object.defineProperty(document, 'fullscreenEnabled', { value: false }))
  await page.locator('#full').click()
  await expect(page.locator('#install')).toContainText('Home-Bildschirm')
  await page.locator('#install button').click()
  if (await page.evaluate(() => !!navigator.serviceWorker)) {
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready
    })
    await page.reload()
    await expect(page.locator('#start')).toBeEnabled()
    expect(await page.evaluate(() => caches.keys())).toEqual([])
  }
})
