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
      ctx.fillStyle = '#414654'
      ctx.fillRect(-8, -8, 16, 16)
      ctx.fillStyle = '#38627a'
      ctx.fillRect(-5.5, -7.5, 11, 15)
      const angle = Math.asin(c.corner / c.arc)
      const arc = () => {
        ctx.beginPath()
        ctx.moveTo(5.5, -c.corner)
        ctx.arc(c.rim.x, 0, c.arc, Math.PI + angle, Math.PI - angle, true)
        ctx.lineTo(5.5, c.corner)
      }
      arc()
      ctx.fillStyle = '#46788a'
      ctx.fill()
      ctx.fillStyle = '#cc5a37'
      ctx.fillRect(-0.3, -2.45, 5.8, 4.9)
      for (let i = 0; i < 130000; i++) {
        ctx.fillStyle = rnd() > 0.5 ? '#ffffff19' : '#00000023'
        ctx.fillRect(rnd() * 16 - 8, rnd() * 16 - 8, rnd() * 0.029, 0.017)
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
      ctx.fillText('STREETBALL  3V3', -128, -736)
    },
    false,
  )
  s.plane(root, [0, 0, 0], 16, 16, ground).rotation.x = Math.PI / 2
  s.box(root, [0, -0.12, 0], [90, 0.2, 90], '#4b4959')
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
  const net = (i: number, j: number): XYZ => [
    r.x + Math.cos((i * Math.PI) / 6) * (0.226 - 0.042 * j),
    r.y - 0.176 * j,
    Math.sin((i * Math.PI) / 6) * (0.226 - 0.042 * j),
  ]
  for (let i = 0; i < 12; i++)
    for (const d of [-1, 1])
      for (let j = 0; j < 2; j++) s.bar(root, net(i, j), net(i + d, j + 1), 0.009, paint)
  s.ring(root, [r.x, r.y - 0.352, 0], 0.284, 0.009, paint)
  const wire = s.ink('mesh', 1024, 256, (ctx) => {
    ctx.strokeStyle = '#242938aa'
    ctx.lineWidth = 1.6
    for (let x = -256; x < 1280; x += 16)
      for (const d of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x + d * 160, 256)
        ctx.stroke()
      }
  })
  for (let j = 0; j < 3; j++) {
    const fence = s.group(root, j === 0 ? [0, 0, 8.35] : [j === 1 ? -7.7 : 7.7, 0, 0])
    fence.rotation.y = j === 0 ? 0 : j === 1 ? -Math.PI / 2 : Math.PI / 2
    s.plane(fence, [0, 1.8, 0], 17, 3.6, wire)
    for (let i = -8; i <= 8; i += 2) s.box(fence, [i, 1.8, 0], [0.062, 3.65, 0.062], steel)
    for (const y of [0.12, 2.25, 3.6]) s.box(fence, [0, y, 0], [17, 0.055, 0.062], steel)
  }
  const ad = s.ink(
    'mural',
    1024,
    192,
    (ctx) => {
      ctx.fillStyle = '#18191d'
      ctx.fillRect(0, 0, 1024, 192)
      ctx.font = 'italic 900 142px "Barlow Condensed"'
      ctx.fillStyle = '#ffcf21'
      ctx.fillText('///', 36, 145)
      ctx.fillStyle = '#faf8f3'
      ctx.fillText('URBAN STREET', 203, 145)
    },
    false,
  )
  s.plane(root, [-1.4, 1.19, 8.24], 4.4, 0.83, ad)
  for (const sign of [-1, 1]) {
    const x = sign * 5.45
    s.box(root, [x, 0.45, 7.97], [3, 0.11, 0.45], '#ae683e')
    for (const d of [-1, 1]) s.box(root, [x + d, 0.21, 7.97], [0.12, 0.42, 0.45], steel)
    s.box(root, [x, 3.05, 8.47], [0.1, 6.1, 0.1], steel)
    s.box(root, [x, 6.08, 8.44], [1.27, 0.51, 0.21], steel)
    for (let i = -2; i <= 2; i++)
      s.box(root, [x + i * 0.24, 6.08, 8.31], [0.193, 0.383, 0.059], paint)
  }
  const brick = ['#9c6160', '#a87865', '#5b6277', '#7d5360', '#58516a']
  for (let j = 0; j < 2; j++)
    for (let i = -9; i <= 9; i++) {
      const h = 4 + rnd() * 6 + j * 6,
        z = 14 + j * 8 + rnd() * 2,
        x = i * 3.65
      const wall = s.ink(
        'block' + i + ',' + j,
        128,
        384,
        (ctx) => {
          ctx.fillStyle = brick[Math.floor(rnd() * brick.length)]
          ctx.fillRect(0, 0, 128, 384)
          for (let y = 18; y < 384; y += 38) {
            ctx.fillStyle = '#39314355'
            ctx.fillRect(0, y - 6, 128, 3)
            for (let k = 9; k < 128; k += 24) {
              ctx.fillStyle = rnd() < 0.18 ? '#fbc78d' : '#3e4056'
              ctx.fillRect(k, y, 14, 24)
              ctx.fillStyle = '#2e314766'
              ctx.fillRect(k, y + 9, 14, 2)
            }
          }
        },
        false,
      )
      s.box(root, [x, h / 2, z], [3.59, h, 4], brick[i % 2 === 0 ? 0 : 3])
      s.plane(root, [x, h / 2, z - 2.01], 3.6, h, wall)
      s.box(root, [x, h, z], [3.74, 0.22, 4.14], steel)
      if (i % 4 === 0) {
        s.cyl(root, [x, h + 1.23, z], 1.9, 1.58, 1.58, '#6d4340')
        s.cyl(root, [x, h + 2.42, z], 0.55, 0.05, 1.92, steel)
      }
    }
  // Batch static geometry by material, preserving individual transparent surfaces.
  const groups = new Map<string, Mesh[]>()
  for (const m of root.getChildMeshes()) {
    if (m instanceof Mesh && m.material && !m.material.needAlphaBlending()) {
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
  return root
}
