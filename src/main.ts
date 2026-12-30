import './ui/style.css'
import Havok from '@babylonjs/havok'
import wasm from '@babylonjs/havok/lib/esm/HavokPhysics.wasm?url'
import { Clock } from './core/clock'
import { clamp, tuning as t } from './config/game'
import { roster } from './game/characters/roster'
import { HavokBall } from './game/physics/havok'
import { Training } from './game/simulation/training'
import { controls } from './game/input/controls'
import { createView } from './rendering/view'
import { el, menu, paint } from './ui/menu'

function error(message: string, reason: unknown) {
  console.error(reason)
  el('loading').hidden = true
  el('error').textContent = message
  el('error').hidden = false
}
async function boot() {
  const canvas = el('view') as HTMLCanvasElement
  const art = el('art') as HTMLCanvasElement
  const view = createView(canvas)
  const { engine } = view
  const signalOwner = new AbortController(),
    { signal } = signalOwner
  const [hk] = await Promise.all([
    Havok({ locateFile: () => wasm }),
    document.fonts.load('italic 900 78px "Barlow Condensed"'),
  ])
  const physics = new HavokBall(engine, hk)
  const game = new Training(roster[0], physics)
  const clock = new Clock()
  let playing = false,
    last = performance.now(),
    frame = last,
    shown = 0
  function advance() {
    const now = performance.now()
    if (playing && !document.hidden && innerWidth > innerHeight) {
      const input = control.read()
      clock.advance((now - last) / 1000, () => game.tick(input))
    }
    last = now
  }
  const control = controls(game, advance, signal)
  function pause() {
    control.cancel()
    clock.reset()
    last = frame = performance.now()
  }
  for (const name of ['blur', 'pagehide', 'pageshow'])
    window.addEventListener(name, pause, { signal })
  document.addEventListener('visibilitychange', pause, { signal })
  window.addEventListener(
    'resize',
    () => {
      pause()
      view.resize()
    },
    { signal },
  )
  document.addEventListener('contextmenu', (e) => e.preventDefault(), { signal })
  document.addEventListener('touchmove', (e) => e.preventDefault(), { signal, passive: false })
  const meter = el('meter'),
    green = meter.querySelector('span')!,
    bar = meter.querySelector('div')!
  green.style.bottom = ((1 - t.green) / t.meterMax) * 100 + '%'
  green.style.height = ((t.green * 2) / t.meterMax) * 100 + '%'
  const energy = el('energy'),
    fill = energy.querySelector('span')!
  const hud = el('hud'),
    score = el('score'),
    feedback = el('feedback'),
    fps = el('frames')
  function mode(start: boolean) {
    pause()
    game.reset()
    control.enable(start)
    playing = start
    view.mode(start)
    el('menu').hidden = art.hidden = start
    hud.hidden = !start
    el('active').textContent = game.player.name
    last = performance.now()
  }
  menu((p) => {
    game.player = p
    view.select(p)
    paint(art, p.color)
  })
  mode(false)
  for (const id of ['start', 'reset', 'back']) el(id).onclick = () => mode(id !== 'back')
  el('fps').onclick = () => {
    fps.hidden = !fps.hidden
    el('fps').setAttribute('aria-pressed', String(!fps.hidden))
  }
  function draw() {
    if (document.hidden || innerWidth < innerHeight) return
    advance()
    const seconds = Math.min(0.1, (last - frame) / 1000)
    frame = last
    const pos = view.draw(game, seconds)
    if (playing) {
      const state = game.state,
        b = game.ball
      hud.dataset.motion = state.motion
      hud.dataset.ball = b.state
      hud.dataset.x = state.x.toFixed(3)
      hud.dataset.z = state.z.toFixed(3)
      if (score.textContent !== String(state.score)) score.textContent = String(state.score)
      if (feedback.textContent !== state.feedback) feedback.textContent = state.feedback
      feedback.classList.toggle('good', state.success || state.feedback === 'Perfekt')
      fill.style.width = (state.stamina / t.stamina) * 100 + '%'
      energy.setAttribute('aria-valuenow', String(Math.round(state.stamina)))
      meter.hidden = !pos
      if (pos && b.state === 'charging') {
        meter.style.left = clamp(pos.x + innerHeight * 0.068, 20, innerWidth - 28) + 'px'
        meter.style.top = clamp(pos.y, innerHeight * 0.22, innerHeight * 0.81) + 'px'
        bar.style.height = Math.min(100, (b.time / game.player.release / t.meterMax) * 100) + '%'
      }
    }
    if (!fps.hidden && last - shown > 360) {
      fps.textContent = Math.round(engine.getFps()) + ' FPS'
      shown = last
    }
  }
  await view.ready()
  engine.runRenderLoop(() => {
    try {
      draw()
    } catch (e) {
      engine.stopRenderLoop()
      error('3D-Darstellung unterbrochen. Bitte lade das Spiel neu.', e)
    }
  })
  el('loading').hidden = true
  el('start').removeAttribute('disabled')
  window.addEventListener(
    'pagehide',
    (e) => {
      if (!e.persisted) {
        signalOwner.abort()
        engine.stopRenderLoop()
        physics.dispose()
        engine.dispose()
      }
    },
    { signal },
  )
}
boot().catch((reason) =>
  error(
    'Spiel konnte nicht starten. Bitte prüfe WebGL, WebAssembly und deine Verbindung und lade die Seite neu.',
    reason,
  ),
)
