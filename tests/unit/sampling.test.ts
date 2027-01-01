import { expect, test } from 'vitest'
import { court } from '../../src/config/game'
import { Clock } from '../../src/core/clock'
import { Match } from '../../src/match/game'
import { lineups } from '../../src/match/model'
import { Client } from '../../src/network/client'
import { decode, encode } from '../../src/network/protocol'

function fixture() {
  const net = new Client(
    () => {},
    () => {},
  )
  const game = new Match(
    { launch() {}, step: () => ({ ...court.rim }), clear() {} },
    3,
    lineups(3, [[], []]),
    1,
    () => 0,
  )
  game.set('Live')
  for (let i = 0; i < 3; i++) {
    const frame = decode(encode(game.snapshot()))
    frame.owner = 3
    frame.actors[3].pose.x = i
    frame.actors[3].pose.yaw = i ? -3.12 : 3.12
    frame.ball.x = i + 0.25
    net.samples.push({ now: 100 + i * 50, frame })
  }
  return net
}
test('Sechs Figuren, Ball und kürzester Drehweg folgen derselben Zeitachse', () => {
  const net = fixture()
  const result = net.view(0, 200)!
  expect(result.actors).toHaveLength(6)
  expect(result.actors[3].pose.x).toBeCloseTo(0.6)
  expect(result.ball.x).toBeCloseTo(0.85)
  expect(Math.abs(result.actors[3].pose.yaw)).toBeGreaterThan(3)
  expect(net.samples[2].frame.ball.x).toBe(2.25)
  net.samples[2].frame.owner = 0
  expect(net.view(0, 201)!.ball.x).toBe(2.25)
})
test('Vorhersage wird zeitbasiert abgebaut und beim Reconnect verworfen', () => {
  function run(step: number) {
    const c = fixture()
    c.dx = 0.4
    for (let t = 200; t <= 300; t += step) c.view(0, t)
    const residual = c.dx
    c.reset()
    expect(c.dx).toBe(0)
    expect(c.view(0)).toBeUndefined()
    return residual
  }
  expect(run(10)).toBeCloseTo(run(50), 6)
  expect(run(25)).toBeLessThan(0.02)
})
test('14 Sekunden bei wechselnden langsamen Bildern bleiben 1680 Schritte', () => {
  let ticks = 0
  const clock = new Clock(2)
  for (let i = 0; i < 14; i++) {
    clock.advance(0.41, () => ticks++)
    clock.advance(0.59, () => ticks++)
  }
  expect(ticks).toBe(1680)
})
