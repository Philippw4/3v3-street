// Independent acceptance check against the requested point budget.
import assert from 'node:assert/strict'
import { roster } from '../src/game/characters/roster.ts'
const totals = roster.map((p) => ({
  name: p.name,
  points: p.stats.reduce((s, n) => s + n, 0),
  ovr: p.ovr,
}))
assert.deepEqual(
  totals,
  roster.map((p) => ({ name: p.name, points: 850, ovr: 85 })),
)
