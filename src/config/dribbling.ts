export const moves = {
  hesitation: { name: 'Hesitation', cost: 3, duration: 0.48, distance: 0.72, swap: false },
  cross: { name: 'Crossover', cost: 4, duration: 0.44, distance: 1.26, swap: true },
  legs: { name: 'Between the Legs', cost: 4, duration: 0.54, distance: 0.71, swap: true },
  behind: { name: 'Behind the Back', cost: 5, duration: 0.56, distance: 1.22, swap: true },
  stepback: { name: 'Stepback', cost: 5, duration: 0.52, distance: 1.54, swap: false },
  spin: { name: 'Spin Move', cost: 7, duration: 0.73, distance: 1.62, swap: false },
} as const
export type Trick = keyof typeof moves
export const gestureLimits = {
  ratio: 0.065,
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
export const combo = { open: 0.38, link: 0.36, sprintExit: 0.23, baseDrain: 18 }
