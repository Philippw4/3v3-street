import { test, expect } from '@playwright/test'
test('Ohne WebGL erscheint eine verständliche Meldung', async ({ page }) => {
  const uncaught: string[] = []
  page.on('pageerror', (err) => uncaught.push(err.message))
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value: function (this: HTMLCanvasElement, type: string, ...args: unknown[]) {
        if (type.includes('webgl')) return null
        return Reflect.apply(original, this, [type, ...args])
      },
    })
  })
  await page.goto('./')
  await expect(page.getByRole('alert')).toContainText('WebGL')
  await expect(page.locator('#start')).toBeDisabled()
  expect(uncaught).toEqual([])
})
