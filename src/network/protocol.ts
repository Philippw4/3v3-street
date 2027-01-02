import type { Frame } from '../match/game'
export const version = 'alpha-3'
export const limits = {
  grace: 90_000,
  idle: 900_000,
  heartbeat: 5000,
  timeout: 14000,
  rooms: 16,
  maxBytes: 1024,
  rate: 65,
  lag: 90,
}
export type Settings = { size: number; level: number; limit: number; fill: boolean }
export type Guest = {
  uid: string
  name: string
  index: number
  team: number
  ready: boolean
  online: boolean
  id: number
}
export type Lobby = Settings & {
  code: string
  host: string
  members: Guest[]
  round: number
  running: boolean
}
type Body = Frame['actors'][number]
type Row = [number, number, string, boolean, string | undefined, Body['stat'], number[]]
export function encode(f: Frame) {
  const rows: Row[] = f.actors.map((a) => {
    const p = a.pose,
      h = p.foot
    return [
      a.index,
      a.team,
      a.name,
      a.bot,
      a.move,
      a.stat,
      [
        a.stride,
        a.walk,
        a.brake,
        a.energy,
        a.charge,
        a.green,
        +a.call,
        p.x,
        p.z,
        p.yaw,
        p.jump,
        p.reach,
        p.lift,
        p.bx,
        p.by,
        p.bz,
        p.flex,
        h.hand,
        h.sink,
        h.shift,
        h.split,
        h.spread,
        h.open,
        h.pivot,
      ].map((n) => Math.round(n * 1000)),
    ]
  })
  const mm = (v: number) => Math.round(v * 1000) / 1000
  return {
    ...f,
    ball: { x: mm(f.ball.x), y: mm(f.ball.y), z: mm(f.ball.z) },
    clock: mm(f.clock),
    time: mm(f.time),
    actors: rows,
  }
}
export function decode(f: ReturnType<typeof encode>): Frame {
  return {
    ...f,
    actors: f.actors.map(([index, team, name, bot, move, stat, row], id) => {
      const [
        stride,
        walk,
        brake,
        energy,
        charge,
        green,
        call,
        x,
        z,
        yaw,
        jump,
        reach,
        lift,
        bx,
        by,
        bz,
        flex,
        hand,
        sink,
        shift,
        split,
        spread,
        open,
        pivot,
      ] = row.map((n) => n / 1000)
      return {
        index,
        team,
        name,
        bot,
        id,
        stat,
        move: move as Body['move'],
        stride,
        walk,
        brake,
        energy,
        charge,
        green,
        call: !!call,
        pose: {
          x,
          z,
          yaw,
          jump,
          reach,
          lift,
          bx,
          by,
          bz,
          flex,
          ball: f.ball,
          foot: { x: bx, y: by, z: bz, hand, sink, shift, split, spread, open, pivot },
        },
      }
    }),
  }
}
