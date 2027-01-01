import { test, expect } from '@playwright/test'

test.use({ hasTouch: true, isMobile: true, viewport: { width: 844, height: 390 } })
test('Menü und fünf Profile bleiben getrennt, auch bei reduzierter Browserhöhe', async ({
  page,
}, info) => {
  await page.goto('./')
  await expect(page.locator('#start')).toBeEnabled({ timeout: 90000 })
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: info.outputPath('Hauptmenü.png') })
  for (const [width, height] of [
    [568, 260],
    [667, 280],
    [740, 320],
    [844, 320],
    [932, 390],
    [1024, 768],
  ]) {
    await page.setViewportSize({ width, height })
    for (const i of [1, 2, 3, 4, 0]) {
      await page
        .locator('#list button')
        .nth(i)
        .evaluate((b) => (b as HTMLElement).click())
      const issues = await page.evaluate(() => {
        const errors: string[] = []
        const nodes = [
          ...document.querySelectorAll<HTMLElement>(
            '#menu button, #menu h1, header small,#roster h2,#name,#role,#ovr,#stats>div,#alias',
          ),
        ].filter((n) => n.offsetWidth)
        for (const [i, n] of nodes.entries()) {
          const r = n.getBoundingClientRect()
          const name = n.id || n.textContent
          if (r.left < 0 || r.top < 0 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5)
            errors.push(name + ' außerhalb')
          if (n.scrollWidth > n.clientWidth + 2 || n.scrollHeight > n.clientHeight + 2)
            errors.push(name + ' Überlauf')
          for (const other of nodes.slice(0, i)) {
            const s = other.getBoundingClientRect()
            if (
              Math.min(r.right, s.right) > Math.max(r.left, s.left) + 1 &&
              Math.min(r.bottom, s.bottom) > Math.max(r.top, s.top) + 1
            )
              errors.push(name + ' / ' + (other.id || other.textContent))
          }
        }
        return errors
      })
      expect(issues, width + ' × ' + height).toEqual([])
    }
  }
  await page.setViewportSize({ width: 844, height: 320 })
  await page.locator('#list button').nth(1).tap()
  await expect(page.locator('#name')).toHaveText('Wolfgang')
  await page.waitForTimeout(500)
  await page.screenshot({ path: info.outputPath('Auswahl.png') })
})
for (const mode of ['Angriff', 'Verteidigung', 'Kurzpass']) {
  test(mode + ' im lokalen 3v3 mit sechs Markierungen', async ({ page, browserName }, info) => {
    await page.clock.install()
    await page.goto('./')
    await expect(page.locator('#start')).toBeEnabled({ timeout: 90000 })
    await page.locator('#solo').tap()
    await expect(page.locator('#level')).toHaveValue('1')
    const defense = mode === 'Verteidigung'
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 2000))
    await page.evaluate((defense) => {
      Math.random = () => (defense ? 0.501 : 0.499)
      document.getElementById('go')!.click()
    }, defense)
    const advance = async (ms: number) => page.clock.fastForward(ms)
    await advance(1100)
    if (!defense) {
      await page.keyboard.down('Space')
      await advance(700)
      await page.keyboard.up('Space')
    }
    const area = page.locator('#arena')
    for (let i = 0; i < 16 && (await area.getAttribute('data-phase')) !== 'Live'; i++)
      await advance(400)
    await expect(area).toHaveAttribute('data-phase', 'Live')
    const buttons = page.locator('#pad button:visible')
    await expect(page.locator('#tags span')).toHaveCount(6)
    expect(await buttons.count()).toBeLessThanOrEqual(5)
    await expect(buttons.filter({ hasText: /Pass [12]/ })).toHaveCount(0)
    for (let i = 0; i < 5; i++) await advance(55)
    if (defense) {
      const guard = page.getByRole('button', { name: 'Defense', exact: true })
      await expect(guard).toBeVisible()
      await expect(page.locator('#tags .marked')).toHaveCount(1)
      const box = (await guard.boundingBox())!
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await page.mouse.down()
      await advance(140)
      await page.screenshot({ path: info.outputPath(mode + '.png') })
      await page.mouse.up()
      return
    }
    const pass = page.getByRole('button', { name: 'Pass', exact: true })
    await expect(pass).toBeVisible()
    const box = (await pass.boundingBox())!
    await page.screenshot({ path: info.outputPath(mode + '.png') })
    const touch = browserName === 'chromium' ? await page.context().newCDPSession(page) : null
    const point = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 1 }
    if (touch)
      await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
    else {
      await page.mouse.move(point.x, point.y)
      await page.mouse.down()
    }
    if (mode === 'Angriff') {
      await advance(230)
      const pick = page.locator('#pad button').nth(7)
      await expect(pick).toBeVisible()
      const target = (await pick.boundingBox())!
      const end = { x: target.x + target.width / 2, y: target.y + target.height / 2, id: 1 }
      if (touch)
        await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [end] })
      else await page.mouse.move(end.x, end.y)
      await page.screenshot({ path: info.outputPath('Passwahl.png') })
    }
    if (touch) await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    else await page.mouse.up()
    await advance(25)
    await expect(area).toHaveAttribute('data-target', mode === 'Angriff' ? '2' : /^[12]$/)
    await expect(page.locator('#pad button').nth(7)).toBeHidden()
    await page.keyboard.press('F8')
    await advance(350)
    await page.locator('#copy').evaluate((b) => (b as HTMLElement).click())
    await expect(page.locator('#export')).toHaveValue(/6 aktiv[\s\S]*RTT n\/v[\s\S]*Snapshots/)
  })
}
