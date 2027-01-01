import type { Training, Controls } from './training'
import { moves, type Trick } from '../../config/dribbling'
import { court } from '../../config/game'
import { moveCost, type DribbleCommand } from './dribble'

const pools = {
  idle: { hesitation: 4, sizeUp: 5, legs: 2 },
  retreat: { stepback: 6, retreat: 5 },
  lateral: { cross: 5, legs: 3, sideHop: 4, behind: 2 },
  diagonal: { behind: 4, spin: 4, cross: 3, inOut: 2 },
  forward: { inOut: 5, cross: 3, behind: 3, hesitation: 1 },
  running: { runningCross: 6, spin: 3, hesitation: 2 },
  turn: { doubleCross: 6, behind: 5, cross: 2 },
} satisfies Record<string, Partial<Record<Trick, number>>>
export function chooseMove(
  g: Training,
  input: Controls,
  axis: number,
  random: () => number,
  defender?: { x: number; z: number },
  clock = 14,
): DribbleCommand | undefined {
  const { player: p, state: s, dribble: d } = g
  const speed = Math.hypot(s.vx, s.vz),
    force = Math.hypot(input.x, input.z)
  const side = input.x * Math.cos(axis) - input.z * Math.sin(axis)
  const drive = input.x * Math.sin(axis) + input.z * Math.cos(axis)
  const turn = speed > 1.3 && input.x * s.vx + input.z * s.vz < -0.35 * speed
  const pressed = defender && Math.hypot(s.x - defender.x, s.z - defender.z) < 1.9
  const context =
    force < 0.14
      ? 'idle'
      : drive < -0.48 * force
        ? 'retreat'
        : turn
          ? 'turn'
          : input.sprint && speed > 2
            ? 'running'
            : Math.abs(drive) < 0.36 * force
              ? 'lateral'
              : Math.abs(side) > 0.35 * force
                ? 'diagonal'
                : 'forward'
  let dir: 1 | -1 =
    Math.abs(side) > 0.16 ? (side > 0 ? 1 : -1) : pressed ? (defender.z > s.z ? 1 : -1) : d.hand
  if (Math.abs(s.z) > 5.65 && s.z * dir < 0) dir = s.z > 0 ? 1 : -1
  const choices: [Trick, number][] = []
  for (const [name, w] of Object.entries(pools[context])) {
    const k = name as Trick
    if (moveCost(p, k, g.practice.drain) > s.stamina) continue
    if (k === 'stepback' && s.x < -3.55) continue
    if (k === 'spin' && (s.x > court.rim.x - 0.7 || Math.abs(s.z) > 6)) continue
    const complex = k === 'doubleCross' || k === 'spin' || k === 'behind'
    let value = w * (complex ? (p.stats[1] - 50) / 40 : 1)
    if (d.last?.kind === k) value *= 0.09
    if (
      (p.position === 'SF' && k === 'stepback') ||
      (p.position === 'SG' && k === 'cross') ||
      (p.position === 'PG' && k === 'legs') ||
      (p.position === 'PF' && k === 'inOut') ||
      (p.position === 'C' && k === 'sizeUp')
    )
      value *= 1.8
    if (pressed && complex) value *= 1.5
    if (clock < 3 || Math.abs(s.yaw + Math.PI / 2) > 0.65) value /= moves[k].duration * 2
    choices.push([k, value])
  }
  let roll = random() * choices.reduce((a, b) => a + b[1], 0)
  for (const [kind, weight] of choices) if ((roll -= weight) <= 0) return { kind, dir, axis }
  return undefined
}
