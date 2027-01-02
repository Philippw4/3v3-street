import { tuning as t, clamp } from '../../config/game'
import { moves, styles } from '../../config/dribbling'
import { smooth } from './dribble'
import type { Training } from './training'

export const mix = (a: number, b: number, q: number) => a + (b - a) * q
// Local coordinates are in metres, with -Z forward. The outgoing palm
// releases before impact and the other arm can anticipate the catch.
export function handling(game: Training) {
  const { dribble, state: s, player: p } = game
  const a = dribble.active
  const size = p.height / 183
  const style = styles[p.position]
  const beat = Math.sin(s.pulse * 1.37)
  const press = Math.cos(2 * Math.PI * s.bounce)
  const apex =
    (0.99 + 0.085 * beat - 0.19 * s.intensity - 0.06 * s.brake) *
    game.practice.bounce *
    size *
    style.carry
  const side = -dribble.hand
  const radius = 0.4 * p.width + 0.07 + 0.042 * Math.sin(s.pulse) + 0.035 * Math.abs(s.cut)
  const normalZ = -0.3 - 0.21 * s.intensity + 0.055 * press - 0.05 * beat
  const normalY = t.radius + (apex - t.radius) * 4 * s.bounce * (1 - s.bounce)
  const out = {
    x: side * radius,
    y: normalY,
    z: normalZ,
    hand: side,
    sink: 0.035 * (1 + press) + 0.022 * (1 - beat),
    shift: style.sway * (side * (0.04 - 0.032 * press) + 0.043 * Math.sin(s.pulse) + 0.056 * s.cut),
    split: 0,
    spread: 0,
    open: 0,
    pivot: 0,
  }
  if (!a) return out
  const second = a.kind === 'doubleCross' && dribble.phase >= 0.5
  const q = a.kind === 'doubleCross' ? dribble.phase * 2 - Number(second) : dribble.phase
  const kind = a.kind,
    start = second ? a.from : -a.from
  const swap = moves[kind].swap || kind === 'doubleCross'
  const window = smooth(q / 0.29) * smooth((1 - q) / 0.28)
  const wave = Math.sin(q * Math.PI)
  const span = kind === 'cross' ? style.transfer : 0.56
  const change = swap ? smooth(0.5 + (q - 0.5) / span) : 0
  const { height, impact } = moves[kind]
  const hit =
    q < impact
      ? 1 - clamp((q - 0.195) / (impact - 0.195), 0, 1)
      : clamp((q - impact) / (0.88 - impact), 0, 1)
  const drop =
    t.radius +
    ((q >= impact && kind === 'hesitation' ? apex : height * size) - t.radius) *
      (2 * hit - hit * hit)
  out.y = mix(
    mix(second ? apex : normalY, drop, smooth(q / 0.195)),
    apex,
    smooth((q - 0.88) / 0.12),
  )
  out.hand = start * (1 - 2 * change)
  out.x = out.hand * (radius + 0.13 * window)
  out.z = mix(normalZ, -0.5, window)
  const restSink = out.sink,
    restShift = out.shift
  out.sink = wave * 0.13
  out.spread = wave * 0.14
  out.shift = wave * start * (0.14 - 0.28 * change)
  out.open = window * 0.57
  switch (kind) {
    case 'sizeUp':
      out.shift = 0.19 * start * Math.sin(2 * Math.PI * q)
      out.x = start * (radius + 0.18 * wave)
      out.open = 0.5 * Math.sin(2 * Math.PI * q)
      break
    case 'inOut':
      out.x = start * (radius - 0.34 * Math.sin(2 * Math.PI * q) * window)
      out.z -= 0.36 * window
      out.shift = -start * 0.16 * Math.sin(2 * Math.PI * q)
      break
    case 'sideHop':
      out.pivot = a.dir * wave
      out.split = 0.2 * wave
      out.sink = 0.21 * wave - 0.22 * window * window
      out.x = start * (radius + 0.22 * wave)
      break
    case 'doubleCross':
    case 'runningCross':
    case 'cross':
      out.z -= 0.25 * window
      out.sink += 0.065 * window
      out.shift = start * window * (0.19 - 0.38 * change)
      out.open = window * 0.72
      out.split = Math.sin(q * 2 * Math.PI) * 0.225 * start
      break
    case 'legs':
      // Pass diagonally across the gap between two staggered feet.
      out.z = mix(normalZ, 1.14 * (change - 0.5), smooth(q / 0.23) * smooth((1 - q) / 0.19))
      out.split = start * 0.51 * window
      out.spread = 0.01 * window
      out.sink = 0.095 * window
      out.shift = start * window * (0.105 - 0.21 * change)
      out.open = window * 0.23
      break
    case 'behind':
      out.z = mix(
        normalZ,
        0.32 + 0.27 * Math.sin(change * Math.PI),
        smooth(q / 0.35) * smooth((1 - q) / 0.35),
      )
      out.x += start * 0.14 * Math.sin(change * 2 * Math.PI)
      out.split = -0.17 * start * window
      out.open = -0.45 * wave
      break
    case 'spin':
      out.open = 0
      out.spread = 0.035 * window
      out.pivot = a.dir * window * Math.cos(q * Math.PI)
      out.z = mix(normalZ, -0.32, window)
      out.x = start * (radius + 0.17 * window)
      out.split = 0.26 * a.dir * Math.sin(2 * Math.PI * q)
      break
    case 'retreat':
    case 'stepback':
      out.open = 0.12 * window
      out.sink = 0.18 * Math.sin(Math.PI * smooth(q))
      out.split = 0.34 * start * wave
      out.pivot = start * wave * Math.cos(Math.PI * q)
      out.z = mix(normalZ, -0.4, window)
      break
    case 'hesitation':
      out.sink = 0.09 * wave - 0.14 * Math.sin(q * 2 * Math.PI)
      out.x = start * (radius + 0.15 * window)
      out.shift = 0.16 * start * Math.sin(2 * q * Math.PI)
      out.open = 0.65 * Math.sin(2 * Math.PI * q)
      out.split = 0.2 * start * wave
      break
  }
  const weight = smooth(q / 0.19) * smooth((1 - q) / 0.16)
  out.shift = mix(restShift, out.shift * style.sway, weight)
  out.sink = mix(restSink, out.sink, weight)
  // Load the supporting leg during the downward stroke and push off on recovery.
  const plant = Math.sin(Math.PI * hit) * weight
  out.pivot += 0.19 * plant * out.hand
  out.sink += 0.018 * plant
  out.open += 0.054 * wave * start * (1 - 2 * change)
  return out
}
