import { test, expect } from 'vitest'
import { moves, type Trick } from '../../src/config/dribbling'
import { dt, court, tuning } from '../../src/config/game'
import { Clock } from '../../src/core/clock'
import { roster } from '../../src/game/characters/roster'
import { Training } from '../../src/game/simulation/training'
import { playerPose } from '../../src/game/simulation/pose'
const idle = { x: 0, z: 0, sprint: false },
  sprint = { x: 1, z: 0, sprint: true }
const game = (i = 0) =>
  new Training(roster[i], { launch() {}, step: () => ({ ...court.rim }), clear() {} })
const cmd = (kind: Trick, dir: 1 | -1 = 1) => ({ kind, dir, axis: 0.31 })
const tick = (g: Training, n: number, input = idle) => {
  for (let i = 0; i < n; i++) g.tick(input)
}
const all = Object.keys(moves) as Trick[]
test.each(all)('%s · Weg, Kosten und Handwechsel bei fünf Spielern', (kind) => {
  for (let i = 0; i < 5; i++) {
    const g = game(i)
    const { player: p, state: s, dribble: d } = g
    const cost = Math.round((moves[kind].cost * p.drain * 100) / 18) / 100
    expect(g.action(cmd(kind), idle)).toBe(true)
    expect(s.stamina).toBeCloseTo(100 - cost)
    let min = 2,
      maxStep = 0
    let prev = playerPose(g).ball
    for (let n = 0; n < 150 && d.active; n++) {
      g.tick(idle)
      const { ball } = playerPose(g)
      min = Math.min(min, ball.y)
      maxStep = Math.max(maxStep, Math.hypot(ball.x - prev.x, ball.y - prev.y, ball.z - prev.z))
      prev = ball
    }
    expect(d.active).toBeUndefined()
    expect(s.stamina).toBeCloseTo(100 - cost)
    expect(g.ball.state).toBe('held')
    expect(d.hand).toBe(moves[kind].swap ? -p.hand : p.hand)
    expect(min).toBeGreaterThanOrEqual(tuning.radius - 1e-8)
    expect(min).toBeLessThan(0.18)
    expect(maxStep).toBeLessThan(0.23)
    expect(Math.hypot(s.x - tuning.spawn, s.z)).toBeGreaterThan(0.55)
    if (kind === 'stepback') expect(s.x).toBeLessThan(tuning.spawn - 1.3)
    if (kind === 'spin') expect(s.yaw).toBeCloseTo(1.5 * Math.PI)
    g.tick(idle)
    expect(s.stamina).toBeGreaterThan(100 - cost)
  }
})
test('Gegenläufige Crossovers folgen der Bildschirmachse', () => {
  for (const dir of [-1, 1] as const) {
    const g = game()
    g.action(cmd('cross', dir), idle)
    tick(g, 80)
    const delta = (g.state.x - tuning.spawn) * Math.cos(0.31) - g.state.z * Math.sin(0.31)
    expect(delta * dir).toBeGreaterThan(1.2)
  }
})
test('Ballführung vor dem Körper, hinter dem Rücken und im geöffneten Schritt', () => {
  for (const kind of ['cross', 'legs', 'behind'] as const) {
    const g = game()
    g.action(cmd(kind), idle)
    tick(g, Math.round((g.dribble.active!.duration * 0.5) / dt))
    const { foot } = playerPose(g)
    expect(Math.abs(foot.x)).toBeLessThan(0.06)
    if (kind === 'legs') {
      expect(Math.abs(foot.split)).toBeGreaterThan(0.38)
      expect(Math.abs(foot.z)).toBeLessThan(0.06)
    } else if (kind === 'behind') expect(foot.z).toBeGreaterThan(0.48)
    else expect(foot.z).toBeLessThan(-0.57)
  }
})
test('Kombinationen halten Ball und Position über jede Übergabe kontinuierlich', () => {
  for (const first of all)
    for (const second of all) {
      const g = game()
      g.action(cmd(first, -1), idle)
      tick(g, Math.ceil((g.dribble.active!.duration * 0.6) / dt))
      expect(g.action(cmd(second), idle)).toBe(true)
      const prev = g.dribble.active
      let max = 0
      while (g.dribble.active === prev) {
        const a = playerPose(g).ball
        g.tick(idle)
        const b = playerPose(g).ball
        max = Math.max(max, Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z))
      }
      expect(max, first + ' to ' + second).toBeLessThan(0.2)
      expect(g.dribble.chain).toBe(2)
      expect(g.dribble.active?.kind).toBe(second)
      tick(g, 150)
      expect(g.dribble.active).toBeUndefined()
      expect(g.dribble.chain).toBe(2)
    }
})
test('Nur ein Folgekommando nach Öffnung, kein Aktionsverlust bei Sprint', () => {
  const g = game()
  expect(g.action({ ...cmd('cross'), axis: NaN }, idle)).toBe(false)
  g.action(cmd('hesitation'), idle)
  expect(g.action(cmd('spin'), idle)).toBe(false)
  tick(g, 30)
  expect(g.action(cmd('cross'), idle)).toBe(true)
  expect(g.action(cmd('stepback'), idle)).toBe(false)
  expect(g.state.stamina).toBe(97)
  tick(g, 27, sprint)
  expect(g.dribble.active?.kind).toBe('cross')
  expect(g.state.stamina).toBe(93)
  tick(g, 65, sprint)
  expect(g.state.motion).toBe('Sprint')
  expect(g.state.vx).toBeCloseTo(5.66944, 4)
  g.reset()
  expect(g.dribble.last).toBeUndefined()
})
test('Mindestenergie, leere Ausdauer und gepufferter Move ohne Deckung', () => {
  for (const kind of all)
    for (const energy of [0, moves[kind].cost - 0.01, moves[kind].cost]) {
      const g = game()
      g.state.stamina = energy
      expect(g.action(cmd(kind), idle)).toBe(energy === moves[kind].cost)
      if (g.dribble.active) {
        tick(g, Math.floor((g.dribble.active.duration * 0.6) / dt))
        expect(g.action(cmd('spin'), idle)).toBe(true)
        while (g.dribble.active) g.tick(idle)
        expect(g.dribble.chain).toBe(1)
        expect(g.state.stamina).toBe(0)
      }
      g.tick(idle)
      expect(g.state.stamina).toBeGreaterThan(0)
    }
})
test('Alle Aktionen bleiben auch mit Sprint und Richtungswechsel innerhalb der Linien', () => {
  for (const kind of all)
    for (const x of [-5.19, 5.19])
      for (const z of [-7.19, 7.19]) {
        const g = game(4)
        Object.assign(g.state, { x, z })
        g.action(cmd(kind, x > 0 ? 1 : -1), sprint)
        for (let i = 0; i < 135; i++) {
          g.tick({ x: Math.sign(x), z: Math.sign(z), sprint: true })
          expect(Math.abs(g.state.x)).toBeLessThanOrEqual(court.length / 2 - tuning.margin)
          expect(Math.abs(g.state.z)).toBeLessThanOrEqual(court.width / 2 - tuning.margin)
        }
      }
})
test('Wolfgang ist explosiver als Tim, Paul bereitet den Stepback schnell vor', () => {
  const durations = roster.map((_, i) => {
    const g = game(i)
    g.action(cmd('stepback'), idle)
    return g.dribble.active!.duration
  })
  expect(durations[1]).toBeLessThan(durations[0])
  expect(durations[2]).toBeLessThan(durations[0])
  expect(durations[3]).toBeLessThan(durations[4])
})
test('Fokusverlust entfernt den Puffer, der begonnene Move bleibt kontrolliert', () => {
  const g = game()
  g.action(cmd('cross'), idle)
  tick(g, 32)
  g.action(cmd('spin'), idle)
  g.cancel()
  expect(g.dribble.queued).toBeUndefined()
  tick(g, 40)
  expect(g.dribble.chain).toBe(1)
  expect(g.dribble.hand).toBe(-1)
  g.press()
  expect(g.action(cmd('legs'), idle)).toBe(false)
  g.release()
  expect(g.action(cmd('spin'), idle)).toBe(false)
})
test('Simulation ist bei 30, 60 und 144 Hz identisch', () => {
  function run(fps: number) {
    const g = game(),
      clock = new Clock()
    g.action(cmd('spin'), sprint)
    for (let i = 0; i < fps; i++) clock.advance(1 / fps, () => g.tick(sprint))
    return g.state
  }
  expect(run(30)).toEqual(run(144))
  expect(run(60)).toEqual(run(144))
})
test('Frühes Puffern beschleunigt nur den Ausklang und kostet einmal', () => {
  for (let i = 0; i < 5; i++) {
    const g = game(i)
    for (const kind of all) {
      g.reset()
      g.action(cmd(kind), idle)
      const a = g.dribble.active!
      let elapsed = 0
      while (g.dribble.phase < 0.25) {
        g.tick(idle)
        elapsed += dt
      }
      expect(g.action(cmd('cross', -1), idle)).toBe(true)
      expect(g.action(cmd('legs'), idle)).toBe(false)
      while (g.dribble.active === a) {
        g.tick(idle)
        elapsed += dt
      }
      expect(elapsed).toBeLessThan(a.duration)
      expect(g.dribble.chain).toBe(2)
      expect(g.ball.state).toBe('held')
      expect(g.state.stamina).toBeCloseTo(100 - a.cost - g.dribble.active!.cost)
      while (g.dribble.active) g.tick(sprint)
      tick(g, 8, sprint)
      expect(g.state.motion).toBe('Sprint')
    }
  }
})
test('Rhythmus und Höhe variieren im Stand ohne Positionsänderung', () => {
  for (let i = 0; i < 5; i++) {
    const g = game(i)
    const peaks: number[] = [],
      periods: number[] = []
    let start = 0,
      peak = 0
    for (let j = 0; j < 800; j++) {
      const phase = g.state.bounce
      g.tick(idle)
      if (g.state.bounce < phase) {
        peaks.push(peak)
        periods.push(j - start)
        peak = 0
        start = j
      }
      peak = Math.max(peak, playerPose(g).ball.y)
    }
    expect(Math.max(...peaks) - Math.min(...peaks)).toBeGreaterThan(0.1)
    expect(Math.max(...periods) - Math.min(...periods)).toBeGreaterThan(5)
    expect(g.state.x).toBe(tuning.spawn)
    expect(g.ball.state).toBe('held')
  }
})
test('Einzelzeiten im Training entsprechen den dokumentierten 120-Hz-Schritten', () => {
  const steps = all.map((kind) => {
    const g = game()
    g.action(cmd(kind), idle)
    let ticks = 0
    while (g.dribble.active && ticks < 150) {
      g.tick(idle)
      ticks++
    }
    return ticks
  })
  expect(steps).toEqual([53, 49, 63, 63, 57, 79, 95, 67, 56, 66, 61, 55])
})
