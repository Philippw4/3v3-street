import { chooseMove } from '../simulation/context'
import { commands } from '../../config/dribbling'
import { Stroke, type Gesture } from './gesture'
import type { Training } from '../simulation/training'
import { tuning } from '../../config/game'
import { el } from '../../ui/menu'
export function controls(
  game: Training,
  advance: () => void,
  signal: AbortSignal,
  yaw: () => number,
) {
  const stroke = new Stroke()
  const dribble = el('dribble')
  let pointer = -1
  function command({ kind, dir }: Gesture) {
    game.action({ kind, dir, axis: yaw() }, read())
  }
  const keys = new Set<string>()
  const directions = [
    'KeyW',
    'KeyS',
    'KeyA',
    'KeyD',
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'ShiftRight',
    'ShiftLeft',
    'Space',
  ]
  const zone = el('zone'),
    stick = el('stick'),
    thumb = stick.firstElementChild as HTMLElement
  let enabled = false,
    move = -1,
    sprint = -1,
    shoot = -1,
    x = 0,
    z = 0,
    cx = 0,
    cy = 0
  const active = () => enabled && !document.hidden && innerWidth > innerHeight
  function read() {
    const key = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
    const a = yaw(),
      side = x + key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft'),
      forward = z + key('KeyW', 'ArrowUp') - key('KeyS', 'ArrowDown')
    return {
      x: side * Math.cos(a) + forward * Math.sin(a),
      z: forward * Math.cos(a) - side * Math.sin(a),
      sprint: sprint !== -1 || !!key('ShiftLeft', 'ShiftRight'),
    }
  }
  function neutral() {
    move = -1
    x = z = 0
    stick.style.cssText = ''
    thumb.style.transform = ''
  }
  function cancel() {
    keys.clear()
    pointer = -1
    stroke.cancel()
    neutral()
    sprint = shoot = -1
    game.cancel()
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (!active()) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.code === 'KeyG') {
        if (!e.repeat) {
          advance()
          const move = chooseMove(game, read(), yaw(), Math.random)
          if (move) game.action(move, read())
        }
        return
      }
      const binding = e.key.toLowerCase() === 'z' ? 'KeyZ' : e.code
      if (Object.hasOwn(commands, binding)) {
        e.preventDefault()
        if (!e.repeat && !keys.has(e.code)) {
          advance()
          keys.add(e.code)
          const [kind, dir] = commands[binding as keyof typeof commands]
          command({ kind, dir })
        }
        return
      }
      if (!directions.includes(e.code)) return
      e.preventDefault()
      if (e.repeat) return
      advance()
      keys.add(e.code)
      if (e.code === 'Space' && shoot === -1) game.press(performance.now())
    },
    { signal },
  )
  window.addEventListener(
    'keyup',
    (e) => {
      if (!active() || !keys.has(e.code)) return
      advance()
      keys.delete(e.code)
      if (e.code === 'Space' && shoot === -1) game.release(performance.now())
    },
    { signal },
  )
  const drag = (e: PointerEvent) => {
    if (e.pointerId !== move) return
    advance()
    const radius = stick.clientWidth * 0.42
    const dx = e.clientX - cx,
      dy = e.clientY - cy
    const size = Math.max(radius, Math.hypot(dx, dy), 1)
    const strength = Math.hypot(dx, dy) / size
    const weight =
      strength <= tuning.deadzone
        ? 0
        : (strength - tuning.deadzone) / (1 - tuning.deadzone) / strength
    x = (dx / size) * weight
    z = (-dy / size) * weight
    thumb.style.transform = 'translate(' + x * radius + 'px,' + -z * radius + 'px)'
  }
  dribble.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerId !== pointer) return
      for (const point of e.getCoalescedEvents?.() ?? []) stroke.add(point.clientX, point.clientY)
      stroke.add(e.clientX, e.clientY)
    },
    { signal },
  )
  zone.addEventListener('pointermove', drag, { signal })
  for (const target of [zone, el('sprint'), el('shoot'), dribble]) {
    target.addEventListener(
      'pointerdown',
      (e) => {
        if (!active()) return
        e.preventDefault()
        advance()
        const id = e.pointerId
        if (target === dribble && pointer === -1) {
          pointer = id
          stroke.begin(e.clientX, e.clientY, e.timeStamp, Math.min(innerHeight, innerWidth))
        } else if (target === zone && move === -1) {
          move = id
          cx = e.clientX
          cy = e.clientY
          const rect = zone.getBoundingClientRect()
          stick.style.left = cx - rect.left + 'px'
          stick.style.top = cy - rect.top + 'px'
        } else if (target.id === 'shoot' && shoot === -1) {
          shoot = id
          game.press(performance.now())
        } else if (target.id === 'sprint' && sprint === -1) sprint = id
        else return
        target.setPointerCapture(id)
      },
      { signal },
    )
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      target.addEventListener(
        event,
        (e) => {
          const id = e.pointerId
          if (id === pointer) {
            pointer = -1
            if (event !== 'pointerup' || !active()) {
              stroke.cancel()
              return
            }
            advance()
            const gesture = stroke.end(e.clientX, e.clientY, e.timeStamp)
            if (gesture?.kind === 'hesitation') {
              const move = chooseMove(game, read(), yaw(), Math.random)
              if (move) game.action(move, read())
              else game.dribble.reject = 0.46
            } else if (gesture) command(gesture)
            return
          }
          if (id !== move && id !== shoot && id !== sprint) return
          advance()
          if (id === move) neutral()
          if (id === sprint) sprint = -1
          if (id === shoot) {
            shoot = -1
            if (event !== 'pointerup') game.cancelShot()
            else if (!keys.has('Space')) game.release(performance.now())
          }
        },
        { signal },
      )
    }
  }
  return {
    read,
    cancel,
    enable(value: boolean) {
      cancel()
      enabled = value
    },
  }
}
