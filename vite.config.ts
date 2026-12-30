import { defineConfig } from 'vitest/config'
export default defineConfig({
  base: '/3v3-street/',
  test: { include: ['tests/{unit,integration}/**/*.test.ts'] },
  build: { target: 'es2022', license: { fileName: 'assets/licenses.md' } },
})
