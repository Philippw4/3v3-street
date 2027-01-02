import { Quaternion } from '@babylonjs/core/Maths/math.vector'
import type { playerPose } from '../game/simulation/pose'
import { Shapes, Vector3, type TransformNode } from './shapes'
import type { Player } from '../game/characters/roster'
import { tuning } from '../config/game'
const black = '#12131a',
  cloth = '#242631',
  white = '#eff1f2'
export function basketball(s: Shapes) {
  const ball = s.group()
  const d = tuning.radius * 2
  s.orb(ball, [0, 0, 0], [d, d, d], '#f36616', 12)
  const rubber = '#301b17'
  s.ring(ball, [0, 0, 0], d, 0.005, rubber)
  s.ring(ball, [0, 0, 0], d, 0.005, rubber).rotation.z = Math.PI / 2
  for (const sign of [-1, 1]) {
    const seam = s.ring(ball, [0, 0, sign * 0.074], 0.189, 0.005, rubber)
    seam.rotation.x = Math.PI / 2
  }
  s.batchJoint(ball)
  ball.rotation.set(0.37, 0.45, -0.58)
  return ball
}
function head(s: Shapes, root: TransformNode, p: Player) {
  const h = s.group(root, [0, 1.58, -0.025])
  const { skin, hair, color } = p
  s.loft(h, skin, [
    [0, 0.106, 0.114, -0.056],
    [0.034, 0.161, 0.173, -0.027],
    [0.115, 0.205, 0.211],
    [0.19, 0.196, 0.21],
    [0.231, 0.12, 0.14],
  ])
  for (const i of [-1, 1]) {
    s.orb(h, [i * 0.098, 0.105, 0], [0.039, 0.065, 0.037], skin)
    s.box(h, [i * 0.042, 0.11, -0.101], [0.046, 0.012, 0.008], '#fff4e4').rotation.z = i * 0.1
    s.box(h, [i * 0.037, 0.11, -0.106], [0.013, 0.014, 0.006], black)
    s.box(h, [i * 0.043, 0.128, -0.105], [0.058, 0.014, 0.01], hair).rotation.z = i * 0.21
  }
  s.loft(
    h,
    skin,
    [
      [0.068, 0.037, 0.03, -0.107],
      [0.08, 0.031, 0.042, -0.11],
      [0.127, 0.016, 0.018, -0.097],
    ],
    6,
  )
  s.box(h, [0, 0.04, -0.111], [0.057, 0.006, 0.007], '#613629')
  s.orb(h, [0, 0.185, 0.009], [0.219, 0.133, 0.237], hair, 5)
  s.orb(h, [0, 0.142, 0.065], [0.203, 0.163, 0.119], hair)
  if (p.name === 'Tim')
    s.loft(h, hair, [
      [-0.008, 0.123, 0.119, -0.057],
      [0.022, 0.172, 0.158, -0.037],
      [0.035, 0.172, 0.158, -0.037],
    ])
  if (p.name !== 'Tim') {
    const curls = p.name === 'Sam' || p.name === 'Wolfgang'
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4,
        r = Math.sqrt(i / 11) * 0.097
      const lock = s.orb(
        h,
        [r * Math.cos(a), 0.242 - r * 0.38, r * Math.sin(a) - 0.008],
        [0.087, curls ? 0.112 : 0.066, 0.106],
        hair,
        3,
      )
      lock.rotation.z = i * 0.46
    }
  }
  if (p.name !== 'Paul') {
    const band = s.cyl(h, [0, 0.163, -0.001], 0.032, 0.23, 0.227, color, 14)
    band.scaling.z = 1.09
    s.box(h, [0, 0.163, -0.117], [0.023, 0.014, 0.004], black).rotation.z = 0.22
  }
  return h
}
export function avatar(s: Shapes, p: Player) {
  const root = s.group(),
    body = s.group(root),
    hips = s.group(root)
  const { color, skin, width } = p
  root.scaling.setAll(p.height / 183)
  body.scaling.x = hips.scaling.x = width
  const face = head(s, body, p)
  face.scaling.x = 1 / width
  s.cyl(body, [0, 1.555, 0], 0.18, 0.117, 0.164, skin)
  s.loft(
    body,
    cloth,
    [
      [0.891, 0.41, 0.275],
      [1, 0.356, 0.249],
      [1.13, 0.37, 0.24],
      [1.39, 0.484, 0.304],
      [1.486, 0.446, 0.238],
      [1.527, 0.232, 0.194],
    ],
    12,
  )
  s.loft(body, black, [
    [0.923, 0.414, 0.28],
    [0.98, 0.389, 0.262],
    [1.01, 0.36, 0.25],
  ])
  s.loft(body, color, [
    [0.958, 0.4, 0.279],
    [0.976, 0.39, 0.27],
  ])
  const collar = s.ring(body, [0, 1.515, -0.019], 0.19, 0.018, color)
  collar.rotation.x = -0.48
  const print = s.ink('jersey' + p.name + color, 512, 512, (ctx) => {
    ctx.textAlign = 'center'
    ctx.fillStyle = white
    ctx.font = 'italic 900 78px "Barlow Condensed"'
    ctx.fillText('STREETBALL', 256, 107)
    ctx.fillStyle = color
    ctx.font = 'italic 900 347px "Barlow Condensed"'
    ctx.fillText(p.number, 246, 403)
    ctx.fillRect(196, 439, 120, 9)
  })
  for (const sign of [-1, 1]) {
    const front = s.plane(body, [0, 1.285, sign * 0.143], 0.301, 0.319, print)
    front.rotation.y = sign > 0 ? Math.PI : 0
    front.rotation.x = sign * 0.11
  }
  for (const sign of [-1, 1]) {
    s.box(body, [sign * 0.198, 1.18, 0.028], [0.021, 0.344, 0.057], color).rotation.z = -sign * 0.13
    s.box(body, [sign * 0.184, 1.18, 0.071], [0.01, 0.346, 0.012], white).rotation.z = -sign * 0.13
  }
  const limbs = [-1, 1].map((i) => {
    const hip = s.group(hips, [i * 0.109, 0.946, 0])
    const knee = s.group(hip, [0, -0.441, 0])
    s.cyl(hip, [0, -0.285, 0], 0.32, 0.19, 0.132, skin)
    s.orb(knee, [0, 0, -0.005], [0.139, 0.152, 0.147], skin)
    s.loft(hip, black, [
      [-0.376, 0.224, 0.244],
      [-0.16, 0.22, 0.267],
      [-0.008, 0.205, 0.254],
    ])
    s.loft(hip, color, [
      [-0.374, 0.229, 0.249],
      [-0.35, 0.229, 0.249],
    ])
    s.box(hip, [i * 0.11, -0.172, 0], [0.021, 0.336, 0.066], color)
    s.box(hip, [i * 0.121, -0.172, 0], [0.005, 0.34, 0.02], cloth)
    s.loft(knee, i === 1 ? cloth : skin, [
      [-0.402, 0.079, 0.095],
      [-0.295, 0.09, 0.111, 0.008],
      [-0.132, 0.142, 0.153, 0.022],
      [0, 0.124, 0.134],
    ])
    if (i === 1) s.cyl(knee, [0, 0, 0], 0.163, 0.165, 0.161, cloth)
    s.cyl(knee, [0, -0.315, 0], 0.166, 0.122, 0.098, white)
    s.cyl(knee, [0, -0.26, 0], 0.018, 0.125, 0.124, black)
    const shoe = s.group(knee, [0, -0.505, 0])
    shoe.rotation.y = -i * 0.18
    s.loft(shoe, white, [
      [0, 0.135, 0.29, -0.06],
      [0.045, 0.144, 0.303, -0.059],
      [0.062, 0.137, 0.29, -0.057],
    ])
    s.loft(shoe, black, [
      [0.042, 0.14, 0.302, -0.058],
      [0.079, 0.138, 0.288, -0.056],
      [0.125, 0.134, 0.17, -0.005],
      [0.166, 0.125, 0.148],
    ])
    s.box(shoe, [0, 0.059, -0.141], [0.124, 0.039, 0.096], color)
    s.box(shoe, [0, 0.136, 0.013], [0.126, 0.028, 0.132], color)
    for (let j = 0; j < 3; j++)
      s.box(shoe, [0, 0.096 + j * 0.013, -0.118 + j * 0.018], [0.081, 0.008, 0.016], white)
    s.box(shoe, [i * 0.064, 0.071, -0.034], [0.012, 0.028, 0.124], color).rotation.x = 0.21
    s.box(shoe, [0, 0.113, 0.072], [0.074, 0.042, 0.018], white)
    const arm = s.group(body, [i * 0.231, 1.425, 0])
    const elbow = s.group(arm, [0, -0.317, 0])
    const sleeve = i === p.hand
    s.orb(arm, [0, -0.014, 0], [0.169, 0.19, 0.18], skin)
    s.cyl(arm, [0, -0.186, 0], 0.268, 0.149, 0.103, skin)
    s.orb(arm, [0, -0.158, -0.009], [0.141, 0.208, 0.148], skin)
    s.orb(elbow, [0, 0, 0], [0.112, 0.119, 0.118], sleeve ? black : skin)
    s.loft(elbow, sleeve ? black : skin, [
      [-0.27, 0.078, 0.073],
      [-0.104, 0.126, 0.118],
      [0, 0.106, 0.106],
    ])
    if (sleeve) s.cyl(arm, [0, -0.253, 0], 0.113, 0.147, 0.117, black)
    s.cyl(elbow, [0, -0.235, 0], 0.047, 0.098, 0.094, color)
    s.orb(elbow, [0, -0.318, 0], [0.102, 0.154, 0.086], skin)
    s.orb(elbow, [-i * 0.044, -0.303, -0.027], [0.043, 0.076, 0.044], skin)
    const trim = s.ring(body, [i * 0.182, 1.378, 0], 0.265, 0.019, color)
    trim.rotation.z = Math.PI / 2 - i * 0.26
    trim.scaling.x = 1.12
    return { i, hip, knee, arm, elbow, shoe }
  })
  s.batchJoint(face)
  s.batchJoint(body)
  for (const { hip, knee, shoe, arm, elbow } of limbs) {
    for (const joint of [hip, knee, shoe, arm, elbow]) s.batchJoint(joint)
  }
  function preview(time: number) {
    hips.position.setAll(0)
    body.rotation.setAll(0)
    body.position.setAll(0)
    body.position.y = 0.006 * Math.sin(time * 2.3)
    face.rotation.set(-0.08, -0.29, 0)
    for (const { i, hip, knee, shoe, arm, elbow } of limbs) {
      shoe.rotation.set(0, -i * 0.18, 0)
      arm.rotationQuaternion = elbow.rotationQuaternion = null
      hip.position.y = 0.946
      const holds = i === -p.hand
      hip.rotation.set(i * 0.105 + 0.055, 0, i * 0.135)
      knee.rotation.x = -0.105
      arm.rotation.set(holds ? -0.04 : -0.21, 0, i * (holds ? 0.28 : 0.18))
      elbow.rotation.set(holds ? 1.77 : 0.34, 0, i * (holds ? 0.12 : -0.1))
    }
  }
  // Solve the two bone chain in unscaled skeleton coordinates. Hands
  // separate from the ball on the way down and catch it on the rise.
  const down = new Vector3(0, -1, 0)
  const target = new Vector3(),
    v = new Vector3(),
    axis = new Vector3(),
    pole = new Vector3()
  const lower = Quaternion.Identity(),
    inv = Quaternion.Identity()
  function animate(
    frame: ReturnType<typeof playerPose>,
    walk: number,
    stride: number,
    brake: number,
    time: number,
    flight: boolean,
  ) {
    const { jump, reach, bx, by, bz, foot, flex, lift } = frame
    const scale = p.height / 183
    const sway = Math.sin(stride)
    const strideWeight =
      walk *
      (1 - reach * (flight && !jump ? 0.5 : 1)) *
      (1 - Math.min(1, Math.abs(foot.split) * 2.1))
    const stance = Math.max(
      0.018,
      (0.067 + 0.052 * walk + 0.044 * brake + foot.sink) * (1 - reach) +
        flex +
        0.015 * Math.abs(sway) * strideWeight,
    )
    const lean =
      -(0.09 + walk * (0.21 / width) + 0.35 * foot.sink - 0.16 * brake) * (1 - reach) + 0.04 * lift
    const sn = Math.sin(lean),
      cs = Math.cos(lean)
    const shift = foot.shift + 0.027 * width * sway * strideWeight
    const rise = jump / scale - stance + 0.009 * Math.sin((time * 2.7) / width) * (1 - reach)
    hips.position.set(shift, rise, 0)
    body.position.set(shift, rise + 0.946 * (1 - cs), -0.946 * sn)
    body.rotation.x = lean
    body.rotation.z = -shift * 0.29 * (1 - reach)
    face.rotation.set(0.06 - lean + reach * 0.24, -0.6 * foot.open, 0.07 * foot.hand * (1 - reach))
    for (const { i, hip, knee, shoe, arm, elbow } of limbs) {
      // Solve a planted sole and a travelling foot with the actual thigh
      // and shin lengths. Split the stance before the ball crosses the legs.
      const swing = i * sway * strideWeight * (1 - 0.28 * brake)
      const stepLift =
        Math.max(0, -i * Math.cos(stride)) ** 1.5 * (0.12 + 0.065 * walk) * strideWeight +
        Math.max(0, i * foot.pivot) * 0.1
      const spread = i * (0.1 + foot.spread) * (1 - reach * 0.65) - shift * 0.45
      const toe = -0.39 * swing + i * foot.split + 0.085 * brake + 0.046 * i * (1 - reach)
      const legHeight = 0.946 - stance - stepLift
      const length = Math.min(0.9459, Math.hypot(toe, legHeight, spread))
      const thigh = 0.441,
        shin = 0.505
      const flexion = Math.acos(
        (length * length + thigh * thigh - shin * shin) / (2 * length * thigh),
      )
      const kneeBend = Math.acos(
        (length * length - thigh * thigh - shin * shin) / (2 * thigh * shin),
      )
      hip.rotation.x = flexion + Math.atan2(-toe, legHeight)
      hip.rotation.z = Math.atan2(spread, legHeight)
      knee.rotation.x = -kneeBend
      shoe.rotation.x = kneeBend - hip.rotation.x - 0.24 * lift - stepLift * 1.3
      shoe.rotation.z = -hip.rotation.z
      shoe.rotation.y = -i * 0.18 - 0.55 * foot.pivot
      hip.position.y = legHeight + stance
      const dominant = i === (lift > 0.1 && foot.hand ? Math.sign(foot.hand) : -p.hand)
      const control = Math.max(0, foot.hand * i)
      const grip = Math.max(0, Math.min(1, (by - 0.19) / 0.51))
      const touch = flight ? 0 : control * (1 - reach) * grip
      const oneHand = jump > 0.31 && lift > 0.4 && Math.abs(foot.hand) > 0.95
      const weight = touch + reach * (oneHand && !dominant ? 1 - lift * 0.82 : 1)
      const goalX = bx + i * 0.112 * (!foot.hand || !dominant ? 1 : 0) * reach - shift
      const goalY = Math.max(
        0.72 + rise,
        by + 0.14 * (1 - reach) - (dominant ? 0.12 : 0.035) * reach,
      )
      const y = goalY / scale - body.position.y,
        z = (bz + 0.055 * reach) / scale - body.position.z
      const roll = body.rotation.z
      const gx = goalX / (scale * width) + y * Math.sin(roll)
      const gy = (y * Math.cos(roll) - goalX * Math.sin(roll)) * cs + z * sn
      const gz = z * cs - y * sn
      target.set(
        i * (0.32 + 0.47 * foot.spread) * (1 - weight) + gx * weight,
        (0.96 + 0.14 * walk + 0.14 * brake) * (1 - weight) + gy * weight,
        (-0.22 + 0.39 * swing) * (1 - weight) + gz * weight,
      )
      target.subtractToRef(arm.position, v)
      const len = Math.min(0.633, v.length())
      v.normalize()
      pole.set(i * 0.42, -0.78, 1)
      v.scaleToRef(Vector3.Dot(pole, v), axis)
      pole
        .subtractInPlace(axis)
        .normalize()
        .scaleToRef(Math.sqrt(0.317 ** 2 - len ** 2 * 0.25), axis)
      v.scaleInPlace(len * 0.5)
      const q = (arm.rotationQuaternion ??= Quaternion.Identity())
      v.addToRef(axis, target)
      Quaternion.FromUnitVectorsToRef(down, target.normalize(), q)
      v.subtractToRef(axis, target)
      Quaternion.FromUnitVectorsToRef(down, target.normalize(), lower)
      const elbowQ = (elbow.rotationQuaternion ??= Quaternion.Identity())
      q.conjugateToRef(inv)
      inv.multiplyToRef(lower, elbowQ)
    }
  }
  return { root, hips, body, preview, animate }
}
