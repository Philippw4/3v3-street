import type { Frame } from '../match/game'
import { roster } from '../game/characters/roster'
import { playerPose } from '../game/simulation/pose'
import { BroadcastCamera, broadcast } from './camera'
import { Matrix } from '@babylonjs/core/Maths/math.vector'
import { Engine } from '@babylonjs/core/Engines/engine'
import { Scene } from '@babylonjs/core/scene'
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color'
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight'
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight'
import { Shapes, Vector3, type TransformNode } from './shapes'
import { teamColors } from './palette'
import { avatar, basketball } from './player'
import { court } from './court'
import { clamp } from '../config/game'
import type { Training } from '../game/simulation/training'
import type { Player } from '../game/characters/roster'

export function createView(canvas: HTMLCanvasElement) {
  const engine = new Engine(canvas, false, {
    alpha: true,
    stencil: false,
    preserveDrawingBuffer: false,
  })
  const scene = new Scene(engine)
  scene.skipPointerMovePicking = true
  const camera = new FreeCamera('broadcast', new Vector3(0, 1, -5), scene)
  camera.minZ = 0.08
  camera.inputs.clear()
  const sky = new HemisphericLight('sky', new Vector3(0, 1, -0.4), scene)
  sky.intensity = 0.92
  sky.groundColor = new Color3(0.48, 0.44, 0.53)
  const sun = new DirectionalLight('sun', new Vector3(0.65, -0.84, 0.56), scene)
  sun.intensity = 1.04
  sun.diffuse = new Color3(1, 0.9, 0.81)
  const edge = new DirectionalLight('edge', new Vector3(-0.84, -0.24, -0.56), scene)
  edge.diffuse = new Color3(1, 0.77, 0.39)
  edge.intensity = 1.26
  const s = new Shapes(scene)
  let world: ReturnType<typeof court> | undefined
  const ball = basketball(s)
  const shadowMat = s.ink('shadow', 128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 5, 64, 64, 64)
    g.addColorStop(0, '#100d17bb')
    g.addColorStop(1, '#100d1700')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
  })
  const shadow = s.plane(s.group(), [0, 0.01, 0], 1.38, 0.88, shadowMat)
  shadow.rotation.x = Math.PI / 2
  const spot = s.ring(shadow.parent as TransformNode, [0, 0.012, 0], 0.91, 0.058, '#ffd12a')
  const follow = new BroadcastCamera()
  const settings = { ...broadcast }
  const ballShadow = s.plane(shadow.parent as TransformNode, [0, 0.02, 0], 0.49, 0.37, shadowMat)
  ballShadow.rotation.x = Math.PI / 2
  ballShadow.setEnabled(false)
  const target = new Vector3()
  let budget = 1.5
  let clearScore = false
  let rig: ReturnType<typeof avatar>
  let safeFraction = 0,
    aspect = 1,
    now = 0,
    playing = false,
    anticipation = 0
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    aspect = w / h
    const menu = document.getElementById('menu')
    if (menu) {
      const css = getComputedStyle(menu)
      safeFraction = Math.max(
        0,
        (2 * Math.max(parseFloat(css.paddingLeft), parseFloat(css.paddingRight))) / w - 0.08,
      )
    }
    engine.setHardwareScalingLevel(
      1 /
        Math.min(
          devicePixelRatio,
          budget < 1 ? 1 : budget > 2.5 ? 2 : budget > 2 ? 1.6 : 1.4,
          Math.sqrt((budget * 1e6) / (w * h)),
        ),
    )
    engine.resize()
  }
  function select(p: Player) {
    rig?.root.dispose()
    rig = avatar(s, p)
    const accent = s.mat(p.color)
    spot.material = accent
  }

  const group = s.group()
  const hint = s.ring(group, [0, 0.04, 0], 0.85, 0.044, '#ffec99')
  const players: Vector3[] = [],
    projected: Vector3[] = []
  const head = new Vector3()
  let fade = 40
  const squad: ReturnType<typeof avatar>[] = []
  function clearMatch() {
    for (const r of squad) r.root.dispose()
    players.length = projected.length = squad.length = 0
    group.setEnabled(false)
    rig.root.setEnabled(true)
    shadow.setEnabled(true)
  }
  let animationMs = 0,
    drawCalls = 0
  function match(f: Frame, id: number, delta: number) {
    const counter = engine._drawCalls.current
    const me = f.actors[id]
    if (!squad.length) {
      mode(true)
      group.setEnabled(true)
      rig.root.setEnabled(false)
      shadow.setEnabled(false)
      for (const a of f.actors) {
        const r = avatar(s, teamColors(roster[a.index], a.team, me.team, fade))
        squad.push(r)
        players.push(new Vector3())
        projected.push(new Vector3())
        const color = a.team !== me.team ? '#ff5257' : '#35d9ff'
        const marker = s.ink('team' + color, 128, 128, (ctx) => {
          const g = ctx.createRadialGradient(64, 64, 5, 64, 64, 64)
          g.addColorStop(0, '#100d17bb')
          g.addColorStop(1, '#100d1700')
          ctx.fillStyle = g
          ctx.fillRect(0, 0, 128, 128)
          ctx.strokeStyle = color
          ctx.lineWidth = 5
          ctx.beginPath()
          ctx.arc(64, 64, 47, 0, Math.PI * 2)
          ctx.stroke()
        })
        marker.disableLighting = true
        marker.emissiveColor = Color3.White()
        marker.emissiveTexture = marker.diffuseTexture
        const sh = s.plane(r.root, [0, 0.016, 0], 1.45, 1.45, a.id === id ? shadowMat : marker)
        sh.rotation.x = Math.PI / 2
      }
    }
    now += delta
    const start = performance.now()
    for (const a of f.actors) {
      const r = squad[a.id],
        p = a.pose
      r.root.position.set(p.x, 0, p.z)
      r.root.rotation.y = p.yaw
      r.animate(p, a.walk, a.stride, a.brake, now, a.id !== f.owner)
      players[a.id].set(p.x, 0, p.z)
    }
    animationMs = performance.now() - start
    const local = players[id]
    const shot = follow.frame(
      {
        player: local,
        participants: players,
        safeFraction,
        ball: f.ball,
        anticipation: me.charge >= 0 ? 0.55 : 0,
      },
      aspect,
      {
        ...settings,
        yaw: 90,
        height: settings.height + 0.74,
        smoothing: settings.smoothing * 1.25,
      },
      delta,
    )
    camera.fov = shot.fov
    camera.position.set(shot.x, shot.y, shot.z)
    camera.setTarget(
      target.set(
        shot.x + Math.sin(shot.yaw),
        shot.y - Math.tan(shot.pitch),
        shot.z + Math.cos(shot.yaw),
      ),
    )
    spot.material = s.mat('#ffe035')
    spot.position.set(local.x, 0.04, local.z)
    hint.setEnabled(!!f.indicator)
    if (f.indicator) hint.position.set(f.indicator.x, 0.035, f.indicator.z)
    const travel = f.owner < 0 ? 0.95 : 1.8
    ball.rotation.z +=
      Math.max(-0.55, Math.min(0.55, (f.ball.x - ball.position.x) * travel)) +
      delta * (f.owner < 0 ? 5 : 1.2)
    ball.rotation.x += Math.max(-0.55, Math.min(0.55, (ball.position.z - f.ball.z) * travel))
    ball.position.set(f.ball.x, f.ball.y, f.ball.z)
    ballShadow.position.set(f.ball.x, 0.019, f.ball.z)
    ballShadow.visibility = 0.78
    scene.render()
    drawCalls =
      engine._drawCalls.current >= counter
        ? engine._drawCalls.current - counter
        : engine._drawCalls.current
    const vp = camera.viewport.toGlobal(canvas.clientWidth, canvas.clientHeight)
    for (let i = 0; i < players.length; i++) {
      head.set(players[i].x, 2.04 + f.actors[i].pose.jump, players[i].z)
      Vector3.ProjectToRef(
        head,
        Matrix.IdentityReadOnly,
        scene.getTransformMatrix(),
        vp,
        projected[i],
      )
    }
    return projected
  }
  function mode(play: boolean) {
    if (!play) clearMatch()
    playing = play
    if (play && !world) world = court(s)
    world?.root.setEnabled(play)
    spot.setEnabled(play)
    scene.clearColor = play ? new Color4(0.97, 0.72, 0.57, 1) : new Color4(0, 0, 0, 0)
    scene.fogMode = play ? Scene.FOGMODE_LINEAR : Scene.FOGMODE_NONE
    scene.fogColor = new Color3(1, 0.72, 0.58)
    scene.fogStart = 19
    scene.fogEnd = 52
    edge.setEnabled(!play)
    sky.intensity = play ? 1.09 : 0.92
    sun.intensity = play ? 0.71 : 1.04
    follow.reset()
    anticipation = 0
    ballShadow.setEnabled(play)
    if (play) rig.root.rotation.y = -Math.PI / 2
  }
  function draw(game: Training, delta: number) {
    now += delta
    const state = game.state,
      b = game.ball,
      p = game.player
    const { stride } = state
    const root = rig.root
    if (!playing) {
      camera.fov = canvas.clientHeight < 330 ? 0.56 : 0.52
      camera.position.set(0, 1.13, -6.27)
      camera.setTarget(target.set(0, 0.845, 0))
      root.position.set(0, 0, 0)
      root.rotation.y = -0.23
      rig.preview(now)
      ball.position.set(
        (-0.414 * p.hand * p.width * p.height) / 183 + 0.074,
        (1.173 * p.height) / 183 + 0.005 * Math.sin(now * 2.3),
        -0.395 + 0.066 * p.hand,
      )
      shadow.position.set(0, 0.006, 0)
      shadow.scaling.set(1.33, 1.4, 1)
    } else {
      const pose = playerPose(game)
      const { x, z, ball: at } = pose
      const airborne = b.state === 'flight' && b.age >= 0
      const strength =
        b.state === 'charging'
          ? clamp((b.time / game.releaseTime) * 1.75, 0, 1)
          : b.state === 'flight'
            ? clamp((b.returnAt - b.age - 0.55) * 2, 0, 1)
            : 0
      anticipation +=
        (strength - anticipation) * (1 - Math.exp(-delta * (strength > anticipation ? 11 : 5)))
      const shot = follow.frame(
        {
          player: { x, y: 0, z },
          anticipation,
          ball: airborne && !b.scored && b.age < b.returnAt - 0.8 && at.y > 2.7 ? at : undefined,
        },
        aspect,
        settings,
        delta,
      )
      camera.fov = shot.fov
      camera.position.set(shot.x, shot.y, shot.z)
      camera.setTarget(
        target.set(
          shot.x + Math.sin(shot.yaw),
          shot.y - Math.tan(shot.pitch),
          shot.z + Math.cos(shot.yaw),
        ),
      )
      if (world) {
        const stretch = state.netTime / 0.32
        world.mesh.scaling.y = 1 + 0.38 * stretch * Math.sin(Math.PI * stretch)
        world.mesh.scaling.x = world.mesh.scaling.z =
          1 - 0.18 * stretch * Math.sin(Math.PI * stretch)
      }
      root.position.set(x, 0, z)
      root.rotation.y = pose.yaw
      rig.animate(pose, state.intensity, stride, state.brake, now, airborne)
      shadow.position.set(x + 0.09, 0.011, z + 0.07)
      shadow.scaling.set(1.3, 1, 1)
      spot.position.set(x, 0.02, z)
      ball.position.set(at.x, at.y, at.z)
      ball.rotation.z += delta * (airborne ? 7 : 2)
      ballShadow.position.set(at.x, 0.015, at.z)
      ballShadow.visibility = clamp(1.1 - at.y * 0.3, 0.12, 0.95)
    }
    scene.render()
    clearScore = false
    if (playing && b.state === 'flight' && b.pos.y > 3.1) {
      const screen = Vector3.Project(
        ball.position,
        Matrix.IdentityReadOnly,
        scene.getTransformMatrix(),
        camera.viewport.toGlobal(canvas.clientWidth, canvas.clientHeight),
      )
      clearScore =
        screen.y < Math.max(74, canvas.clientHeight * 0.16) &&
        Math.abs(screen.x - canvas.clientWidth / 2) < Math.max(70, canvas.clientWidth * 0.09)
    }
    if (playing && b.state === 'charging') {
      const { x, z } = root.position
      const v = Vector3.Project(
        new Vector3(x, 1.38, z),
        Matrix.IdentityReadOnly,
        scene.getTransformMatrix(),
        camera.viewport.toGlobal(canvas.clientWidth, canvas.clientHeight),
      )
      return { x: v.x, y: v.y }
    }
  }
  resize()
  return {
    engine,
    settings,
    match,
    animation: () => animationMs,
    drawCalls: () => drawCalls,
    clearScore: () => clearScore,
    yaw: () => (settings.yaw * Math.PI) / 180,
    scene,
    setFade(value: number) {
      if (value !== fade && squad.length) clearMatch()
      fade = value
    },
    setBudget(mp: number) {
      budget = mp
      resize()
    },
    select,
    mode,
    draw,
    resize,
    ready: () => scene.whenReadyAsync(),
  }
}
