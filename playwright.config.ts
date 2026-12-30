import { defineConfig } from '@playwright/test'
const baseURL = 'http://127.0.0.1:4174/3v3-street/'
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 120_000,
  expect: { timeout: 20000 },
  workers: 1,
  webServer: {
    command: 'node tests/e2e/serve.mjs',
    url: baseURL,
    reuseExistingServer: false,
  },
  use: { baseURL, viewport: { width: 800, height: 450 }, screenshot: 'only-on-failure' },
  projects: [
    {
      name: 'chromium',
      use: { browserName: 'chromium', launchOptions: { args: ['--enable-unsafe-swiftshader'] } },
    },
    {
      name: 'webkit',
      grepInvert: /@cdp/,
      use: {
        browserName: 'webkit',
        launchOptions: { executablePath: process.env.WEBKIT_EXECUTABLE_PATH },
      },
    },
  ],
})
