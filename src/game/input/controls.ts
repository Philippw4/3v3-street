import type { Training } from '../simulation/training'
import { el } from '../../ui/menu'
export function controls(game: Training, advance: () => void, signal: AbortSignal) {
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
    return {
      x: x + key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft'),
      z: z + key('KeyW', 'ArrowUp') - key('KeyS', 'ArrowDown'),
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
    neutral()
    sprint = shoot = -1
    game.cancel()
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (!active() || !directions.includes(e.code)) return
      e.preventDefault()
      if (e.repeat) return
      advance()
      keys.add(e.code)
      if (e.code === 'Space' && shoot === -1) game.press()
    },
    { signal },
  )
  window.addEventListener(
    'keyup',
    (e) => {
      if (!active() || !keys.has(e.code)) return
      advance()
      keys.delete(e.code)
      if (e.code === 'Space' && shoot === -1) game.release()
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
    x = dx / size
    z = -dy / size
    thumb.style.transform = 'translate(' + x * radius + 'px,' + -z * radius + 'px)'
  }
  zone.addEventListener('pointermove', drag, { signal })
  for (const target of [zone, el('sprint'), el('shoot')]) {
    target.addEventListener(
      'pointerdown',
      (e) => {
        if (!active()) return
        e.preventDefault()
        advance()
        const id = e.pointerId
        if (target === zone && move === -1) {
          move = id
          cx = e.clientX
          cy = e.clientY
          const rect = zone.getBoundingClientRect()
          stick.style.left = cx - rect.left + 'px'
          stick.style.top = cy - rect.top + 'px'
        } else if (target.id === 'shoot' && shoot === -1) {
          shoot = id
          game.press()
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
          if (id !== move && id !== shoot && id !== sprint) return
          advance()
          if (id === move) neutral()
          if (id === sprint) sprint = -1
          if (id === shoot) {
            shoot = -1
            if (event !== 'pointerup') game.cancel()
            else if (!keys.has('Space')) game.release()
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
