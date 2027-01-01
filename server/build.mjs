import { rolldown } from 'rolldown'
const b = await rolldown({
  input: 'server/index.ts',
  platform: 'node',
  external: ['ws', '@babylonjs/havok'],
})
await b.write({ dir: 'server-dist', entryFileNames: '[name].mjs', format: 'esm' })
await b.close()
