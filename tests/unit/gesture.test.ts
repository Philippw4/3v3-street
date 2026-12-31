import { test, expect } from 'vitest'
import { Stroke } from '../../src/game/input/gesture'
test.each([
  [0, 2, 'hesitation', 1],
  [-45, 3, 'cross', -1],
  [46, -15, 'cross', 1],
  [0, -39, 'legs', 1],
  [7, 53, 'stepback', 1],
  [-30, 44, 'behind', -1],
  [30, -34, 'behind', 1],
  [-33, -44, 'behind', -1],
  [30, 44, 'behind', 1],
] as const)('Geste %i / %i', (x, y, kind, dir) => {
  for (const size of [320, 390, 800]) {
    const s = new Stroke()
    s.begin(150, 90, 1000, size)
    expect(s.end(150 + x, 90 + y, 1160)).toEqual({ kind, dir })
    expect(s.end(150 + x, 90 + y, 1170)).toBeUndefined()
  }
})
test.each([-1, 1])('ein Kreis mit Drehsinn %i', (dir) => {
  const s = new Stroke()
  s.begin(0, 0, 0, 390)
  for (let i = 1; i <= 30; i++) {
    const a = (i / 30) * 2 * Math.PI * dir
    s.add(35 * (Math.cos(a) - 1), 29 * Math.sin(a))
  }
  expect(s.end(0, 0, 600)).toEqual({ kind: 'spin', dir })
})
test('Abbruch, lange Berührung, Zurückwischen und halbe Gesten', () => {
  const s = new Stroke()
  for (const [x, ms] of [
    [0, 400],
    [15, 100],
    [100, 590],
  ]) {
    s.begin(0, 0, 0, 390)
    expect(s.end(x, 0, ms)).toBeUndefined()
  }
  s.begin(0, 0, 0, 390)
  s.add(90, 40)
  expect(s.end(0, 0, 200)).toBeUndefined()
  s.begin(0, 0, 0, 390)
  s.cancel()
  expect(s.end(90, 40, 120)).toBeUndefined()
})
test('Kurze Wischfolgen trennen links, rechts und diagonal', () => {
  const s = new Stroke()
  for (let n = 0; n < 10; n++) {
    const t = 100 * n
    s.begin(150, 90, t, 390)
    const dx = n % 2 ? -23 : 23,
      dy = n % 3 ? 4 : 20
    expect(s.end(150 + dx, 90 + dy, t + 65)).toEqual({
      kind: n % 3 ? 'cross' : 'behind',
      dir: n % 2 ? -1 : 1,
    })
    expect(s.end(150 + dx, 90 + dy, t + 66)).toBeUndefined()
  }
})
