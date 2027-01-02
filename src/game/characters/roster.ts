import type { styles } from '../../config/dribbling'
export const labels = [
  'Geschwindigkeit',
  'Dribbling',
  'Passen',
  'Mitteldistanz',
  'Dreier',
  'Korbleger',
  'Dunking',
  'Steals',
  'Blocks',
  'Rebounds',
] as const
type Stats = [number, number, number, number, number, number, number, number, number, number]
type Ability = { name: string; seconds: number; effects: Record<string, number> }
function skill(name: string, seconds = 0): Ability {
  return { name, seconds, effects: {} }
}
interface Profile {
  name: string
  title: string
  position: keyof typeof styles
  role: string
  color: string
  height: number
  build: string
  width: number
  hand: 1 | -1
  skin: string
  hair: string
  number: string
  stats: Stats
  release: number
  drain: number
  active: Ability[]
  passive: Ability[]
  ultimate: Ability
  trait?: string
}
export function ovr(stats: Stats) {
  return Math.round(stats.reduce((a, b) => a + b, 0) / stats.length)
}
export const roster = (
  [
    {
      name: 'Philipp',
      title: 'The Floor General',
      position: 'PG',
      role: 'Playmaking Slasher',
      color: '#ffd226',
      height: 183,
      build: 'Athletisch',
      width: 1,
      hand: 1,
      skin: '#cf8050',
      hair: '#301e1a',
      number: '01',
      stats: [90, 95, 100, 90, 80, 100, 65, 85, 70, 75],
      release: 0.7,
      drain: 18,
      active: [
        skill('Quick First Step', 5),
        skill('Eurostep Layup', 8),
        skill('Pull-up Jumper', 5),
        skill('Floater', 6),
        skill('Precision Pass', 7),
      ],
      passive: [skill('Floor General'), skill('Crafty Finisher')],
      ultimate: skill('Floor General Mode', 12),
    },
    {
      name: 'Wolfgang',
      title: 'The Flash',
      position: 'SG',
      role: 'Explosive Scorer',
      color: '#b989ff',
      height: 183,
      build: 'Schlank und athletisch',
      width: 0.92,
      hand: 1,
      skin: '#9c5339',
      hair: '#191425',
      number: '02',
      stats: [100, 100, 85, 85, 95, 90, 85, 80, 65, 70],
      release: 0.665,
      drain: 21,
      active: [
        skill('Lightning Crossover', 5),
        skill('Stepback Three', 6),
        skill('Skywalker Dunk', 10),
        skill('Chase-down Block', 8),
        skill('Explosive Rebound', 7),
      ],
      passive: [skill('Lightning Speed'), skill('Gravity Defier')],
      ultimate: skill('Flash Mode', 10),
    },
    {
      name: 'Paul',
      title: 'The Quick Trigger',
      position: 'SF',
      role: 'Midrange Specialist',
      color: '#35ecd2',
      height: 180,
      build: 'Kompakt und muskulös',
      width: 1.09,
      hand: -1,
      skin: '#edac78',
      hair: '#99532b',
      number: '03',
      stats: [85, 85, 85, 100, 100, 90, 75, 80, 75, 80],
      release: 0.56,
      drain: 17,
      trait: 'Sehr schnelle Wurfbewegung',
      active: [
        skill('Instant Release', 5),
        skill('Midrange Fadeaway', 7),
        skill('Side Step Jumper', 6),
        skill('Fake and Drive', 6),
        skill('Reverse Layup', 8),
      ],
      passive: [skill('Quick Trigger'), skill('Midrange Maestro')],
      ultimate: skill('Quickfire', 12),
    },
    {
      name: 'Sam',
      title: 'The Sky King',
      position: 'PF',
      role: 'Two-Way Athletic Finisher',
      color: '#ff9135',
      height: 195,
      build: 'Sehr schlank und athletisch',
      width: 0.86,
      hand: 1,
      skin: '#87422d',
      hair: '#19161a',
      number: '04',
      stats: [90, 75, 75, 70, 65, 90, 100, 90, 100, 95],
      release: 0.77,
      drain: 19,
      trait: 'Außergewöhnliche Sprungkraft',
      active: [
        skill('Posterizer', 10),
        skill('Air Assault', 8),
        skill('Sky Denial', 7),
        skill('Putback Slam', 8),
        skill('Passing Lane Hunter', 6),
      ],
      passive: [skill('Above the Rim'), skill('Quick Recovery')],
      ultimate: skill('Above the Rim', 12),
    },
    {
      name: 'Tim',
      title: 'The Fortress',
      position: 'C',
      role: 'Dominant Post Scorer',
      color: '#ff5d58',
      height: 195,
      build: 'Sehr kräftig und massiv',
      width: 1.22,
      hand: 1,
      skin: '#b26a45',
      hair: '#201a19',
      number: '05',
      stats: [70, 70, 80, 90, 75, 95, 95, 75, 100, 100],
      release: 0.805,
      drain: 23,
      trait: 'Turnaround Fadeaway und physische Dominanz',
      active: [
        skill('Signature Turnaround Fadeaway', 5),
        skill('Power Backdown', 6),
        skill('Power Slam', 8),
        skill('Paint Protector', 7),
        skill('Dominant Box Out', 6),
      ],
      passive: [skill('Iron Body'), skill('Post Master')],
      ultimate: skill('Fortress Mode', 12),
    },
  ] satisfies Profile[]
).map((p: Profile) => ({ ...p, ovr: ovr(p.stats) }))
export type Player = (typeof roster)[number]
