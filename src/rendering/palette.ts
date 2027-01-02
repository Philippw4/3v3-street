import type { Player } from '../game/characters/roster'

// Bake into the individual rig's vertex colors, never mutate shared roster or materials.
export function teamColors(p: Player, team: number, viewer: number, percent = 40) {
  if (team === viewer || !percent) return p
  const mix = (hex: string, w: number, dim = 1) => {
    const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
    const y = rgb[0] * 0.213 + rgb[1] * 0.715 + rgb[2] * 0.072
    return (
      '#' +
      rgb
        .map((c) =>
          Math.round((c + (y - c) * w) * dim)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')
    )
  }
  const w = percent / 100
  return {
    ...p,
    color: mix(p.color, w, 1 - 0.12 * w),
    hair: mix(p.hair, w),
    skin: mix(p.skin, w * 0.58),
  }
}
