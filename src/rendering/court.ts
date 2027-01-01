import { district } from './district'
import { court as c } from '../config/game'
import { Shapes, Mesh, type XYZ } from './shapes'
export function court(s: Shapes) {
  const root = s.group()
  let seed = 127
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const ground = s.ink(
    'asphalt',
    2048,
    2048,
    (ctx) => {
      ctx.scale(128, 128)
      ctx.translate(8, 8)
      ctx.fillStyle = '#343642'
      ctx.fillRect(-8, -8, 16, 16)
      ctx.fillStyle = '#264854'
      ctx.fillRect(-5.5, -7.5, 11, 15)
      const angle = Math.asin(c.corner / c.arc)
      const arc = () => {
        ctx.beginPath()
        ctx.moveTo(5.5, -c.corner)
        ctx.arc(c.rim.x, 0, c.arc, Math.PI + angle, Math.PI - angle, true)
        ctx.lineTo(5.5, c.corner)
      }
      arc()
      ctx.fillStyle = '#37686a'
      ctx.fill()
      ctx.fillStyle = '#b74e36'
      ctx.fillRect(-0.3, -2.45, 5.8, 4.9)
      const wash = ctx.createLinearGradient(-7, -3, 6, 6)
      wash.addColorStop(0, '#ffb06138')
      wash.addColorStop(0.55, '#2524400c')
      wash.addColorStop(1, '#0e19347a')
      ctx.fillStyle = wash
      ctx.fillRect(-8, -8, 16, 16)
      for (let i = 0; i < 210; i++) {
        const x = rnd() * 16 - 8,
          y = rnd() * 16 - 8
        ctx.fillStyle = i % 2 ? '#ffffff06' : '#0006220a'
        ctx.beginPath()
        ctx.ellipse(x, y, rnd() * 1.1, rnd() * 0.6, rnd() * 3, 0, Math.PI * 2)
        ctx.fill()
      }
      for (let i = 0; i < 470; i++) {
        const x = rnd() * 12 - 6,
          y = rnd() * 13 - 6.5
        ctx.strokeStyle = i % 2 ? '#ffffff13' : '#13152527'
        ctx.lineWidth = 0.004 + rnd() * 0.018
        ctx.beginPath()
        ctx.arc(x, y, rnd() * 0.5, rnd() * 4, 3 + rnd() * 0.45)
        ctx.stroke()
      }
      ctx.strokeStyle = '#fffcdf'
      ctx.lineWidth = 0.055
      arc()
      ctx.stroke()
      ctx.strokeRect(-5.5, -7.5, 11, 15)
      ctx.strokeRect(-0.3, -2.45, 5.8, 4.9)
      for (const [x, r, a] of [
        [-0.3, 1.8, 1],
        [c.rim.x, 1.25, 1],
        [-5.5, 1.8, -1],
      ]) {
        ctx.beginPath()
        ctx.arc(x, 0, r, Math.PI * 0.5 * a, Math.PI * 1.5 * a)
        ctx.stroke()
      }
      ctx.setLineDash([0.2, 0.18])
      ctx.beginPath()
      ctx.arc(-0.3, 0, 1.8, -Math.PI / 2, Math.PI / 2)
      ctx.stroke()
      ctx.setLineDash([])
      for (const sign of [-1, 1]) {
        for (const x of [1, 2.1, 3.2, 4.3]) {
          ctx.beginPath()
          ctx.moveTo(x, sign * 2.45)
          ctx.lineTo(x, sign * 2.62)
          ctx.stroke()
        }
      }
      ctx.fillStyle = '#ebfaff66'
      ctx.textAlign = 'center'
      ctx.scale(1 / 128, 1 / 128)
      ctx.font = 'italic 900 74px "Barlow Condensed"'
      ctx.fillText('STREETBALL  /  3V3', -142, -772)
      ctx.font = 'italic 900 47px "Barlow Condensed"'
      ctx.fillText('URBAN STREET', -136, 757)
      // Directional shadows from the back fence and basket support.
      ctx.save()
      ctx.transform(1, 0, -0.52, 1, 0, 0)
      ctx.fillStyle = '#14142e41'
      ctx.fillRect(-1800, -930, 3600, 13)
      for (let x = -1600; x < 1700; x += 256) ctx.fillRect(x, -1050, 10, 170)
      ctx.restore()
      ctx.fillStyle = '#10122c48'
      ctx.beginPath()
      ctx.moveTo(820, -23)
      ctx.lineTo(685, -374)
      ctx.lineTo(446, -374)
      ctx.lineTo(446, -360)
      ctx.lineTo(673, -356)
      ctx.lineTo(786, 20)
      ctx.fill()
      ctx.fillStyle = '#10122c24'
      ctx.fillRect(421, -485, 47, 234)
      // Grain is generated once. A single upload avoids thousands of state changes.
      const pixels = ctx.getImageData(0, 0, 2048, 2048)
      for (let i = 0; i < pixels.data.length; i += 4) {
        const noise = (rnd() - 0.5) * 24
        for (let j = 0; j < 3; j++) pixels.data[i + j] += noise
      }
      ctx.putImageData(pixels, 0, 0)
    },
    false,
  )
  s.plane(root, [0, 0, 0], 16, 16, ground).rotation.x = Math.PI / 2
  s.box(root, [0, -0.12, 0], [90, 0.2, 90], '#343640')
  const steel = '#262937',
    paint = '#fbf6dc',
    orange = '#ff5119'
  const { rim: r, board: b, boardSize: size } = c
  s.box(root, [6.27, 1.78, 0], [0.17, 3.56, 0.17], steel)
  s.box(root, [6.27, 0.83, 0], [0.39, 1.66, 0.39], '#20202b')
  s.box(root, [5.3, 3.54, 0], [2, 0.14, 0.15], steel)
  s.bar(root, [6.27, 2.4, 0], [4.4, 3.46, 0], 0.105, steel)
  const glass = s.mat('#badae8')
  glass.alpha = 0.52
  s.box(root, [b.x, b.y, 0], [size.x, size.y, size.z], glass)
  for (const [y, h, w, col] of [
    [b.y, size.y, size.z, paint],
    [3.275, 0.45, 0.59, orange],
  ] as const) {
    for (const i of [-1, 1]) {
      s.box(root, [b.x - 0.04, y + (i * h) / 2, 0], [0.05, 0.045, w], col)
      s.box(root, [b.x - 0.04, y, (i * w) / 2], [0.05, h, 0.045], col)
    }
  }
  s.box(root, [4.23, r.y, 0], [0.18, 0.05, 0.11], orange)
  s.ring(root, [r.x, r.y, 0], 2 * c.rimRadius, 2 * c.tube, orange)
  const mesh = s.group(root, [r.x, r.y, 0])
  const net = (i: number, j: number): XYZ => [
    Math.cos((i * Math.PI) / 6) * (0.226 - 0.042 * j),
    -0.176 * j,
    Math.sin((i * Math.PI) / 6) * (0.226 - 0.042 * j),
  ]
  for (let i = 0; i < 12; i++)
    for (const d of [-1, 1])
      for (let j = 0; j < 2; j++) s.bar(mesh, net(i, j), net(i + d, j + 1), 0.009, paint)
  s.ring(mesh, [0, -0.352, 0], 0.284, 0.009, paint)
  const wire = s.ink('mesh', 1024, 256, (ctx) => {
    ctx.strokeStyle = '#24293878'
    ctx.lineWidth = 1.3
    for (let x = -256; x < 1280; x += 21)
      for (const d of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x + d * 160, 256)
        ctx.stroke()
      }
  })
  for (let j = 0; j < 3; j++) {
    const fence = s.group(
      root,
      j === 0 ? [0, 0, 8.35] : [j === 1 ? 0 : 7.7, 0, j === 1 ? -8.35 : 0],
    )
    fence.rotation.y = j === 0 ? 0 : j === 1 ? Math.PI : Math.PI / 2
    s.plane(fence, [0, 1.8, 0], 17, 3.6, wire)
    for (let i = -8; i <= 8; i += 2) s.box(fence, [i, 1.8, 0], [0.062, 3.65, 0.062], steel)
    for (const y of [0.12, 2.25, 3.6]) s.box(fence, [0, y, 0], [17, 0.055, 0.062], steel)
  }
  const surroundings = s.group(root)
  surroundings.rotation.y = Math.PI / 2
  district(s, surroundings, rnd)
  surroundings.computeWorldMatrix(true)
  for (const z of [-0.61, 0.61]) {
    s.bar(root, [5.6, 3.54, 0], [4.4, 3.09, z], 0.05, steel)
    s.box(root, [4.38, 3.35, z], [0.06, 1, 0.04], steel)
  }
  for (const y of [0.22, 0.29, 1.45]) s.box(root, [6.27, y, 0], [0.4, 0.035, 0.4], orange)
  s.box(root, [6.27, 0.06, 0], [0.7, 0.12, 0.65], steel)
  // Batch static geometry by material, preserving individual transparent surfaces.
  const groups = new Map<string, Mesh[]>()
  for (const m of root.getChildMeshes()) {
    if (m.parent !== mesh && m instanceof Mesh && m.material && !m.material.needAlphaBlending()) {
      const list = groups.get(m.material.name) ?? []
      list.push(m)
      groups.set(m.material.name, list)
    }
  }
  for (const list of groups.values())
    if (list.length > 1) {
      const merged = Mesh.MergeMeshes(list, true, true)
      if (merged) merged.parent = root
    }
  const strings = Mesh.MergeMeshes(mesh.getChildMeshes() as Mesh[], true, true)!
  strings.parent = mesh
  strings.position.y = -r.y
  strings.position.x = -r.x
  return { root, mesh }
}
