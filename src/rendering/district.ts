import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import type { Shapes, TransformNode } from './shapes'

// Two depth layers share one skyline and one brick atlas. No per-window meshes.
export function district(s: Shapes, root: TransformNode, random: () => number) {
  const dusk = s.ink(
    'dusk',
    2048,
    512,
    (g) => {
      const sky = g.createLinearGradient(0, 0, 0, 400)
      sky.addColorStop(0, '#4e5e91')
      sky.addColorStop(0.52, '#ee9394')
      sky.addColorStop(0.83, '#ffd688')
      sky.addColorStop(1, '#fc996b')
      g.fillStyle = sky
      g.fillRect(0, 0, 2048, 512)
      const glow = g.createRadialGradient(826, 318, 12, 826, 318, 246)
      glow.addColorStop(0, '#fff797')
      glow.addColorStop(1, '#ffc45000')
      g.fillStyle = glow
      g.fillRect(500, 0, 600, 512)
      g.fillStyle = '#fffee2'
      g.beginPath()
      g.arc(826, 318, 31, 0, Math.PI * 2)
      g.fill()
      for (let i = 0; i < 60; i++) {
        g.fillStyle = '#ffe3b535'
        g.fillRect(random() * 2048, random() * 280 + 43, random() * 162 + 18, random() * 6)
      }
      for (let j = 0; j < 3; j++) {
        for (let x = 0; x < 2048;) {
          const w = 14 + random() * 54
          const top = 247 + j * 61 + random() * 122 + (Math.abs(x - 826) < 82 ? 90 : 0)
          g.fillStyle = ['#c37c82', '#965e73', '#57435c'][j]
          g.fillRect(x, top, w, 512)
          g.fillRect(x + 5, top - 9, w * 0.52, 10)
          if (random() > 0.6) g.fillRect(x + 8, top - 34, 2, 34)
          g.fillStyle = '#ffe1a62a'
          g.fillRect(x, top, 4, 512)
          for (let y = top + 6; y < 488; y += 10)
            for (let k = x + 6; k < x + w - 5; k += 7) {
              if (random() > 0.75) g.fillRect(k, y, 4, 4)
            }
          x += w + random() * 5
        }
      }
    },
    false,
  )
  dusk.disableLighting = true
  dusk.emissiveColor = Color3.White()
  dusk.fogEnabled = false
  // Wrap the existing artwork around long baseline shots. Continue the
  // top sky colour over the apex without stretching the sunset or skyline.
  const backdrop = s.plane(root, [0, 0, 0], 1, 1, dusk)
  const data = new VertexData()
  const positions: number[] = [],
    uvs: number[] = [],
    indices: number[] = [],
    normals: number[] = []
  for (let i = 0; i <= 40; i++) {
    const u = i / 40,
      angle = u * 4 - 1.74
    const x = Math.sin(angle),
      z = Math.cos(angle)
    for (const [y, v] of [
      [-9.4, 0.001],
      [32.6, 0.994],
      [110, 0.994],
    ]) {
      positions.push(x * 42, y, z * 42)
      normals.push(-x, 0, -z)
      uvs.push(u, v)
    }
    if (i > 0)
      for (let k = i * 3 - 3; k < i * 3 - 1; k++) indices.push(k, k + 3, k + 4, k, k + 4, k + 1)
  }
  data.positions = positions
  data.normals = normals
  data.uvs = uvs
  data.indices = indices
  data.applyToMesh(backdrop)
  const bricks = s.ink(
    'brick',
    1024,
    512,
    (g) => {
      for (let i = 0; i < 4; i++) {
        const left = i * 256
        g.fillStyle = ['#80474b', '#935853', '#384359', '#995c48'][i]
        g.fillRect(left, 0, 256, 512)
        for (let y = 0; y < 512; y += 7)
          for (let x = 0; x < 256; x += 17) {
            g.fillStyle = random() > 0.5 ? '#fcc07c15' : '#301c291b'
            g.fillRect(left + x + (y % 2) * 8, y, 16, 6)
          }
        for (let y = 19; y < 500; y += 85) {
          g.fillStyle = '#372939'
          g.fillRect(left, y - 12, 256, 4)
          g.fillStyle = '#ffab733d'
          g.fillRect(left, y - 9, 256, 2)
          for (let x = left + 12; x < left + 240; x += 48) {
            g.fillStyle = '#382434'
            g.fillRect(x - 2, y - 2, 34, 59)
            g.fillStyle = random() > 0.72 ? '#f8b776' : '#25344a'
            g.fillRect(x, y, 30, 51)
            g.fillStyle = '#dca38844'
            g.fillRect(x, y, 30, random() * 21 + 6)
            g.fillStyle = '#242131'
            g.fillRect(x + 14, y, 2, 52)
            g.fillRect(x, y + 21, 30, 3)
            g.fillStyle = '#c08367'
            g.fillRect(x - 3, y + 52, 36, 3)
          }
        }
        if (i % 2 === 0)
          for (let y = 76; y < 500; y += 85) {
            g.fillStyle = '#211e2c'
            g.fillRect(left + 59, y, 131, 5)
            g.fillRect(left + 59, y - 24, 131, 3)
            for (let x = 60; x < 192; x += 7) g.fillRect(left + x, y - 24, 2, 25)
            g.save()
            g.translate(left + 100, y)
            g.rotate(0.48)
            g.fillRect(0, 0, 5, 96)
            g.fillRect(22, 0, 5, 96)
            for (let j = 0; j < 93; j += 7) g.fillRect(0, j, 26, 2)
            g.restore()
          }
      }
    },
    false,
  )
  // Independent facade UVs allow material batching after placement.
  const steel = '#292a40'
  for (let i = -6; i <= 6; i++) {
    const x = i * 6.4,
      z = 16 + random() * 4
    if (i === -1 || i === 0) continue
    const h = 5 + random() * 6
    s.box(root, [x, h / 2, z + 2.55], [6.36, h, 5], steel)
    const facade = s.plane(root, [x, h / 2, z], 6.36, h, bricks)
    const uv = facade.getVerticesData('uv')!
    for (let n = 0; n < uv.length; n += 2) uv[n] = (uv[n] * 0.996 + 0.002 + ((i + 8) % 4)) / 4
    facade.setVerticesData('uv', uv)
    s.box(root, [x, h, z + 2.46], [6.55, 0.21, 5.34], steel)
    for (const side of [-1, 1])
      s.box(root, [x + side * 3.1, h / 2, z - 0.04], [0.13, h, 0.15], steel)
    if (i % 2) {
      s.cyl(root, [x + 0.75, h + 1.6, z + 1], 2.1, 1.9, 1.9, '#583637')
      s.cyl(root, [x + 0.75, h + 2.88, z + 1], 0.54, 0.02, 2.1, steel)
      for (const side of [-1, 1])
        s.box(root, [x + 0.75 + side * 0.61, h + 0.42, z + 0.7], [0.12, 0.9, 0.13], steel)
    }
  }
  const mural = s.ink(
    'spray',
    1024,
    256,
    (g) => {
      g.fillStyle = '#172836'
      g.fillRect(0, 0, 1024, 256)
      for (let i = 0; i < 100; i++) {
        g.fillStyle = ['#285563', '#297f83', '#fc7149', '#fcac42'][i % 4]
        const x = random() * 1120 - 72,
          y = 28 + random() * 221
        g.beginPath()
        g.moveTo(x, y)
        g.lineTo(x + random() * 190, y - random() * 110)
        g.lineTo(x + random() * 104, y - 14)
        g.fill()
      }
      for (let i = 0; i < 380; i++) {
        g.fillStyle = i % 3 ? '#ffc068' : '#182436'
        g.fillRect(random() * 1024, random() * 256, random() * 6, random() * 7)
      }
      g.save()
      g.translate(512, 181)
      g.rotate(-0.048)
      g.transform(1, 0, -0.17, 1, 0, 0)
      g.font = 'italic 900 184px "Barlow Condensed"'
      g.textAlign = 'center'
      g.lineJoin = 'round'
      g.strokeStyle = '#101929'
      g.lineWidth = 28
      g.strokeText('RISE UP', 0, 8)
      g.strokeStyle = '#ff7049'
      g.lineWidth = 8
      g.strokeText('RISE UP', 0, 5)
      g.fillStyle = '#fff0c4'
      g.fillText('RISE UP', 0, 0)
      g.fillRect(-221, 19, 435, 7)
      g.restore()
      g.fillStyle = '#1518272a'
      for (let y = 0; y < 256; y += 16) {
        g.fillRect(0, y, 1024, 1)
        for (let x = y % 32; x < 1024; x += 44) g.fillRect(x, y, 1, 16)
      }
      for (let i = 0; i < 3200; i++)
        g.fillRect(random() * 1024, random() * 256, random() * 6, random() * 3)
    },
    false,
  )
  s.box(root, [-2.5, 1.05, 8.48], [8.2, 2.1, 0.17], steel)
  s.plane(root, [-2.5, 1.07, 8.26], 8, 2, mural)
  const lamp = s.mat('#fff4cd')
  lamp.emissiveColor = new Color3(1, 0.75, 0.38)
  for (const x of [-6.9, 5.75]) {
    s.box(root, [x, 2.57, 8.75], [0.12, 5.14, 0.12], steel)
    s.box(root, [x, 5.12, 8.39], [0.1, 0.1, 0.84], steel)
    s.box(root, [x, 5.12, 7.99], [1.45, 0.48, 0.21], steel)
    for (let k = -2; k <= 2; k++) s.box(root, [x + k * 0.255, 5.1, 7.875], [0.224, 0.3, 0.04], lamp)
    for (const z of [7.82, 8.03]) s.box(root, [x * 0.8, 0.47, z], [2.65, 0.085, 0.19], '#ac603b')
    for (const k of [-1, 1]) s.box(root, [x * 0.8 + k, 0.23, 7.92], [0.12, 0.46, 0.39], steel)
  }
}
