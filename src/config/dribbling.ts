export const moves = {
  hesitation: {
    name: 'Hesitation',
    cost: 3,
    duration: 0.38,
    load: 0.44,
    distance: 0.84,
    swap: false,
  },
  cross: { name: 'Crossover', cost: 4, duration: 0.35, load: 0.18, distance: 1.34, swap: true },
  legs: {
    name: 'Between the Legs',
    cost: 4,
    duration: 0.45,
    load: 0.24,
    distance: 0.82,
    swap: true,
  },
  behind: {
    name: 'Behind the Back',
    cost: 5,
    duration: 0.45,
    load: 0.26,
    distance: 1.29,
    swap: true,
  },
  stepback: { name: 'Stepback', cost: 5, duration: 0.41, load: 0.16, distance: 1.65, swap: false },
  spin: { name: 'Spin Move', cost: 7, duration: 0.57, load: 0.15, distance: 1.68, swap: false },
} as const
export type Trick = keyof typeof moves
export const gestureLimits = {
  ratio: 0.057,
  min: 19,
  max: 38,
  tapTolerance: 0.48,
  tapMs: 240,
  swipeMs: 570,
  circleMs: 950,
  straightness: 0.8,
  tangent: 0.49,
  minTurn: 5.25,
  samples: 192,
  minSpacing: 0.095,
  minPoints: 8,
  aspect: 0.5,
  closure: 0.48,
  innerRadius: 0.23,
  maxTurn: 7.4,
  coherence: 0.83,
}
export const commands = {
  KeyQ: ['cross', -1],
  KeyE: ['cross', 1],
  KeyR: ['legs', 1],
  KeyF: ['hesitation', 1],
  KeyX: ['stepback', 1],
  KeyZ: ['behind', -1],
  KeyC: ['behind', 1],
  KeyV: ['spin', -1],
  KeyB: ['spin', 1],
} as const
export const combo = {
  open: 0.24,
  recovery: 0.79,
  exitRate: 1.32,
  link: 0.36,
  sprintExit: 0.23,
  baseDrain: 18,
}

// Per-position animation and footwork tuning. Roster ratings stay independent.
export const styles = {
  PG: { pace: 1.03, carry: 1, sway: 1, drive: 1.09, burst: 0.16, cut: 1, transfer: 0.52 },
  SG: { pace: 1.11, carry: 0.94, sway: 1.14, drive: 1.23, burst: 0.22, cut: 1.05, transfer: 0.48 },
  SF: { pace: 1, carry: 1.02, sway: 0.96, drive: 1.06, burst: 0.14, cut: 1.09, transfer: 0.54 },
  PF: { pace: 0.97, carry: 1.04, sway: 0.88, drive: 1.13, burst: 0.19, cut: 0.98, transfer: 0.58 },
  C: { pace: 0.91, carry: 1.08, sway: 0.68, drive: 0.92, burst: 0.1, cut: 0.95, transfer: 0.61 },
}
