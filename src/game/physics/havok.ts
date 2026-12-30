import type Havok from '@babylonjs/havok'
import { Scene } from '@babylonjs/core/scene'
import type { AbstractEngine } from '@babylonjs/core/Engines/abstractEngine'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { Vector3, Quaternion } from '@babylonjs/core/Maths/math.vector'
import '@babylonjs/core/Physics/joinedPhysicsEngineComponent'
import '@babylonjs/core/Physics/v2/physicsEngineComponent'
import { HavokPlugin } from '@babylonjs/core/Physics/v2/Plugins/havokPlugin'
import { PhysicsBody } from '@babylonjs/core/Physics/v2/physicsBody'
import { PhysicsMotionType } from '@babylonjs/core/Physics/v2/IPhysicsEnginePlugin'
import {
  PhysicsShapeSphere,
  PhysicsShapeBox,
  PhysicsShapeCapsule,
  type PhysicsShape,
} from '@babylonjs/core/Physics/v2/physicsShape'
import { court as c, dt, tuning as t, type V } from '../../config/game'
import type { BallPhysics } from './ball'
const vector = ({ x, y, z }: V) => new Vector3(x, y, z)
export class HavokBall implements BallPhysics {
  private scene: Scene
  private plugin: HavokPlugin
  private body?: PhysicsBody
  private fixed: PhysicsShape[] = []
  private sphere: PhysicsShapeSphere
  constructor(engine: AbstractEngine, hk: Awaited<ReturnType<typeof Havok>>) {
    // Never render this scene. The simulation owns the only physics clock.
    const scene = (this.scene = new Scene(engine))
    this.plugin = new HavokPlugin(true, hk)
    scene.enablePhysics(new Vector3(0, -t.gravity, 0), this.plugin)
    const solid = (shape: PhysicsShape) => {
      const body = new PhysicsBody(
        new TransformNode('collider', scene),
        PhysicsMotionType.STATIC,
        false,
        scene,
      )
      shape.material = { friction: 0.42, restitution: 0.7 }
      body.shape = shape
      this.fixed.push(shape)
    }
    solid(
      new PhysicsShapeBox(
        new Vector3(0, -0.1, 0),
        Quaternion.Identity(),
        new Vector3(60, 0.2, 60),
        scene,
      ),
    )
    solid(new PhysicsShapeBox(vector(c.board), Quaternion.Identity(), vector(c.boardSize), scene))
    const point = (i: number) =>
      vector(c.rim).add(
        new Vector3(Math.cos((i * Math.PI) / 12), 0, Math.sin((i * Math.PI) / 12)).scale(
          c.rimRadius,
        ),
      )
    for (let i = 0; i < 24; i++)
      solid(new PhysicsShapeCapsule(point(i), point(i + 1), c.tube, scene))
    this.sphere = new PhysicsShapeSphere(Vector3.Zero(), t.radius, scene)
    this.sphere.material = { friction: 0.4, restitution: 0.78 }
  }
  launch(position: V, velocity: V) {
    this.clear()
    const node = new TransformNode('ball', this.scene)
    node.position.copyFrom(vector(position))
    const body = (this.body = new PhysicsBody(node, PhysicsMotionType.DYNAMIC, false, this.scene))
    body.shape = this.sphere
    body.setMassProperties({ mass: 0.62 })
    body.setLinearDamping(0)
    body.setLinearVelocity(vector(velocity))
  }
  step() {
    if (!this.body) throw Error('Kein Ball im Flug')
    this.plugin.executeStep(dt, [this.body])
    const { x, y, z } = this.body.transformNode.position
    return { x, y, z }
  }
  clear() {
    this.body?.transformNode.dispose()
    this.body = undefined
  }
  dispose() {
    this.clear()
    this.sphere.dispose()
    for (const shape of this.fixed) shape.dispose()
    this.scene.dispose()
  }
}
