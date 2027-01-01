export const dt = 1 / 120
export const court = {
  length: 11,
  width: 15,
  rim: { x: 3.925, y: 3.05, z: 0 },
  rimRadius: 0.23,
  tube: 0.012,
  board: { x: 4.33, y: 3.425, z: 0 },
  boardSize: { x: 0.06, y: 1.05, z: 1.8 },
  arc: 6.75,
  corner: 6.6,
}
export const tempo = { run: 0.8, sprint: 0.85, move: 0.85, pass: 0.85 }
export const defense = {
  speed: 0.94,
  response: 1.42,
  range: 1.38,
  assist: 0.13,
  stop: 0.79,
  contact: 0.84,
  blockRadius: 0.3,
  stealRange: 1.12,
  stealWindow: 0.125,
}
export const tuning = {
  gravity: 9.81,
  radius: 0.12,
  stamina: 100,
  regen: 16,
  restart: 14,
  speed: 4.65 * tempo.run,
  sprint: (1.55 * tempo.sprint) / tempo.run,
  response: 16,
  braking: 26,
  reverse: 19,
  turnRate: (Math.PI * 10) / 3,
  deadzone: 0.08,
  sprintStart: 0.35,
  sprintStop: 0.25,
  dribble: [1.45, 2.05, 2.55],
  slight: 0.18,
  gather: 0.18,
  recover: 0.32,
  margin: 0.31,
  green: 0.085,
  meterMax: 1.25,
  returnDelay: 1.05,
  spawn: -3.35,
  close: 2.2,
}
export type V = { x: number; y: number; z: number }
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))

// Local practice overrides are never written back to the roster.
export const practiceDefaults = {
  speed: tuning.speed,
  response: tuning.response,
  braking: tuning.braking,
  turn: (tuning.turnRate * 180) / Math.PI,
  sprint: tuning.sprint,
  drain: 1,
  regen: tuning.regen,
  rhythm: 1,
  bounce: 1,
  shotSpeed: 1,
  green: tuning.green,
  arc: 1,
}
