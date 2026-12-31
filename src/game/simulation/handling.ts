import { tuning as t, clamp } from '../../config/game'
import { moves } from '../../config/dribbling'
import { smooth } from './dribble'
import type { Training } from './training'

export const mix = (a: number, b: number, q: number) => a + (b - a) * q
// Local coordinates are in metres, with -Z forward. The outgoing palm
// releases before impact and the other arm can anticipate the catch.
export function handling(game: Training) {
  const { dribble, state: s, player: p } = game
  const a = dribble.active
  const size = p.height / 183
  const apex = (0.99 - 0.16 * s.intensity) * game.practice.bounce * size
  const side = -dribble.hand
  const radius = 0.4 * p.width + 0.048
  const normalZ = -0.27 - 0.18 * s.intensity
  const normalY = t.radius + (apex - t.radius) * 4 * s.bounce * (1 - s.bounce)
  const out = {
    x: side * radius,
    y: normalY,
    z: normalZ,
    hand: side,
    sink: 0,
    shift: 0,
    split: 0,
    spread: 0,
    open: 0,
    pivot: 0,
  }
  if (!a) return out
  const q = dribble.phase
  const kind = a.kind,
    start = -a.from
  const swap = moves[kind].swap
  const window = smooth(q / 0.29) * smooth((1 - q) / 0.28)
  const wave = Math.sin(q * Math.PI)
  const change = swap ? smooth((q - 0.22) / 0.56) : 0
  const height =
    kind === 'hesitation' ? 1.21 : kind === 'spin' ? 0.96 : kind === 'stepback' ? 0.97 : 0.83
  const impact =
    kind === 'hesitation' ? 0.6 : kind === 'stepback' ? 0.42 : kind === 'legs' ? 0.475 : 0.5
  const hit =
    q < impact
      ? 1 - clamp((q - 0.16) / (impact - 0.16), 0, 1)
      : clamp((q - impact) / (0.88 - impact), 0, 1)
  const drop =
    t.radius +
    ((q >= impact && kind === 'hesitation' ? apex : height * size) - t.radius) *
      (2 * hit - hit * hit)
  out.y = mix(mix(normalY, drop, smooth(q / 0.16)), apex, smooth((q - 0.88) / 0.12))
  out.hand = start * (1 - 2 * change)
  out.x = out.hand * (radius + 0.13 * window)
  out.z = mix(normalZ, -0.5, window)
  out.sink = wave * 0.13
  out.spread = wave * 0.14
  out.shift = wave * start * (0.14 - 0.28 * change)
  out.open = window * 0.57
  switch (kind) {
    case 'cross':
      out.z -= 0.25 * window
      out.sink += 0.08 * window
      out.split = Math.sin(q * 2 * Math.PI) * 0.19
      break
    case 'legs':
      // Pass diagonally across the gap between two staggered feet.
      out.z = mix(normalZ, 1.14 * (change - 0.5), smooth(q / 0.23) * smooth((1 - q) / 0.19))
      out.split = start * 0.47 * window
      out.spread = 0.025 * window
      out.sink = 0.075 * window
      out.open = window * 0.23
      break
    case 'behind':
      out.z = mix(
        normalZ,
        0.29 + 0.23 * Math.sin(change * Math.PI),
        smooth(q / 0.35) * smooth((1 - q) / 0.35),
      )
      out.x += start * 0.12 * Math.sin(change * 2 * Math.PI)
      out.split = -0.17 * start * window
      out.open = -0.3 * wave
      break
    case 'spin':
      out.open = 0
      out.spread = 0.035 * window
      out.pivot = a.dir * window
      out.z = mix(normalZ, -0.32, window)
      out.x = start * (radius + 0.17 * window)
      out.split = 0.24 * a.dir * wave
      break
    case 'stepback':
      out.open = 0.12 * window
      out.sink = 0.17 * wave
      out.split = 0.3 * start * wave
      out.z = mix(normalZ, -0.4, window)
      break
    case 'hesitation':
      out.sink = 0.09 * wave - 0.105 * Math.sin(q * 2 * Math.PI)
      out.x = start * (radius + 0.15 * window)
      out.shift = 0.16 * start * Math.sin(2 * q * Math.PI)
      out.open = 0.42 * wave
      break
  }
  return out
}
