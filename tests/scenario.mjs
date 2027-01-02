import { rolldown } from 'rolldown'
const b = await rolldown({
  input: 'tests/scenario.ts',
  platform: 'node',
  external: ['ws', '@babylonjs/havok'],
})
await b.write({ dir: 'server-dist', entryFileNames: 'fixture.mjs', format: 'esm' })
await b.close()
await import('../server-dist/fixture.mjs')
