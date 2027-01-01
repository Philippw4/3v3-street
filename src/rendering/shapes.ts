import { Mesh } from '@babylonjs/core/Meshes/mesh'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder'
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder'
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder'
import { CreatePlane } from '@babylonjs/core/Meshes/Builders/planeBuilder'

import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { Scene } from '@babylonjs/core/scene'
export { Vector3, TransformNode, Mesh }
export type XYZ = [number, number, number]
type Paint = string | StandardMaterial
export class Shapes {
  private paints = new Map<string, StandardMaterial>()
  constructor(public scene: Scene) {}
  mat(p: Paint) {
    if (typeof p !== 'string') return p
    let m = this.paints.get(p)
    if (!m) {
      m = new StandardMaterial(p, this.scene)
      m.diffuseColor = Color3.FromHexString(p)
      m.specularColor = Color3.Black()
      this.paints.set(p, m)
    }
    return m
  }
  // A joint can move independently. Its opaque, solid-colour children
  // cannot, so bake those colours into a single joint-local vertex buffer.
  batchJoint(joint: TransformNode) {
    const parts = joint
      .getChildMeshes(true)
      .filter(
        (part): part is Mesh =>
          part instanceof Mesh &&
          part.material instanceof StandardMaterial &&
          !part.material.diffuseTexture &&
          part.material.alpha === 1,
      )
    if (parts.length < 2) return
    const paint = this.mat('#ffffff')
    for (const part of parts) {
      const color = (part.material as StandardMaterial).diffuseColor
      const count = part.getTotalVertices()
      const colors = new Float32Array(count * 4)
      for (let i = 0; i < count; i++) {
        colors[i * 4] = color.r
        colors[i * 4 + 1] = color.g
        colors[i * 4 + 2] = color.b
        colors[i * 4 + 3] = 1
      }
      part.setVerticesData('color', colors)
      if (!part.isVerticesDataPresent('uv')) part.setVerticesData('uv', new Float32Array(count * 2))
      part.material = paint
      part.parent = null
      part.computeWorldMatrix(true)
    }
    const combined = Mesh.MergeMeshes(parts, true, true)
    if (combined) {
      combined.parent = joint
      combined.isPickable = false
    } else for (const part of parts) part.parent = joint
  }
  ink(
    name: string,
    w: number,
    h: number,
    draw: (ctx: CanvasRenderingContext2D) => void,
    alpha = true,
  ) {
    const m = this.mat(name)
    if (m.diffuseTexture) return m
    const tex = new DynamicTexture(name, { width: w, height: h }, this.scene, true)
    const ctx = tex.getContext() as CanvasRenderingContext2D
    draw(ctx)
    tex.hasAlpha = alpha
    tex.update()
    m.diffuseTexture = tex
    m.diffuseColor = Color3.White()
    m.useAlphaFromDiffuseTexture = alpha
    return m
  }
  group(parent?: TransformNode, position: XYZ = [0, 0, 0]) {
    const g = new TransformNode('group', this.scene)
    g.parent = parent ?? null
    g.position.set(...position)
    return g
  }
  private add(m: Mesh, g: TransformNode, at: XYZ, p: Paint) {
    m.parent = g
    m.position.set(...at)
    m.material = this.mat(p)
    m.isPickable = false
    return m
  }
  box(g: TransformNode, at: XYZ, [width, height, depth]: XYZ, p: Paint) {
    return this.add(CreateBox('box', { width, height, depth }, this.scene), g, at, p)
  }
  plane(g: TransformNode, at: XYZ, width: number, height: number, p: Paint) {
    return this.add(CreatePlane('print', { width, height }, this.scene), g, at, p)
  }
  orb(g: TransformNode, at: XYZ, [diameterX, diameterY, diameterZ]: XYZ, p: Paint, segments = 4) {
    return this.add(
      CreateSphere('orb', { diameterX, diameterY, diameterZ, segments }, this.scene),
      g,
      at,
      p,
    )
  }
  cyl(
    g: TransformNode,
    at: XYZ,
    height: number,
    diameterTop: number,
    diameterBottom: number,
    p: Paint,
    tessellation = 10,
  ) {
    return this.add(
      CreateCylinder('taper', { height, diameterTop, diameterBottom, tessellation }, this.scene),
      g,
      at,
      p,
    )
  }
  ring(g: TransformNode, at: XYZ, diameter: number, thickness: number, p: Paint) {
    // Independent radial subdivisions keep thin seams and trim inexpensive.
    const n = diameter > 0.4 ? 32 : 18,
      sides = 5
    const positions: number[] = [],
      indices: number[] = [],
      normals: number[] = []
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n,
        c = Math.cos(a),
        s = Math.sin(a)
      for (let j = 0; j < sides; j++) {
        const b = (j * 2 * Math.PI) / sides,
          h = Math.cos(b),
          v = Math.sin(b),
          r = (diameter + thickness * h) / 2
        positions.push(c * r, (v * thickness) / 2, s * r)
        normals.push(c * h, v, s * h)
        const k = i * sides + j,
          l = i * sides + ((j + 1) % sides),
          u = (k + sides) % (n * sides),
          w = (l + sides) % (n * sides)
        indices.push(k, u, l, l, u, w)
      }
    }
    const data = new VertexData()
    data.positions = positions
    data.normals = normals
    data.indices = indices
    data.uvs = new Float32Array(n * sides * 2)
    const m = new Mesh('ring', this.scene)
    data.applyToMesh(m)
    return this.add(m, g, at, p)
  }
  bar(g: TransformNode, a: XYZ, b: XYZ, d: number, p: Paint) {
    const v = new Vector3(...b).subtract(new Vector3(...a))
    const m = this.cyl(g, [a[0] + v.x / 2, a[1] + v.y / 2, a[2] + v.z / 2], v.length(), d, d, p, 7)
    m.rotation.z = -Math.atan2(v.x, v.y)
    m.rotation.x = Math.atan2(v.z, Math.hypot(v.x, v.y))
    return m
  }
  // Elliptical sections, from bottom to top. Duplicate face normals for a cut, low-poly silhouette.
  loft(g: TransformNode, p: Paint, rows: [number, number, number, number?][], sides = 10) {
    const positions: number[] = [],
      indices: number[] = [],
      normals: number[] = []
    rows.forEach(([y, width, depth, z = 0], j) => {
      for (let i = 0; i < sides; i++) {
        const a = ((i + 0.5) * Math.PI * 2) / sides
        positions.push((Math.sin(a) * width) / 2, y, z - (Math.cos(a) * depth) / 2)
        const k = j * sides + i,
          l = j * sides + ((i + 1) % sides)
        if (j) indices.push(k - sides, l - sides, k, l - sides, l, k)
      }
    })
    const top = (rows.length - 1) * sides
    for (let i = 2; i < sides; i++) indices.push(0, i, i - 1, top, top + i - 1, top + i)
    VertexData.ComputeNormals(positions, indices, normals)
    const data = new VertexData()
    data.positions = positions
    data.indices = indices
    data.normals = normals
    const m = new Mesh('profile', this.scene)
    data.applyToMesh(m)
    m.convertToFlatShadedMesh()
    return this.add(m, g, [0, 0, 0], p)
  }
}
