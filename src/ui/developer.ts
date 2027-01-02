import { cameraFields, playFields, localProfile, presets, quality } from '../config/practice'
import type { Client } from '../network/client'
import { dt } from '../config/game'
import type { Training } from '../game/simulation/training'
import type { createView } from '../rendering/view'
import { el } from './menu'

const storageKey = '3v3-street:training:4'
export function developer(
  view: ReturnType<typeof createView>,
  game: Training,
  signal: AbortSignal,
) {
  let raw = ''
  try {
    raw = localStorage.getItem(storageKey) ?? ''
  } catch {
    /* local only */
  }
  let profile = localProfile(raw)
  if (raw) {
    // Migrate unchanged v0.2.0 defaults once, retaining custom sliders.
    try {
      if (!JSON.parse(raw).tempoVersion) {
        const defaults = localProfile('').practice
        for (const [key, value] of [
          ['speed', 4.65],
          ['sprint', 1.55],
          ['response', 20],
          ['braking', 30],
        ] as const)
          if (profile.practice[key] === value) profile.practice[key] = defaults[key]
      }
    } catch {
      /* invalid profiles already use defaults */
    }
  }
  if (!raw) {
    // Migrate practice and rendering budgets, leaving the old camera profile intact.
    try {
      const legacy = localProfile(
        localStorage.getItem('3v3-street:training:3') ??
          localStorage.getItem('3v3-street:training:2') ??
          localStorage.getItem('3v3-street:training:1') ??
          '',
      )
      profile.practice = legacy.practice
      profile.quality = legacy.quality
    } catch {
      /* storage disabled */
    }
  }
  const panel = el('lab')
  const report = el('report')
  const fields = el('fields')
  const status = el('labStatus')
  const output = el('export') as HTMLTextAreaElement
  const presetsList = el('presets') as HTMLSelectElement
  const fade = el('fade') as HTMLSelectElement
  fade.onchange = () => {
    profile.fade = fade.selectedIndex * 20
    apply()
  }
  const qualityList = el('quality') as HTMLSelectElement
  const tabs = el('tabs') as HTMLSelectElement
  const overlay = el('metrics')
  const { engine, scene } = view
  let last = 0,
    shown = 0,
    previousDraws = 0,
    draws = 0,
    count = 0,
    total = 0
  const series: number[] = []
  function reset() {
    last = shown = count = total = 0
    series.length = 0
  }
  function apply(save = true) {
    Object.assign(view.settings, profile.camera)
    if (game.ball.state === 'held') Object.assign(game.practice, profile.practice)
    fade.selectedIndex = profile.fade / 20
    view.setFade(profile.fade)
    qualityList.value = profile.quality
    if (save) {
      output.hidden = true
      status.textContent = ''
      try {
        localStorage.setItem(storageKey, JSON.stringify({ ...profile, tempoVersion: 1 }))
      } catch {
        status.textContent = 'Nur für diese Sitzung'
      }
    }
  }
  apply(!raw)
  function selectBudget() {
    view.setBudget(quality[profile.quality])
    reset()
  }
  selectBudget()
  let network: Client | undefined,
    characters = 1,
    name = ''
  function text() {
    const data = network?.diagnostics(performance.now())
    const value = (n?: number, dec = 1) => (n === undefined ? 'n/v' : n.toFixed(dec))
    const sorted = [...series].sort((a, b) => a - b)
    const frame = series[(count + 599) % 600]
    const ms = (n?: number) => (n ? n.toFixed(1) + ' ms' : '–')
    return [
      'v0.2.2 · ' +
        (name || game.player.name) +
        ' · ' +
        profile.quality +
        ' · ' +
        characters +
        ' aktiv',
      (frame ? (1000 / frame).toFixed(1) : '–') +
        ' FPS · Ø ' +
        (total ? ((count * 1000) / total).toFixed(1) : '–') +
        ' FPS',
      'Frame ' + ms(frame) + ' · p95 ' + ms(sorted[Math.ceil(0.95 * sorted.length) - 1]),
      draws + ' Draw Calls · ' + scene.getActiveMeshes().length + ' aktive Meshes',
      'RTT ' + value(data?.rtt) + ' · Jitter ' + value(data?.jitter) + ' ms',
      'Server ' + value(data?.hz) + ' Hz · ' + value(data?.ms, 3) + ' ms/Tick',
      'Snapshots ' + value(data?.snap) + ' Hz · ' + (data?.issue ?? 'Lokal'),
      'n/v = nicht verfügbar',
      'Render ' +
        engine.getRenderWidth() +
        ' × ' +
        engine.getRenderHeight() +
        ' · DPR ' +
        devicePixelRatio,
      'Physik ' +
        (dt * 1000).toFixed(2) +
        ' ms · ' +
        count +
        ' Bilder / ' +
        (total / 1000).toFixed(1) +
        ' s',
      'p95 über letzte ' + sorted.length + ' Bilder',
      'CPU, GPU und RAM nicht verfügbar',
    ].join('\n')
  }
  function frame(now: number, active = 1, player = '', client?: Client) {
    characters = active
    name = player
    network = client
    const current = engine._drawCalls.current
    draws = current >= previousDraws ? current - previousDraws : current
    previousDraws = current
    if (last && now > last) {
      const duration = now - last
      series[count % 600] = duration
      total += duration
      count++
    }
    last = now

    if (now - shown >= 300 && (!panel.hidden || !overlay.hidden)) {
      shown = now
      const summary = text()
      report.textContent = summary
      overlay.textContent = summary.split('\n').slice(0, 8).join('\n')
    }
  }
  function render() {
    const perf = tabs.value === 'perf',
      camera = tabs.value === 'camera'
    fields.replaceChildren()
    el('presetsRow').hidden = !camera
    el('perf').hidden = !perf
    output.hidden = true
    status.textContent = ''
    if (perf) {
      report.textContent = text()
      return
    }
    const group = camera ? cameraFields : playFields
    const values: Record<string, number> = camera ? profile.camera : profile.practice
    for (const [key, [label, min, max, step]] of Object.entries(group)) {
      const row = document.createElement('label')
      const slider = document.createElement('input')
      const value = document.createElement('b')
      slider.type = 'range'
      slider.setAttribute('aria-label', label)
      slider.name = key
      slider.min = String(min)
      slider.max = String(max)
      slider.step = String(step)
      const display = () => {
        slider.value = String(values[key])
        value.textContent = String(+values[key].toFixed(3))
        if (key === 'shotSpeed')
          value.textContent +=
            ' · ' + Math.round((1000 * game.player.release) / values[key]) + ' ms'
      }
      display()
      slider.oninput = () => {
        if (!camera && game.ball.state !== 'held') {
          display()
          status.textContent = 'Nach der Ballrückgabe ändern'
          return
        }
        values[key] = slider.valueAsNumber
        const cam = profile.camera
        cam.zoom = Math.max(cam.minZoom, Math.min(cam.maxZoom, cam.zoom))
        display()
        if (camera) {
          presetsList.value = ''
          const z = fields.querySelector<HTMLInputElement>('[name="zoom"]')!
          z.value = String(cam.zoom)
          z.nextElementSibling!.textContent = z.value
        }
        apply()
      }
      row.append(label, slider, value)
      fields.append(row)
    }
  }
  for (const name of Object.keys(presets)) presetsList.add(new Option(name, name))
  presetsList.value =
    Object.entries(presets).find(([, preset]) =>
      (Object.keys(preset) as (keyof typeof preset)[]).every(
        (k) => preset[k] === profile.camera[k],
      ),
    )?.[0] ?? ''
  for (const name of Object.keys(quality)) qualityList.add(new Option(name, name))
  qualityList.value = profile.quality
  presetsList.onchange = () => {
    const p = presets[presetsList.value as keyof typeof presets]
    if (p) {
      profile.camera = { ...p }
      apply()
      render()
    }
  }
  qualityList.onchange = () => {
    profile.quality = qualityList.value as keyof typeof quality
    apply()
    selectBudget()
  }
  tabs.onchange = render
  el('defaults').onclick = () => {
    if (game.ball.state !== 'held') {
      status.textContent = 'Nach der Ballrückgabe zurücksetzen'
      return
    }
    profile = localProfile('')
    presetsList.value = 'Balanced'
    apply()
    selectBudget()
    render()
  }
  el('measure').onclick = reset
  el('showMetrics').onchange = (e) => {
    overlay.hidden = !(e.target as HTMLInputElement).checked
  }
  el('copy').onclick = async () => {
    output.value =
      tabs.value === 'perf'
        ? text()
        : JSON.stringify(tabs.value === 'camera' ? profile.camera : profile, null, 2)
    output.hidden = false
    try {
      await navigator.clipboard.writeText(output.value)
      status.textContent = 'Kopiert'
    } catch {
      output.focus()
      output.select()
      status.textContent = 'Text zum Kopieren markiert'
    }
  }
  function toggle() {
    const match = !!el('hud').hidden
    if (match && (el('arena').hidden || el('board').hidden)) return
    if (match && panel.hidden) tabs.value = 'perf'
    tabs.options[1].disabled = match
    panel.hidden = !panel.hidden
    if (!panel.hidden) render()
  }
  let previous = -Infinity
  el('board').onclick = el('points').onclick = () => {
    const now = performance.now()
    if (now - previous < 550) {
      toggle()
      previous = -Infinity
    } else previous = now
  }
  el('closeLab').onclick = toggle
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'F8' || (e.key === 'Escape' && !panel.hidden)) {
        e.preventDefault()
        toggle()
      }
    },
    { signal },
  )
  panel.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Escape' && e.key !== 'F8') e.stopPropagation()
    },
    { signal },
  )
  return {
    frame,
    pause() {
      last = 0
    },
    mode() {
      panel.hidden = overlay.hidden = true
      ;(el('showMetrics') as HTMLInputElement).checked = false
      reset()
    },
  }
}
