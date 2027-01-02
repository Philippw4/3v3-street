import { describe, expect, it, vi } from 'vitest'
import { Clock } from '../../src/core/clock'
import { roster, ovr } from '../../src/game/characters/roster'
import { court as c, dt, tuning as t } from '../../src/config/game'
import { Training, type Controls } from '../../src/game/simulation/training'
import { points, judge, through } from '../../src/game/rules/shots'
const idle = { x: 0, z: 0, sprint: false },
  right = { ...idle, x: 1 },
  run = { ...right, sprint: true }
function game(index = 0) {
  return new Training(
    roster[index],
    { launch: vi.fn(), step: () => ({ ...c.rim, y: 3.2 }), clear: vi.fn() },
    () => 0.5,
  )
}
function tick(g: Training, seconds: number, input: Controls = idle) {
  for (let i = 0; i < Math.round(seconds / dt); i++) g.tick(input)
}
describe('Kader', () => {
  it('berechnet OVR aus allen zehn Attributen', () => {
    expect(roster.map((p) => p.stats.reduce((x, y) => x + y))).toEqual([850, 855, 855, 850, 850])
    expect(roster.map((p) => p.ovr)).toEqual([85, 86, 86, 85, 85])
    expect(ovr([0, 0, 0, 0, 0, 0, 0, 0, 0, 5])).toBe(1)
  })
  it('enthält genau fünf freie Profile mit gültigen Werten', () => {
    expect(roster.map((p) => p.name)).toEqual(['Philipp', 'Wolfgang', 'Paul', 'Sam', 'Tim'])
    for (const p of roster) {
      expect(p.stats).toHaveLength(10)
      expect(p.stats.every((n) => n >= 0 && n <= 100)).toBe(true)
      expect(p.active).toHaveLength(5)
      expect(p.passive).toHaveLength(2)
    }
  })
  it('verwendet individuelle Wurfzeiten', () => {
    expect(roster.map((p) => p.release)).toEqual([0.7, 0.665, 0.56, 0.77, 0.805])
    for (const p of roster) expect(judge(p, idle, p.release, () => 1).timing).toBe('Perfekt')
  })
})
describe('Bewegung', () => {
  it('Wolfgang läuft schneller als Tim', () => {
    const fast = game(1),
      slow = game(4)
    tick(fast, 1, right)
    tick(slow, 1, right)
    expect(fast.state.x).toBeGreaterThan(slow.state.x)
  })
  it('normalisiert diagonale Eingabe und erhält analoge Stärke', () => {
    const a = game(),
      b = game(),
      d = game()
    tick(a, 1, right)
    tick(b, 1, { ...right, z: 1 })
    tick(d, 1, { ...right, x: 0.5 })
    expect(Math.hypot(b.state.x - t.spawn, b.state.z)).toBeCloseTo(a.state.x - t.spawn)
    expect(d.state.x - t.spawn).toBeCloseTo((a.state.x - t.spawn) / 2)
  })
  it('ist identisch bei 30, 60 und 144 Hz', () => {
    const at = (fps: number) => {
      const g = game(),
        clock = new Clock()
      for (let i = 0; i < fps; i++) clock.advance(1 / fps, () => g.tick(run))
      return g.state
    }
    expect(at(30)).toEqual(at(144))
    expect(at(60)).toEqual(at(144))
  })
  it('begrenzt alle Ränder', () => {
    const g = game()
    for (const sign of [-1, 1]) {
      tick(g, 8, { ...run, x: sign, z: sign })
      expect(g.state.x).toBe(sign * (c.length / 2 - t.margin))
      expect(g.state.z).toBe(sign * (c.width / 2 - t.margin))
    }
  })
  it('verbraucht Ausdauer ohne progressive Verlangsamung', () => {
    const g = game()
    tick(g, 1, run)
    const v = g.state.vx
    expect(g.state.stamina).toBeCloseTo(t.stamina - g.player.drain)
    // Keep this speed comparison on open ground. At the boundary the
    // normal component now correctly vanishes, tested separately.
    for (let i = 0; i < 4; i++) {
      g.state.x = t.spawn
      tick(g, 1, run)
    }
    expect(g.state.vx).toBeCloseTo(v)
  })
  it('regeneriert beim Gehen und im Stand bis zum Maximum', () => {
    const g = game()
    tick(g, 1, run)
    g.state.x = t.spawn
    tick(g, 1, run)
    const low = g.state.stamina
    tick(g, 1, right)
    expect(g.state.stamina).toBeCloseTo(low + t.regen)
    tick(g, 3)
    expect(g.state.stamina).toBe(t.stamina)
  })
  it('erlaubt bei leerer Ausdauer nur normale Bewegung bis zur Erholung', () => {
    const g = game()
    g.state.stamina = 0
    tick(g, 0.5, run)
    expect(g.state.motion).toBe('Laufen')
    expect(g.state.x).toBeGreaterThan(t.spawn)
    tick(g, 0.5, run)
    expect(g.state.motion).toBe('Sprint')
  })
})
describe('Würfe', () => {
  it('unterscheidet beide Grenzen des Green-Fensters und zu früh/spät', () => {
    const shot = (time: number) => judge(roster[0], idle, time * roster[0].release, () => 1)
    expect(shot(1 - t.green - 0.001).timing).toBe('Zu früh')
    expect(shot(1 + t.green + 0.001).timing).toBe('Zu spät')
    expect(shot(1 + t.green).onTarget).toBe(true)
    expect(shot(1 - t.green).onTarget).toBe(true)
  })
  it('wertet Distanzattribut und injizierten Zufall nur außerhalb von Grün aus', () => {
    const rng = vi.fn(() => 0.5),
      p = roster[3]
    expect(judge(p, c.rim, p.release * 0.8, rng).onTarget).toBe(true)
    expect(judge(p, { x: -5, z: 0 }, p.release * 0.8, rng).onTarget).toBe(false)
    judge(p, idle, p.release, rng)
    expect(rng).toHaveBeenCalledTimes(2)
  })
  it('wertet Bogen, Ecken und Linie aus', () => {
    expect(points({ x: c.rim.x - c.arc, z: 0 })).toBe(2)
    expect(points({ x: c.rim.x - c.arc - 0.01, z: 0 })).toBe(3)
    expect(points({ x: 4, z: -6.61 })).toBe(3)
    expect(points({ x: 4, z: 6.6 })).toBe(2)
  })
  it('erkennt nur Abwärtsdurchquerungen innerhalb des Rings', () => {
    const high = { ...c.rim, y: 3.5 },
      low = { ...c.rim, y: 3 }
    expect(through(high, low)).toBe(true)
    expect(through(low, high)).toBe(false)
    expect(through(high, { ...low, z: 0.2 })).toBe(false)
  })
  it('sperrt einen zweiten Wurf und speichert die Abwurfposition', () => {
    const g = game()
    g.press()
    tick(g, g.releaseTime)
    g.release()
    const ball = g.ball
    g.press()
    g.release()
    tick(g, 0.5, run)
    expect(g.ball).toBe(ball)
    expect(ball).toMatchObject({ state: 'flight', value: 3 })
    expect(points(g.state)).toBe(2)
  })
  it('bricht Eingaben ohne Abwurf ab', () => {
    const g = game()
    g.press()
    tick(g, 0.2, run)
    g.cancel()
    g.release()
    expect(g.ball.state).toBe('held')
    expect(g.state.vx).toBe(0)
  })
  it('setzt auch laufende Flüge und Punkte zurück', () => {
    const g = game()
    g.press()
    tick(g, 1, run)
    g.release()
    g.state.score = 9
    g.reset()
    expect(g.state).toEqual(game().state)
    expect(g.ball.state).toBe('held')
  })
})

import { teamColors } from '../../src/rendering/palette'
it('färbt identische Modelle nur für das gegnerische Team und respektiert die lokale Stärke', () => {
  for (const p of roster) {
    const own = teamColors(p, 0, 0),
      opponent = teamColors(p, 0, 1)
    expect(own).toBe(p)
    expect(teamColors(p, 1, 1)).toBe(p)
    expect(teamColors(p, 1, 0)).toEqual(opponent)
    expect(opponent.color).not.toBe(own.color)
    expect(teamColors(p, 0, 1, 0)).toBe(p)
    expect(teamColors(p, 0, 1, 80).color).not.toBe(opponent.color)
    expect(opponent.color).toMatch(/^#[a-f0-9]{6}$/)
  }
})
