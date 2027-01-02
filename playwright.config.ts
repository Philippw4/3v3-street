import { defineConfig } from '@playwright/test'
const baseURL = 'http://127.0.0.1:4175/3v3-street/'
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 180_000,
  expect: { timeout: 20000 },
  workers: 1,
  webServer: [
    {
      command: 'node server-dist/index.mjs',
      env: {
        PORT: '8787',
        HOST: '127.0.0.1',
        ALLOWED_ORIGINS: 'http://127.0.0.1:4175',
        NODE_ENV: 'test',
      },
      url: 'http://127.0.0.1:8787/health',
      reuseExistingServer: false,
    },
    {
      command: 'node tests/scenario.mjs',
      env: {
        PORT: '8788',
        HOST: '127.0.0.1',
        ALLOWED_ORIGINS: 'http://127.0.0.1:4175',
        NODE_ENV: 'test',
      },
      url: 'http://127.0.0.1:8788/health',
      reuseExistingServer: false,
    },
    {
      command: 'node tests/e2e/serve.mjs',
      url: baseURL,
      reuseExistingServer: false,
    },
  ],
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
