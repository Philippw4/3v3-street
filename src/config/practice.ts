import { broadcast } from '../rendering/camera'
import { clamp, practiceDefaults } from './game'

export const presets = {
  Close: {
    ...broadcast,
    height: 1.86,
    distance: 3.05,
    yaw: 87,
    pitch: 20,
    fov: 41,
    zoom: 1,
    tracking: 24,
    smoothing: 45,
    offsetX: 0.18,
  },
  Balanced: broadcast,
  Wide: {
    ...broadcast,
    height: 4.75,
    distance: 8.6,
    yaw: 90,
    pitch: 13.8,
    fov: 48,
    smoothing: 80,
    offsetX: 0,
  },
}
export const quality = { Low: 0.85, Medium: 1.5, High: 2.1, Ultra: 3 }
type Fields<T> = { [K in keyof T]: [string, number, number, number] }
export const cameraFields: Fields<typeof broadcast> = {
  height: ['Höhe · m', 1.15, 7, 0.01],
  distance: ['Abstand · m', 2.8, 13, 0.05],
  yaw: ['Horizontal · °', 70, 110, 0.1],
  pitch: ['Vertikal · °', -8, 38, 0.01],
  fov: ['Sichtfeld · °', 34, 52, 0.5],
  zoom: ['Zoom', 0.7, 1.25, 0.01],
  minZoom: ['Zoom min.', 0.7, 1, 0.01],
  maxZoom: ['Zoom max.', 1, 1.25, 0.01],
  tracking: ['Verfolgung · m/s', 4, 30, 0.5],
  smoothing: ['Glättung · ms', 20, 250, 5],
  offsetX: ['Ziel X · m', -2.5, 3, 0.01],
  offsetY: ['Ziel Y · m', -0.6, 1.6, 0.01],
}
export const playFields: Fields<typeof practiceDefaults> = {
  shotSpeed: ['Wurftempo ×', 0.7, 1.3, 0.01],
  speed: ['Tempo · m/s', 3.2, 5, 0.01],
  response: ['Beschleunigung', 12, 32, 1],
  braking: ['Bremsen', 18, 40, 1],
  turn: ['Drehung · °/s', 360, 900, 20],
  sprint: ['Sprintfaktor', 1.35, 1.65, 0.01],
  drain: ['Verbrauch ×', 0.7, 1.05, 0.01],
  regen: ['Erholung / s', 10, 22, 1],
  rhythm: ['Dribbeltempo ×', 0.85, 1.15, 0.01],
  bounce: ['Dribbelhöhe ×', 0.9, 1.1, 0.01],
  green: ['Grün ± Anteil', 0.06, 0.11, 0.005],
  arc: ['Bogen ×', 0.95, 1.05, 0.01],
}
function read<T extends Record<string, number>>(base: T, fields: Fields<T>, src: unknown) {
  const out = { ...base }
  if (src && typeof src === 'object')
    for (const key of Object.keys(base) as (keyof T)[]) {
      const n = (src as T)[key]
      const [, min, max] = fields[key]
      if (Number.isFinite(n)) out[key] = clamp(n, min, max) as T[keyof T]
    }
  return out
}
export function localProfile(raw: string) {
  let data
  try {
    data = JSON.parse(raw)
  } catch {
    data = null
  }
  const camera = read(broadcast, cameraFields, data?.camera)
  camera.zoom = clamp(camera.zoom, camera.minZoom, camera.maxZoom)
  const level =
    typeof data?.quality === 'string' && Object.hasOwn(quality, data.quality)
      ? (data.quality as keyof typeof quality)
      : 'Medium'
  return {
    fade: [0, 20, 40, 60, 80].includes(data?.fade) ? Number(data.fade) : 40,
    camera,
    practice: read(practiceDefaults, playFields, data?.practice),
    quality: level,
  }
}
