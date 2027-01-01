import { clamp } from '../config/game'
import { neutral, type Action, type Input } from './model'
import type { Frame } from './game'
import { el } from '../ui/menu'
const key = '3v3-street:match-buttons:1'
const defaults = () => [
  [89, 79, 1.22],
  [80, 85, 1],
  [90, 56, 1],
  [71, 82, 1],
  [81, 63, 1],
  [91, 35, 1],
  [70, 60, 0.85],
  [62, 76, 0.85],
]
const binds = ['Space', 'KeyE', 'KeyG', 'ShiftLeft', 'KeyQ', 'KeyF', 'Digit1', 'Digit2']
type Button = [string, Action | 'stance' | 'sprint', number?]
export function pad(signal: AbortSignal, send: (input: Input, key?: Action, to?: number) => void) {
  let layout = defaults(),
    buttons: Button[] = [],
    edit = false,
    chosen = 0
  try {
    const l = JSON.parse(localStorage.getItem(key) || 'null')
    if (
      Array.isArray(l) &&
      l.length === layout.length &&
      l.every((a) => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite))
    )
      layout = l
  } catch {
    /* optional */
  }
  const area = el('pad'),
    stick = el('mstick'),
    knob = stick.firstElementChild as HTMLElement
  const scale = el('scale') as HTMLInputElement
  const active = new Map<string, Button>()
  const keys = new Set<string>()
  let origin: { x: number; y: number; id: number } | undefined
  let x = 0,
    z = 0
  function emit(action?: Action, to?: number) {
    const down = (...k: string[]) => +k.some((v) => keys.has(v))
    const held = Array.from(active.values()).map((b) => b[1])
    const dx = x + down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown'),
      dz = z + down('KeyA', 'ArrowLeft') - down('KeyD', 'ArrowRight'),
      n = Math.max(1, Math.hypot(dx, dz))
    send(
      {
        ...neutral(),
        x: dx / n,
        z: dz / n,
        sprint: held.includes('sprint'),
        stance: held.includes('stance'),
      },
      action,
      to,
    )
  }
  function press(k: string, i: number) {
    const b = buttons[i]
    if (!b || active.has(k)) return
    active.set(k, b)
    emit(b[1] === 'sprint' || b[1] === 'stance' ? undefined : b[1], b[2])
  }
  function up(k: string) {
    const b = active.get(k)
    active.delete(k)
    emit(b?.[1] === 'shoot' ? 'release' : undefined)
  }
  function cancel() {
    active.clear()
    keys.clear()
    origin = undefined
    x = z = 0
    stick.hidden = true
    if (!area.hidden) send(neutral(), 'cancel')
  }
  function position() {
    nodes.forEach((b, i) => {
      const [x, z, r] = layout[i]
      b.style.setProperty('--x', clamp(x, 5, 95) + '%')
      b.style.setProperty('--y', clamp(z, 11, 89) + '%')
      b.style.setProperty('--diameter', clamp(r, 0.7, 1.6) * 13 + 'vh')
      b.classList.toggle('picked', edit && i === chosen)
    })
    scale.value = String(layout[chosen][2])
    try {
      localStorage.setItem(key, JSON.stringify(layout))
    } catch {
      /* optional */
    }
  }
  const nodes = binds.map((_, i) => {
    const b = document.createElement('button')
    area.append(b)
    b.onpointerdown = (e) => {
      e.stopPropagation()
      b.setPointerCapture(e.pointerId)
      if (edit) {
        chosen = i
        position()
      } else press(String(e.pointerId), i)
    }
    b.onpointermove = (e) => {
      if (!edit || !b.hasPointerCapture(e.pointerId)) return
      layout[i] = [(e.clientX * 100) / innerWidth, (e.clientY * 100) / innerHeight, layout[i][2]]
      position()
    }
    b.onpointerup = (e) => {
      if (!edit) up(String(e.pointerId))
    }
    return b
  })
  position()
  area.onpointerdown = (e) => {
    if (origin || e.clientX > innerWidth * 0.58 || edit) return
    area.setPointerCapture(e.pointerId)
    origin = { x: e.clientX, y: e.clientY, id: e.pointerId }
    stick.style.left = e.clientX + 'px'
    stick.style.top = e.clientY + 'px'
    stick.hidden = false
  }
  area.onpointermove = (e) => {
    if (origin?.id !== e.pointerId) return
    const dx = origin.y - e.clientY,
      dz = origin.x - e.clientX,
      r = innerHeight * 0.1,
      n = Math.max(r, Math.hypot(dx, dz))
    x = dx / n
    z = dz / n
    knob.style.transform = 'translate(' + -z * r + 'px,' + -x * r + 'px)'
    emit()
  }
  area.onpointerup = (e) => {
    if (e.pointerId !== origin?.id) return
    origin = undefined
    x = z = 0
    stick.hidden = true
    emit()
  }
  area.onpointercancel = cancel
  for (const event of ['blur', 'pagehide', 'resize'])
    window.addEventListener(event, cancel, { signal })
  document.addEventListener('visibilitychange', cancel, { signal })
  for (const name of ['keydown', 'keyup'] as const)
    window.addEventListener(
      name,
      (e) => {
        if (area.hidden || edit || e.repeat) return
        const code = e.code === 'ShiftRight' ? 'ShiftLeft' : e.code
        const i = binds.indexOf(code)
        if (i < 0 && !/^(Key[WASD]|Arrow)/.test(code)) return
        e.preventDefault()
        if (name === 'keydown') {
          keys.add(code)
          if (i >= 0) press(code, i)
          else emit()
        } else {
          keys.delete(code)
          up(code)
        }
      },
      { signal },
    )
  function editing(on: boolean) {
    cancel()
    edit = on
    el('change').hidden = !on
    position()
  }
  scale.oninput = () => {
    layout[chosen][2] = +scale.value
    position()
  }
  el('restore').onclick = () => {
    layout = defaults()
    position()
  }
  let context = ''
  function update(f?: Frame, id = 0) {
    const signature = [edit, id, f?.phase, f?.owner, f?.target, f?.offense, f?.actors.length].join(
      '/',
    )
    if (context === signature) return
    context = signature
    const team = f?.actors[id].team
    const peers = f?.actors.filter((a) => a.team === team && a.id !== id) ?? []
    const has = !f || f.owner === id,
      attack = team === f?.offense,
      free = f && f.owner < 0
    buttons = [
      [
        has ? 'Wurf' : attack && f?.target === id ? 'Fangen + Wurf' : free ? 'Rebound' : 'Block',
        has || (attack && f?.target === id) ? 'shoot' : 'jump',
      ],
      [has ? 'Pass' : attack ? 'Ruf' : 'Steal', has ? 'pass' : attack ? 'call' : 'steal'],
      [has ? 'Dribble' : free ? 'Rebound' : 'Sprung', has ? 'dribble' : 'jump'],
      ['Sprint', 'sprint'],
      [has ? 'Post' : free ? 'Box Out' : attack ? 'Screen' : 'Defense', 'stance'],
      [
        has ? 'Finish' : attack ? 'Tip / Oop' : 'Box Out',
        has ? 'finish' : attack ? 'tip' : 'stance',
      ],
    ]
    if (edit || has || f?.target === id)
      for (let i = 0; i < 2; i++)
        if (edit || peers[i]) buttons.push(['Pass ' + (i + 1), 'pass', peers[i]?.id])
    nodes.forEach((node, i) => {
      node.hidden =
        !buttons[i] ||
        (!!f && f.phase !== 'Live' && !(has && i === 0 && f.phase === 'Shoot for Ball')) ||
        (!!f && has && i === 1 && peers.length === 0)
      const label = buttons[i]?.[0] ?? ''
      if (node.textContent !== label) node.textContent = label
    })
  }
  return { update, editing, cancel }
}
