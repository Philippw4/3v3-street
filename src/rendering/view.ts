import { releasePoint } from '../game/rules/shots'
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
import { tuning, court as field } from '../config/game'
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
  let world: TransformNode | undefined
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
  let rig: ReturnType<typeof avatar>
  let aspect = 1,
    now = 0,
    playing = false,
    followX = 0,
    followZ = 0
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    aspect = w / h
    engine.setHardwareScalingLevel(
      1 / Math.min(devicePixelRatio, 1.6, Math.sqrt(2100000 / (w * h))),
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
    world?.setEnabled(play)
    spot.setEnabled(play)
    scene.clearColor = play ? new Color4(0.97, 0.72, 0.57, 1) : new Color4(0, 0, 0, 0)
    scene.fogMode = play ? Scene.FOGMODE_LINEAR : Scene.FOGMODE_NONE
    scene.fogColor = new Color3(1, 0.72, 0.58)
    scene.fogStart = 21
    scene.fogEnd = 45
    edge.intensity = play ? 0.58 : 1.26
    sun.intensity = play ? 0.71 : 1.04
    followX = tuning.spawn
    followZ = 0
    if (play) rig.root.rotation.y = -Math.PI / 2
  }
  function draw(game: Training, delta: number) {
    now += delta
    const state = game.state,
      b = game.ball,
      p = game.player
    const { x, z, stride, motion } = state
    const root = rig.root
    if (!playing) {
      camera.fov = 0.41
      camera.position.set(0, 1.13, -6.27)
      camera.setTarget(new Vector3(0, 0.965, 0))
      root.position.set(0, 0, 0)
      root.rotation.y = -0.23
      rig.pose(true, 0, 0, 0, now)
      ball.position.set(
        (-0.414 * p.hand * p.width * p.height) / 183 + 0.074,
        (1.173 * p.height) / 183 + 0.005 * Math.sin(now * 2.3),
        -0.395 + 0.066 * p.hand,
      )
      shadow.position.set(0, 0.006, 0)
      shadow.scaling.set(1.33, 1.4, 1)
    } else {
      const smooth = 1 - Math.exp(-delta * 4.8)
      followX += (x - followX) * smooth
      followZ += (z - followZ) * smooth
      const centerX = (followX + field.rim.x) * 0.5
      const centerZ = followZ * 0.54
      const span = Math.max(9.4, Math.abs(followX - field.rim.x) + 5.7)
      const dist = Math.max(10.9 + Math.abs(followZ) * 0.76, span / Math.min(2.4, aspect) / 0.64)
      camera.fov = 0.715
      camera.position.set(centerX - 0.7, dist * 0.615 + 1.12, centerZ - dist * 0.79)
      camera.setTarget(new Vector3(centerX, 1.28, centerZ))
      root.position.set(x, 0, z)
      const angle = Math.atan2(x - field.rim.x, z)
      root.rotation.y +=
        Math.atan2(Math.sin(angle - root.rotation.y), Math.cos(angle - root.rotation.y)) *
        Math.min(1, delta * 15)
      const lift =
        b.state === 'charging'
          ? Math.min(1, (b.time / p.release) * 1.38)
          : b.state === 'flight'
            ? Math.max(0, 1 - b.age * 3)
            : 0
      const moving = motion !== 'Idle'
      rig.pose(false, moving ? (motion === 'Sprint' ? 1 : 0.72) : 0, stride, lift, now)
      shadow.position.set(x, 0.011, z)
      shadow.scaling.set(1, 1, 1)
      spot.position.set(x, 0.02, z)
      if (b.state === 'flight') {
        ball.position.copyFromFloats(b.pos.x, b.pos.y, b.pos.z)
        ball.rotation.z += delta * 7
      } else {
        const hand = -p.hand * 0.41 * (1 - lift)
        const reach = 0.26 * (1 - lift)
        const start = releasePoint(state, p)
        const a = root.rotation.y
        const y = moving ? 0.14 + 0.9 * Math.abs(Math.cos(stride)) : 0.84
        ball.position.set(
          x + (start.x - x) * lift + hand * Math.cos(a) - reach * Math.sin(a),
          y * (1 - lift) + start.y * lift,
          z + (start.z - z) * lift - hand * Math.sin(a) - reach * Math.cos(a),
        )
      }
    }
    scene.render()
    if (playing && b.state === 'charging') {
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
  return { engine, select, mode, draw, resize, ready: () => scene.whenReadyAsync() }
}
