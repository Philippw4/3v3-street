import { expect, test } from 'vitest'
import { readFileSync } from 'node:fs'
import { Training } from '../../src/game/simulation/training'
import { chooseMove } from '../../src/game/simulation/context'
import { roster } from '../../src/game/characters/roster'
import { moves } from '../../src/config/dribbling'
test('Kontext schließt ungeeignete Moves aus, der Pool ist vollständig', () => {
  const seen = new Set()
  for (const p of roster) {
    const g = new Training(p, { launch() {}, step: () => ({ x: 0, y: 0, z: 0 }), clear() {} })
    for (const [x, z, v] of [
      [0, 0, 0],
      [1, 0, 0],
      [-1, 0, 0],
      [1, 1, 1],
      [0, 1, 0],
      [1, 0, -3],
      [1, 0, 4],
    ]) {
      g.state.vx = v
      for (let i = 0; i < 100; i++) {
        const a = chooseMove(g, { x, z, sprint: v > 3 }, Math.PI / 2, () => i / 100)!
        seen.add(a.kind)
        if (x >= 0) expect(['stepback', 'retreat']).not.toContain(a.kind)
      }
    }
    g.state.stamina = 0
    expect(chooseMove(g, { x: 1, z: 0, sprint: true }, Math.PI / 2, () => 0.5)).toBeUndefined()
  }
  expect(seen).toEqual(new Set(Object.keys(moves)))
})
test('PWA-Start und Icons verwenden den Projektpfad', () => {
  const m = JSON.parse(readFileSync('public/street.webmanifest', 'utf8'))
  expect(m).toMatchObject({
    scope: '/3v3-street/',
    start_url: '/3v3-street/',
    display: 'standalone',
  })
  for (const { src, sizes } of [...m.icons, { src: 'touch.png', sizes: '180x180' }]) {
    const file = readFileSync('public/' + src)
    expect(file.readUInt32BE(16) + 'x' + file.readUInt32BE(20)).toBe(sizes)
  }
})
