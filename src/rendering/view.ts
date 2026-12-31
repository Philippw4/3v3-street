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
import { avatar, basketball } from './player'
import { court } from './court'
import { clamp } from '../config/game'
import type { Training } from '../game/simulation/training'
import type { Player } from '../game/characters/roster'

export function createView(canvas: HTMLCanvasElement) {
  const engine = new Engine(canvas, true, {
    alpha: true,
    stencil: false,
    preserveDrawingBuffer: false,
  })
  const scene = new Scene(engine)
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
  const spot = s.ring(shadow.parent as TransformNode, [0, 0.012, 0], 0.95, 0.024, '#ffd12a')
  const follow = new BroadcastCamera()
  const settings = { ...broadcast }
  const ballShadow = s.plane(shadow.parent as TransformNode, [0, 0.02, 0], 0.49, 0.37, shadowMat)
  ballShadow.rotation.x = Math.PI / 2
  ballShadow.setEnabled(false)
  const target = new Vector3()
  let budget = 1.5
  let clearScore = false
  let rig: ReturnType<typeof avatar>
  let aspect = 1,
    now = 0,
    playing = false,
    anticipation = 0
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    aspect = w / h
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
  function mode(play: boolean) {
    playing = play
    if (play && !world) world = court(s)
    world?.root.setEnabled(play)
    spot.setEnabled(play)
    scene.clearColor = play ? new Color4(0.97, 0.72, 0.57, 1) : new Color4(0, 0, 0, 0)
    scene.fogMode = play ? Scene.FOGMODE_LINEAR : Scene.FOGMODE_NONE
    scene.fogColor = new Color3(1, 0.72, 0.58)
    scene.fogStart = 19
    scene.fogEnd = 52
    edge.intensity = play ? 0.58 : 1.26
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
      camera.fov = 0.41
      camera.position.set(0, 1.13, -6.27)
      camera.setTarget(new Vector3(0, 0.965, 0))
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
    clearScore: () => clearScore,
    yaw: () => (settings.yaw * Math.PI) / 180,
    scene,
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
