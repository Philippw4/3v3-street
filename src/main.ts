import { arena } from './ui/arena'
import { display } from './ui/display'
import { moves } from './config/dribbling'
import './ui/style.css'
import { developer } from './ui/developer'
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
  display(signal)
  performance.mark('physics-start')
  const [hk] = await Promise.all([
    Havok({ locateFile: () => wasm }).then((api) => {
      performance.measure('havok-init', 'physics-start')
      return api
    }),
    document.fonts.load('italic 900 78px "Barlow Condensed"'),
  ])
  const physics = new HavokBall(engine, hk)
  const game = new Training(roster[0], physics)
  const clock = new Clock(2)
  let playing = false,
    last = performance.now(),
    frame = last,
    shown = 0
  function advance() {
    const now = performance.now()
    if (playing && !document.hidden && innerWidth > innerHeight) {
      const input = control.read()
      clock.advance((now - last) / 1000, () => game.tick(input))
      game.syncHold(now)
    }
    last = now
  }
  const control = controls(game, advance, signal, () => view.yaw())
  const lab = developer(view, game, signal)
  function pause() {
    lab.pause()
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
  document.addEventListener(
    'touchmove',
    (e) => {
      if (!(e.target instanceof Element && e.target.closest('#lab, .scroll, #change')))
        e.preventDefault()
    },
    { signal, passive: false },
  )
  const meter = el('meter'),
    green = meter.querySelector('span')!,
    bar = meter.querySelector('div')!
  const energy = el('energy'),
    fill = energy.querySelector('span')!
  const hud = el('hud'),
    score = el('score'),
    points = el('points'),
    feedback = el('feedback'),
    fps = el('frames')
  const help = el('help'),
    guide = el('guide'),
    lastTrick = el('lastTrick'),
    dribble = el('dribble')
  function showHelp(show: boolean) {
    help.hidden = !show
    guide.setAttribute('aria-pressed', String(show))
  }
  guide.onclick = () => showHelp(!!help.hidden)
  window.addEventListener(
    'keydown',
    (e) => {
      if (playing && !e.repeat && e.code === 'KeyH') showHelp(!!help.hidden)
    },
    { signal },
  )
  function mode(start: boolean) {
    pause()
    showHelp(false)
    lab.mode()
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
  const games = arena(
    view,
    physics,
    signal,
    () => roster.indexOf(game.player),
    () => mode(false),
    lab,
  )
  function draw() {
    if (document.hidden || innerWidth < innerHeight) return
    advance()
    const seconds = Math.min(0.1, (last - frame) / 1000)
    frame = last
    if (games(seconds)) return
    const pos = view.draw(game, seconds)
    if (playing) {
      const state = game.state,
        b = game.ball
      lab.frame(last)
      const combo = game.dribble
      const token = combo.active?.kind ?? ''
      if (hud.dataset.move !== token) hud.dataset.move = token
      dribble.classList.toggle('low', combo.reject > 0)
      dribble.classList.toggle('buffered', !!combo.queued)
      if (!help.hidden) {
        const label = combo.last
          ? 'Zuletzt · ' +
            moves[combo.last.kind].name +
            '  ×' +
            combo.chain +
            (combo.queued ? ' → ' + moves[combo.queued.kind].name : '')
          : 'Auf Dribble tippen oder wischen'
        if (lastTrick.textContent !== label) lastTrick.textContent = label
      }
      points.classList.toggle('clear', view.clearScore())
      if (hud.dataset.motion !== state.motion) hud.dataset.motion = state.motion
      if (hud.dataset.ball !== b.state) hud.dataset.ball = b.state
      for (const key of ['x', 'z'] as const) {
        const position = state[key].toFixed(3)
        if (hud.dataset[key] !== position) hud.dataset[key] = position
      }
      if (score.textContent !== String(state.score)) score.textContent = String(state.score)
      const message =
        combo.reject > 0
          ? 'Zu wenig Ausdauer'
          : combo.active
            ? moves[combo.active.kind].name + (combo.chain > 1 ? ' ×' + combo.chain : '')
            : state.feedback
      if (feedback.textContent !== message) feedback.textContent = message
      feedback.classList.toggle(
        'good',
        !combo.active && combo.reject === 0 && (state.success || state.feedback === 'Perfekt'),
      )
      fill.style.width = (state.stamina / t.stamina) * 100 + '%'
      const value = String(Math.round(state.stamina))
      if (energy.getAttribute('aria-valuenow') !== value)
        energy.setAttribute('aria-valuenow', value)
      meter.hidden = !pos
      if (pos && b.state === 'charging') {
        const half = game.practice.green
        green.style.bottom = ((1 - half) / t.meterMax) * 100 + '%'
        green.style.height = (half * 200) / t.meterMax + '%'
        const side = pos.x > innerWidth * 0.64 ? -1 : 1
        meter.style.left =
          clamp(pos.x + side * innerHeight * 0.142 - 10, 20, innerWidth - 40) + 'px'
        meter.style.top = clamp(pos.y, innerHeight * 0.22, innerHeight * 0.81) + 'px'
        bar.style.height = Math.min(100, (b.time / game.releaseTime / t.meterMax) * 100) + '%'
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
