import { test, expect } from '@playwright/test'

test.use({ hasTouch: true, isMobile: true, viewport: { width: 844, height: 390 } })
test('Training nach Serverausfall und Layout im Querformat', async ({
  page,
  browserName,
}, info) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.routeWebSocket('ws://127.0.0.1:8787/', (socket) => socket.close())
  await page.goto('./')
  await expect(page.locator('#start')).toBeEnabled({ timeout: 90000 })
  const insets = { left: 47, right: 47, top: 0, bottom: 21 }
  async function checkSafeArea(selector: string) {
    if (browserName !== 'chromium') return
    const outside = await page.locator(selector).evaluateAll(
      (buttons, i) =>
        buttons
          .filter((b) => {
            const r = b.getBoundingClientRect()
            return (
              r.left < i.left - 0.5 ||
              r.top < i.top - 0.5 ||
              r.right > innerWidth - i.right + 0.5 ||
              r.bottom > innerHeight - i.bottom + 0.5
            )
          })
          .map((b) => b.id || b.textContent),
      insets,
    )
    expect(outside).toEqual([])
  }
  if (browserName === 'chromium') {
    const session = await page.context().newCDPSession(page)
    const result = await session.send('Page.getInstallabilityErrors')
    console.log('PWA', result)
    expect(result.installabilityErrors).toEqual([])
    await session.send('Emulation.setSafeAreaInsetsOverride', { insets })
    await checkSafeArea('#menu button:visible')
    await page.screenshot({ path: info.outputPath('SafeArea.png') })
  }
  await page.locator('#online').tap()
  await page.locator('#guest').fill('Testgast')
  await page.locator('#create').tap()
  await expect(page.locator('#status')).toContainText('Server nicht erreichbar')
  await page.locator('#closeMatch').tap()
  await page.locator('#layout').tap()
  const buttons = page.locator('#pad button')
  await expect(buttons).toHaveCount(8)
  const scale = page.locator('#scale')
  await scale.fill('1.6')
  await expect(scale).toHaveValue('1.6')
  for (const size of [
    { width: 844, height: 390 },
    { width: 667, height: 375 },
  ]) {
    await page.setViewportSize(size)
    await checkSafeArea('#pad button:visible, #change button:visible')
    for (const button of await buttons.all()) await expect(button).toBeInViewport({ ratio: 0.99 })
  }
  await page.locator('#restore').tap()
  await expect(scale).not.toHaveValue('1.6')
  await page.setViewportSize({ width: 844, height: 390 })
  await page.locator('#done').tap()
  await page.locator('#start').tap()
  await expect(page.locator('#hud')).toBeVisible()
  await checkSafeArea('#hud button:visible')
  await page.locator('#dribble').tap()
  await expect(page.locator('#view')).toBeVisible()
  await page.screenshot({ path: info.outputPath('Training.png') })
  expect(errors).toEqual([])
})

test('Öffentlicher Build ohne Spielserver erklärt den lokalen Spielumfang', async ({
  page,
  baseURL,
}) => {
  const origin = 'https://streetball.invalid'
  await page.route(origin + '/**', async (route) => {
    const file = new URL(route.request().url())
    const response = await page.request.get(new URL(file.pathname, baseURL).href)
    await route.fulfill({ response })
  })
  await page.goto(origin + '/3v3-street/')
  await expect(page.locator('#start')).toBeEnabled({ timeout: 90000 })
  await expect(page.locator('#online')).toHaveText('Online-Info')
  await page.locator('#online').tap()
  await expect(page.locator('#guest')).toBeHidden()
  await expect(page.locator('#status')).toContainText('Online-Server ist noch nicht verfügbar')
  await page.locator('#closeMatch').tap()
  await page.locator('#solo').tap()
  await page.locator('#go').tap()
  await expect(page.locator('#teams')).toContainText('Wir 0 – 0 Gegner')
})
