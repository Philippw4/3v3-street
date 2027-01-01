import { Client, serverURL } from '../network/client'
import './arena.css'
import { Clock } from '../core/clock'
import { clamp, tuning } from '../config/game'
import { roster } from '../game/characters/roster'
import type { BallPhysics } from '../game/physics/ball'
import { Match, type Frame } from '../match/game'
import { difficulties, dist, impact, lineups } from '../match/model'
import { pad } from '../match/pad'
import { coach } from '../match/ai'
import type { createView } from '../rendering/view'
import { el } from './menu'
export const field = (id: string) => el(id) as HTMLSelectElement
export function options(id: string, values: string[], selected: number) {
  field(id).replaceChildren(...values.map((v, i) => new Option(v, String(i))))
  field(id).selectedIndex = selected
}
export const names = roster.map((p) => p.name)
const modes = ['1v1', '2v2', '3v3']
export function arena(
  view: ReturnType<typeof createView>,
  physics: BallPhysics,
  signal: AbortSignal,
  selected: () => number,
  home: () => void,
  lab: ReturnType<typeof import('./developer').developer>,
) {
  const clock = new Clock(2),
    panel = el('panel') as HTMLDialogElement
  const area = el('arena'),
    keys = el('pad'),
    gauge = el('gauge'),
    tags = el('tags')
  let match: Match | undefined,
    last = 0,
    edit = false,
    finished = false
  let id = 0

  let online = false
  const status = (s: string) => {
    el('status').textContent = el('net').textContent = s
  }
  const guest = el('guest') as HTMLInputElement,
    invite = el('invite') as HTMLInputElement
  const net = new Client(status, (room, uid) => {
    const me = room.members.find((p) => p.uid === uid)!
    const host = room.host === uid
    status('')
    if (room.running) {
      id = me.id
      if (!online) {
        online = true
        begin()
        status('Spiel wird geladen …')
      }
      return
    }
    online = false
    finished = false
    keys.hidden = area.hidden = true
    view.mode(false)
    tags.replaceChildren()
    show('network')
    el('connect').hidden = true
    el('room').hidden = false
    el('code').textContent = room.code
    options('format', modes, room.size - 1)
    options('difficulty', difficulties, room.level)
    options(
      'limit',
      Array.from({ length: room.size * 2 }, (_, i) => String(i + 1)),
      room.limit - 1,
    )
    field('fill').selectedIndex = room.fill ? 0 : 1
    for (const field of el('settings').querySelectorAll('select')) field.disabled = !host
    field('limit').disabled = !host || !room.fill
    options('character', names, me.index)
    field('team').selectedIndex = me.team
    el('members').replaceChildren()
    for (const t of [0, 1]) {
      const team = document.createElement('div')
      team.textContent = 'Team ' + (t ? 'B' : 'A')
      const members = room.members.filter((p) => p.team === t)
      for (const p of members) {
        const item = document.createElement('button')
        item.textContent = [
          p.uid === room.host ? '★' : '',
          p.name,
          '·',
          names[p.index],
          !p.online ? '○' : p.ready ? '✓' : '…',
          host && p !== me ? '⇄' : '',
        ].join(' ')
        item.disabled = !host || p === me
        item.onclick = () => net.send({ type: 'choose', uid: p.uid, team: 1 - t, index: p.index })
        team.append(item)
      }
      const free = room.size - members.length
      if (free) team.append(' ' + free + ' × ' + (room.fill ? 'KI' : 'frei'))
      el('members').append(team)
    }
    el('ready').textContent = me.ready ? 'Bereit ✓' : 'Bereit'
    el('ready').onclick = () => net.send({ type: 'ready', ready: !me.ready })
    el('launch').hidden = !host
    ;(el('launch') as HTMLButtonElement).disabled =
      !room.members.every((p) => p.online && p.ready) ||
      (!room.fill && room.members.length < 2 * room.size)
    const choose = () =>
      net.send({
        type: 'choose',
        uid,
        team: field('team').selectedIndex,
        index: field('character').selectedIndex,
      })
    field('team').onchange = field('character').onchange = choose
    el('settings').onchange = () => {
      const size = field('format').selectedIndex + 1,
        fill = field('fill').selectedIndex === 0
      net.send({
        type: 'settings',
        size,
        level: field('difficulty').selectedIndex,
        fill,
        limit: !fill || size !== room.size ? size * 2 : field('limit').selectedIndex + 1,
      })
    }
    el('share').onclick = async () => {
      const url = new URL(import.meta.env.BASE_URL, location.origin)
      url.searchParams.set('room', room.code)
      try {
        await navigator.clipboard.writeText(url.href)
        status('Einladungslink kopiert')
      } catch {
        status(url.href)
      }
    }
  })
  const configured = Boolean(serverURL())
  if (!configured) el('online').textContent = 'Online-Info'
  function connect() {
    el('connect').hidden = !configured
    if (!configured)
      status(
        'Der Online-Server ist noch nicht verfügbar. Du kannst trainieren oder gegen die KI spielen.',
      )
    el('room').hidden = true
    el('code').textContent = ''
    show('network')
  }
  el('online').onclick = () => {
    status('')
    connect()
  }
  for (const type of ['create', 'join'])
    el(type).onclick = () => {
      if (!guest.value.trim()) {
        status('Bitte Gastnamen eingeben.')
        return
      }
      net.connect({ type, name: guest.value.trim(), code: invite.value.trim().toUpperCase() })
    }
  el('launch').onclick = () => net.send({ type: 'start' })
  const code = new URLSearchParams(location.search).get('room')
  if (code && /^[A-F0-9]{8}$/i.test(code)) invite.value = code
  if ((configured && net.resume()) || invite.value) connect()
  window.addEventListener(
    'pageshow',
    (e) => {
      if (e.persisted && online) net.resume()
    },
    { signal },
  )
  for (const event of ['visibilitychange', 'resize'])
    window.addEventListener(
      event,
      () => {
        last = performance.now()
        lab.pause()
      },
      { signal },
    )
  function advance() {
    const now = performance.now()
    if (match && !document.hidden && innerWidth > innerHeight)
      clock.advance((now - last) / 1000, () => match!.tick())
    last = now
  }
  const controller = pad(signal, (input, key, to) => {
    if (online) {
      net.control(input, key, to)
      return
    }
    if (!match) return
    advance()
    match.actors[id].input = input
    if (key) match.action(id, key, to)
  })
  options('size', modes, 2)
  options('level', difficulties, 1)
  options('pick', names, 0)
  function leave() {
    net.close()
    online = false
    status('')
    match = undefined
    edit = finished = false
    id = 0
    controller.editing(false)
    panel.close()
    area.hidden = keys.hidden = true
    tags.replaceChildren()
    physics.clear()
    home()
  }
  function show(part: string) {
    for (const child of panel.children)
      (child as HTMLElement).hidden = child.id !== part && child.id !== 'closeMatch'
    if (!panel.open) panel.showModal()
  }
  el('solo').onclick = () => {
    field('pick').selectedIndex = selected()
    show('local')
  }
  el('layout').onclick = () => {
    area.hidden = keys.hidden = false
    edit = true
    for (const name of ['board', 'quit', 'notice', 'net']) el(name).hidden = true
    el('menu').hidden = el('art').hidden = true
    controller.editing(true)
    controller.update()
  }
  el('done').onclick = leave
  el('quit').onclick = leave
  el('closeMatch').onclick = leave
  panel.oncancel = (e) => {
    e.preventDefault()
    leave()
  }
  function begin() {
    lab.mode()
    panel.close()
    finished = false
    el('menu').hidden = el('art').hidden = true
    for (const name of ['board', 'quit', 'notice', 'net']) el(name).hidden = false
    area.hidden = keys.hidden = false
    gauge.hidden = true
    view.mode(false)
    tags.replaceChildren()
    clock.reset()
    last = performance.now()
  }
  function start() {
    begin()
    const n = field('size').selectedIndex + 1,
      i = field('pick').selectedIndex
    const teams = lineups(n, [[{ index: i, bot: false, name: 'Du' }], []])
    match = coach(new Match(physics, n, teams, field('level').selectedIndex))
  }
  el('go').onclick = start
  el('again').onclick = () => (online ? net.send({ type: 'rematch' }) : start())
  el('reselect').onclick = () => {
    if (online) {
      net.send({ type: 'rematch' })
      return
    }
    leave()
    show('local')
  }
  function result(f: Frame) {
    finished = true
    keys.hidden = true
    el('winner').textContent =
      'Team ' + (f.score[0] > f.score[1] ? 'A' : 'B') + ' gewinnt · ' + f.score.join(' – ')
    const best = [...f.actors].sort((a, b) => impact(b.stat!) - impact(a.stat!))[0]
    el('mvp').textContent =
      'MVP · ' + names[best.index] + ' (' + best.name + ') · ' + impact(best.stat!) + ' Wertung'
    const table = panel.querySelector('table')!
    table.replaceChildren()
    const row = (items: (string | number)[]) => {
      const r = table.insertRow()
      for (const item of items) r.insertCell().textContent = String(item)
    }
    row([
      'Team',
      'Spieler',
      'Pkt',
      'Wurf',
      '2er',
      '3er',
      'AST',
      'REB O/D',
      'STL',
      'BLK',
      'TO',
      'Foul',
    ])
    for (const a of f.actors) {
      const s = a.stat!
      row([
        a.team ? 'B' : 'A',
        names[a.index] + (a.bot ? ' · KI' : ' · ' + a.name),
        s.points,
        s.made + '/' + s.attempts,
        s.two + '/' + s.twoAttempts,
        s.three + '/' + s.threeAttempts,
        s.assists,
        s.off + '/' + s.def,
        s.steals,
        s.blocks,
        s.turnovers,
        s.fouls,
      ])
    }
    el('reselect').hidden = online
    el('again').textContent = online ? 'Revanche · Zur Lobby' : 'Erneut spielen'
    show('result')
  }
  function syncControls(f: Frame) {
    controller.update(f, id)
    area.dataset.phase = f.phase
    area.dataset.owner = String(f.owner)
    area.dataset.target = String(f.target)
    area.dataset.id = String(id)
    area.dataset.time = String(f.time)
    area.dataset.bots = f.actors.map((a) => +a.bot).join('')
  }
  net.onFrame = (f) => {
    if (online && !finished) syncControls(f)
  }
  function write(key: string, text: string) {
    const node = el(key)
    if (node.textContent !== text) node.textContent = text
  }
  function render(f: Frame, dt: number) {
    const me = f.actors[id],
      p = roster[me.index],
      owner = f.actors[f.owner]
    const pos = view.match(f, id, dt)
    lab.frame(performance.now(), f.actors.length, p.name, online ? net : undefined)
    if (!el('frames').hidden) {
      el('frames').textContent = Math.round(view.engine.getFps()) + ' FPS'
      area.dataset.draws = String(view.drawCalls())
      area.dataset.animation = view.animation().toFixed(2)
    }
    if (!online) syncControls(f)
    const defending = f.offense !== me.team
    let mark = -1,
      nearest = Infinity
    if (defending && owner) {
      for (const actor of f.actors) {
        if (actor.team === me.team) continue
        const d = dist(actor.pose, me.pose)
        if (d < nearest) {
          nearest = d
          mark = actor.id
        }
      }
      if (dist(owner.pose, me.pose) < 1.62) mark = f.owner
    }
    if (!tags.children.length)
      for (const a of f.actors) {
        const tag = document.createElement('span')
        tag.className = a.id === id ? 'you' : a.team !== me.team ? 'red' : 'blue'
        tags.append(tag)
      }
    let index = 0
    for (const a of f.actors) {
      const tag = tags.children[a.id] as HTMLElement
      const mine = a.id === id,
        focus = a.id === mark,
        lead = a.id === f.owner
      const ally = a.team === me.team
      if (ally && !mine) index++
      let y = Math.max(16, Math.round(pos[a.id].y))
      for (const other of f.actors) {
        if (other.id === a.id || Math.abs(pos[other.id].x - pos[a.id].x) > 40) continue
        const dy = pos[other.id].y - pos[a.id].y
        if (dy >= 0 && dy < 16 && (dy > 0 || other.id < a.id)) y -= 15
      }
      tag.classList.toggle('marked', focus)
      tag.classList.toggle('carrier', lead)
      tag.classList.toggle('preparing', a.charge >= 0 && !mine)
      tag.setAttribute(
        'aria-label',
        names[a.index] + (focus ? ' · Zuordnung' : '') + (lead ? ' · Ball' : ''),
      )

      tag.style.transform =
        'translate(-50%, -100%) translate(' +
        Math.round(pos[a.id].x) +
        'px,' +
        Math.max(15, y) +
        'px)'
      tag.dataset.x = a.pose.x.toFixed(2)
      tag.dataset.z = a.pose.z.toFixed(2)
      const label =
        (lead ? '● ' : '') +
        (mine
          ? 'DU'
          : a.charge >= 0
            ? 'Wurf'
            : focus
              ? '◆ ' + names[a.index]
              : ally
                ? String(index)
                : lead
                  ? names[a.index]
                  : '▾') +
        (a.call ? ' !' : '')
      if (tag.textContent !== label) tag.textContent = label
    }
    write('teams', 'Wir ' + f.score[me.team] + ' – ' + f.score[1 - me.team] + ' Gegner')
    write('timer', f.phase === 'Live' ? String(Math.ceil(f.clock)) + 's' : '–')
    write(
      'possession',
      f.owner === id
        ? '● Dein Ball'
        : f.owner < 0 && f.target < 0
          ? 'Freier Ball'
          : defending
            ? '◆ Verteidigung'
            : '● Unser Ball',
    )
    write('myName', p.name + ' · ' + Math.round(me.energy) + ' %')
    ;(el('power').firstElementChild as HTMLElement).style.width = me.energy + '%'
    const guidance =
      f.phase === 'Live'
        ? f.clear
          ? 'Clear · Hinter die Dreierlinie'
          : ''
        : f.phase + (owner ? ' · ' + (owner.id === id ? 'Du' : names[owner.index]) : '')
    write('notice', [guidance, f.message].filter(Boolean).join('  ·  '))
    gauge.hidden = me.charge < 0
    if (!gauge.hidden) {
      gauge.style.left =
        clamp(
          pos[id].x + (pos[id].x > innerWidth * 0.58 ? -1 : 1) * innerHeight * 0.09,
          12,
          innerWidth - 24,
        ) + 'px'
      gauge.style.top = clamp(pos[id].y, 18, innerHeight * 0.68) + 'px'
      const band = gauge.lastElementChild as HTMLElement
      band.style.bottom = (100 * (1 - me.green)) / tuning.meterMax + '%'
      band.style.height = (200 * me.green) / tuning.meterMax + '%'
      ;(gauge.firstElementChild as HTMLElement).style.height =
        Math.min(100, (100 * me.charge) / p.release / tuning.meterMax) + '%'
    }
    if (f.phase === 'Ende' && !finished) result(f)
  }
  return (dt: number) => {
    if (edit) return true
    if (online) {
      const f = net.view(id)
      if (f && !finished) {
        if (el('net').textContent === 'Spiel wird geladen …') status('')
        render(f, dt)
      }
      return true
    }
    if (!match) return false
    advance()
    if (!finished) render(match.snapshot(), dt)
    return true
  }
}
