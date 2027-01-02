import { court, clamp } from '../config/game'
import { points } from '../game/rules/shots'
import { dist, neutral, type Actor, type Point } from './model'
import type { Match } from './game'

export function seed(n: number) {
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) | 0
    return (n >>> 0) / 4294967296
  }
}
const rim = court.rim
export const brains = [
  { min: 0.7, max: 1.1, error: 0.66, team: 0.32, risk: 0.06, mistake: 0.36 },
  { min: 0.45, max: 0.75, error: 0.43, team: 0.58, risk: 0.11, mistake: 0.21 },
  { min: 0.25, max: 0.5, error: 0.29, team: 0.8, risk: 0.16, mistake: 0.12 },
  { min: 0.15, max: 0.35, error: 0.21, team: 0.91, risk: 0.2, mistake: 0.065 },
]
export function reaction(level: number, random: number, urgent = false) {
  const { min, max } = brains[level]
  return min + (max - min) * random * (urgent ? 0.72 : 1)
}
function follow(a: Actor, target: Point, run = false, stance = false) {
  const d = dist(a.s, target)
  const k = d < 0.16 ? 0 : 1 / Math.max(0.63, d)
  a.input.x = (target.x - a.s.x) * k
  a.input.z = (target.z - a.s.z) * k
  a.input.sprint = run && d > 1.35 && a.s.stamina > 16
  a.input.stance = stance
}
function assignment(m: Match, a: Actor) {
  const guards = m.team(a.team),
    threats = m.team(m.offense)
  // Exact minimum matching for at most three pairs.
  const orders =
    m.size === 1
      ? [[0]]
      : m.size === 2
        ? [
            [0, 1],
            [1, 0],
          ]
        : [
            [0, 1, 2],
            [0, 2, 1],
            [1, 0, 2],
            [1, 2, 0],
            [2, 0, 1],
            [2, 1, 0],
          ]
  let best = orders[0],
    cost = Infinity
  for (const order of orders) {
    const c = order.reduce(
      (v, j, i) => v + dist(guards[i].s, threats[j].s) + (i === j ? 0 : 0.32),
      0,
    )
    if (c < cost) {
      best = order
      cost = c
    }
  }
  return threats[best[a.id % m.size]]
}
export function coach(m: Match) {
  const brain = brains[m.level]
  const memory = m.actors.map((a) => ({
    when: reaction(m.level, m.random()),
    goal: undefined as Point | undefined,
    run: false,
    stance: false,
    release: 0,
    nextMove: 0,
    side: a.id % 2 ? 1 : -1,
    roll: 0,
    until: 0,
  }))
  const random = m.random
  m.think = (game, a) => {
    const state = memory[a.id],
      now = game.time
    const { s, p, id } = a
    if (a.wind || a.stun) return
    if (a.charge >= 0) {
      if (a.charge >= (state.release || p.release)) game.action(id, 'release')
      return
    }
    if (state.when > now) {
      if (state.goal) follow(a, state.goal, state.run, state.stance)
      return
    }
    state.goal = undefined
    const steer = (actor: Actor, target: Point, run = false, stance = false) => {
      state.goal = { x: target.x, z: target.z }
      state.run = run
      state.stance = stance
      follow(actor, target, run, stance)
    }
    const act = (cmd: Parameters<Match['action']>[1], to?: number) => game.action(id, cmd, to)
    const gather = () => {
      a.input = neutral()
      state.release = p.release * (1 + (random() * 2 - 1) * brain.error)
      act('shoot')
    }
    state.when = now + reaction(m.level, random(), game.clock < 3 || game.free)
    const b = game.carrier,
      d = dist(s),
      own = a.team === game.offense
    if (game.opening) {
      if (game.elapsed > 0.58 + brain.min) gather()
      return
    }
    const bigFinisher = p.stats[6] >= 95
    const creator = p.stats[2] >= 95
    const shooter = p.stats[4] >= 95
    const mates = game.team(a.team).filter((c) => c !== a)
    if (!b) {
      if (game.pass) {
        if (game.pass.to === a) {
          steer(a, game.pass.end)
          if (game.pass.kind === 'Alley-Oop' && game.pass.duration - game.age < 0.33) act('tip')
        } else if (!own && random() < brain.team) steer(a, game.ball, true)
        return
      }
      const ball = game.ball,
        near = dist(s, ball)
      const order = game
        .team(a.team)
        .sort((a, b) => dist(a.s, ball) - dist(b.s, ball) - (a.p.stats[9] - b.p.stats[9]) * 0.022)
        .indexOf(a)
      const chase =
        order === 0 ||
        game.age > 1.6 ||
        (bigFinisher && d < 2.8 && game.shot !== undefined && game.age > 0.38)
      const spot = game.shot && game.age < 0.69 && !game.shot.blocked ? rim : ball
      steer(
        a,
        chase ? spot : { x: rim.x - order * 1.35, z: order === 2 ? -2 : 1.55 },
        chase,
        !own && !chase && d < 2,
      )
      if (near < 1.38 && ball.y < 3.26 && game.velocity.y < 0 && ball.y > 1.6)
        act(own ? 'tip' : 'jump')
      return
    }
    if (!own) {
      let mark =
        m.level > 0 ? assignment(game, a) : game.actors[game.offense * game.size + (id % game.size)]
      if (mark !== b && dist(b.s) < 2.8 && game.closest(b.s, a.team) === a && random() < brain.team)
        mark = b
      const on = mark === b
      const gap = dist(s, mark.s),
        r = Math.max(0.2, dist(mark.s))
      const misread = on && random() < brain.mistake
      const lead = on ? (misread ? 1.32 : 0.8) : Math.min(1.65, r * 0.45),
        bias = on ? 0 : 0.16
      steer(
        a,
        {
          x: mark.s.x + ((rim.x - mark.s.x) * lead) / r + (b.s.x - mark.s.x) * bias,
          z:
            (misread ? state.side * (mark.g.dribble.active ? 1.15 : 0.58) : 0) +
            mark.s.z * (1 - lead / r) +
            (b.s.z - mark.s.z) * bias,
        },
        gap > 2.65,
        gap < 1.68,
      )
      if (on && !misread && gap < 1.55) {
        if ((b.charge > b.p.release * 0.29 || b.wind > 0) && random() < brain.team) act('jump')
        else if (
          !a.steal &&
          dist(s, game.ball) < 0.98 &&
          b.charge < 0 &&
          random() < (brain.risk * p.stats[7]) / 135
        )
          act('steal')
      }
      return
    }
    if (a !== b) {
      const index = mates
        .concat(a)
        .filter((c) => c !== b)
        .sort((a, b) => a.id - b.id)
        .indexOf(a)
      const side = index ? 1 : -1
      const big = p.height > 190
      const stage = game.possessionTime
      let goal = { x: big ? 1.35 : -1.58, z: side * (big ? 3.7 : 5.19) }
      if (game.clear) goal = { x: -3.5, z: side * 3.1 }
      else if (state.roll > now) goal = { x: 3.18, z: side * 0.8 }
      else if (p.position === 'PF' && stage > 1.3 && stage % 5 < 3.6 && dist(b.s) > 3)
        goal = { x: 3.09, z: side * 0.8 }
      else if (p.position === 'C' && stage > 2.8) goal = { x: 2.86, z: side * 1.04 }
      else if (shooter && stage > 1.4) {
        const wing = { x: -1.55, z: side * 4.85 },
          corner = { x: 1.04, z: side * 6.67 }
        goal = dist(game.closest(wing, 1 - a.team).s, wing) < 1.9 ? corner : wing
      } else if (big && stage < 3.1 && m.level && dist(b.s) > 3.4) {
        const mark = game.closest(b.s, 1 - a.team)
        goal = { x: mark.s.x - 0.28, z: mark.s.z + side * 0.65 }
        if (dist(s, goal) < 0.64) {
          a.input = neutral()
          if (Math.hypot(s.vx, s.vz) < 0.85) a.input.stance = true
          if (stage > 1.7) state.roll = now + 2.35
          return
        }
      } else if ((Math.floor(stage / 2.5) + index) % 3 === 1 && dist(b.s) > 2.7)
        goal = { x: 3.16, z: side * 1.14 }
      else goal.z += Math.sin(now * 1.35 + id) * 0.72
      if (dist(goal, b.s) < 2.1) goal.z = clamp(b.s.z + side * 2.7, -6.8, 6.8)
      steer(a, goal, big || p.name === 'Paul')
      return
    }
    if (game.clear) {
      steer(a, { x: -4, z: state.side * 2 }, true)
      return
    }
    const pressure = game.pressure(a),
      remaining = game.clock
    const mark = game.closest(s, 1 - a.team)
    const mismatch = p.height - mark.p.height > 8
    const teammates = mates
      .map((c) => ({
        a: c,
        utility:
          1 -
          game.pressure(c) +
          c.call * 2 +
          (dist(c.s) < 1.9 ? 0.32 : 0) +
          (points(c.s) === 3 ? c.p.stats[4] * 0.002 : 0) -
          dist(c.s, s) * 0.035,
      }))
      .sort((a, b) => b.utility - a.utility)
    const option = teammates[0]
    const openInside =
      bigFinisher && d < 1.53 && (pressure < 0.75 || (p.position === 'C' && mismatch && d < 1.17))
    if (openInside && !option?.a.call) {
      act('finish')
      return
    }
    if (
      remaining > 1.6 &&
      option &&
      now - game.received > 0.48 &&
      random() < brain.team &&
      (option.a.call > 0 ||
        option.utility >
          1.16 -
            pressure +
            (creator
              ? -0.24
              : p.position === 'C' && d < 3.8
                ? 0.43
                : bigFinisher && d < 3
                  ? 0.26
                  : 0.07) ||
        (option.a.p.stats[6] >= 95 &&
          dist(option.a.s) < 1.45 &&
          game.pressure(option.a) < 0.39 &&
          d > 3))
    ) {
      act('pass', option.a.id)
      return
    }
    if (
      d < (bigFinisher ? 1.42 : 1.57) ||
      (d < 2.34 && (remaining < 1 || random() < (bigFinisher ? 0.09 : 0.37)))
    ) {
      act('finish')
      return
    }
    const triple = points(s) === 3
    const skill = p.stats[triple ? 4 : 3] / 100
    const shoot =
      skill * (triple ? 1.08 : 1) -
      pressure * 0.56 +
      (a.catchTime ? 0.21 : 0) +
      (p.position === 'SF' ? 0.08 : creator ? -0.1 : p.position === 'SG' && triple ? 0.055 : 0) +
      random() * 0.27
    if (
      remaining < 1.28 ||
      (remaining < 6 && random() < 0.26) ||
      (game.possessionTime > 0.72 && d < 8.5 && shoot > 0.98 && random() > brain.mistake)
    ) {
      gather()
      return
    }
    if (now > state.until) {
      state.until = now + 0.78
      state.side = mark.s.z > s.z ? -1 : 1
      if (random() < brain.mistake) state.side *= -1
    }
    const post = p.position === 'C' && d < 4 && (mismatch || pressure > 0.28)
    const lane = mates.find((c) => c.input.stance)
    steer(
      a,
      {
        x: rim.x - 0.65,
        z: lane ? lane.s.z + state.side * 0.65 : state.side * (d > 3 ? 1.62 : 0.28),
      },
      !post && pressure < 0.75,
      post,
    )
    if (!post && pressure > 0.19 && now >= state.nextMove && s.stamina > 15) {
      if (p.name === 'Paul' && d > 4) a.input.x = -1
      act('dribble')
      state.nextMove =
        now +
        (p.position === 'SG' ? 0.78 : 1) * (0.49 + random() * 0.63) * (1.26 - brain.team * 0.46)
    }
  }
  return m
}
