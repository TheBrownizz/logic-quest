import type { SaveData } from '../game/progress'
import type { ClassDef } from './types'

/**
 * XP, levels, ranks and earned coins, derived from what the save already holds (spec 5.1, 5.2). Nothing here
 * is stored: the same save always gives the same numbers, a merge can't count anything twice, and repeating
 * something already achieved adds nothing. Only the high-water marks (rpg.xpFloor, rpg.earnedFloor) are kept,
 * so the numbers shown never go down (spec 5.9.3).
 */

/** XP per achievement (spec 5.1). */
export const XP = {
  room: 50,
  /** each extra star of a solved room: `optimal`, `noHints` */
  star: 45,
  /** a lesson done, by its end or by the skip quiz */
  lesson: 80,
  /** a knowledge card in the collection */
  knowledge: 5,
  /** each mock-exam attempt with at least EXAM_PASS, up to EXAM_PASS_MAX attempts */
  examPass: 20,
  /** the best mock-exam score is worth this many XP per point */
  examPerPoint: 2,
} as const
export const EXAM_PASS = 60
export const EXAM_PASS_MAX = 5
/**
 * A stage's best run is worth ⌊bestRun / RUN_XP_DIVISOR⌋ XP: up to 400 a stage (a perfect run of run.ts scores
 * 4000). Ruling R1: XP reflects learning, so runs stay under a quarter of an all-stars game (about 22%); rooms,
 * stars and lessons carry the level targets (all stars about 27, no stars 16–18). See tests/rpg/derive.test.ts.
 */
export const RUN_XP_DIVISOR = 10
/** The most a stage's run can give (spec: up to 400), whatever score is stored. */
export const RUN_XP_MAX = 400
/**
 * The largest high-water marks a save may carry (review I-2): a perfect game shows about 15300 XP and 3000 coins,
 * so these are more than twice that (tests/rpg/derive.test.ts checks it on the real content). A larger stored
 * value, tampered or corrupt, is clamped on load, so it can't spread through merges.
 */
export const MAX_XP_FLOOR = 40000
export const MAX_EARNED_FLOOR = 8000

/** Coins per achievement (spec 5.2). */
export const COIN = {
  room: 5,
  star: 3,
  lesson: 10,
  /** the best mock-exam score is worth ⌊best / examDivisor⌋ coins */
  examDivisor: 10,
  /**
   * Each new level n pays perLevel·n. Calibrated (spec 5.2: about half a tower after stages 1–4, a tower being
   * about 1500): at 25·n the level bonus alone (level 11 after stages 1–4) would pay 1625, more than a tower.
   */
  perLevel: 5,
} as const

export interface XpBreakdown { rooms: number; stars: number; lessons: number; knowledge: number; runs: number; examBest: number; examPasses: number; total: number }
export interface CoinBreakdown { rooms: number; stars: number; lessons: number; exam: number; levels: number; total: number }

/** Cumulative XP to reach level n (n ≥ 2); level 1 is where everyone starts. */
export const xpFor = (n: number): number => Math.round(100 * n ** 1.5)

/** XP beyond this is treated as this (levelFor stays exact and instant for any input, NaN and Infinity included). */
const XP_CEIL = 1e12

/** The level for `xp`: closed form, then at most a step or two of correction for rounding (review I-2). */
export function levelFor(xp: number): number {
  const x = Number.isNaN(xp) ? 0 : Math.min(Math.max(xp, 0), XP_CEIL)
  let n = Math.max(1, Math.floor((x / 100) ** (2 / 3)))
  while (n > 1 && xpFor(n) > x) n--
  while (xpFor(n + 1) <= x) n++
  return n
}

export type RankId = 'intern' | 'junior' | 'engineer' | 'senior' | 'principal' | 'fellow'
export interface Rank { id: RankId; from: number }
export const RANKS: Rank[] = [
  { id: 'intern', from: 1 }, { id: 'junior', from: 5 }, { id: 'engineer', from: 10 },
  { id: 'senior', from: 20 }, { id: 'principal', from: 35 }, { id: 'fellow', from: 50 },
]
export const rankFor = (level: number): Rank => [...RANKS].reverse().find(r => level >= r.from) ?? RANKS[0]

/** "מהנדס בכיר", or with the class's noun ("חוקר בכיר"). */
export function rankTitle(rank: Rank, cls?: Pick<ClassDef, 'rankTitle'>): string {
  const noun = cls?.rankTitle ?? 'מהנדס'
  switch (rank.id) {
    case 'intern': return 'מתלמד'
    case 'junior': return `${noun} צעיר`
    case 'engineer': return noun
    case 'senior': return `${noun} בכיר`
    case 'principal': return `${noun} ראשי`
    case 'fellow': return 'עמית'
  }
}

interface Counts { rooms: number; stars: number; lessons: number; knowledge: number; examBest: number; examPasses: number; runXp: number }
function counts(s: SaveData): Counts {
  let rooms = 0, stars = 0
  for (const r of Object.values(s.rooms)) if (r.solved) { rooms++; stars += (r.optimal ? 1 : 0) + (r.noHints ? 1 : 0) }
  const lessons = Object.values(s.lessons).filter(l => l.done).length
  const scores = s.exams.attempts.map(a => a.score)
  const examBest = scores.length ? Math.max(0, ...scores) : 0
  const examPasses = Math.min(EXAM_PASS_MAX, scores.filter(x => x >= EXAM_PASS).length)
  const runXp = Object.values(s.bestRun).reduce((t, b) => t + Math.min(RUN_XP_MAX, Math.floor(Math.max(0, b) / RUN_XP_DIVISOR)), 0)
  return { rooms, stars, lessons, knowledge: new Set(s.knowledge).size, examBest, examPasses, runXp }
}

export function deriveXp(s: SaveData): XpBreakdown {
  const c = counts(s)
  const b = {
    rooms: c.rooms * XP.room, stars: c.stars * XP.star, lessons: c.lessons * XP.lesson, knowledge: c.knowledge * XP.knowledge,
    runs: c.runXp, examBest: c.examBest * XP.examPerPoint, examPasses: c.examPasses * XP.examPass,
  }
  return { ...b, total: b.rooms + b.stars + b.lessons + b.knowledge + b.runs + b.examBest + b.examPasses }
}

/** Σ COIN.perLevel·n for n = 2 up to `level` (spec 5.9.7). */
export const levelBonus = (level: number): number => (level < 2 ? 0 : COIN.perLevel * ((level * (level + 1)) / 2 - 1))

const floors = (s: SaveData) => s.rpg ?? { xpFloor: 0, earnedFloor: 0 }

/** The XP shown: never below what was ever shown (rpg.xpFloor). */
export const shownXp = (s: SaveData): number => Math.max(deriveXp(s).total, floors(s).xpFloor)
export const shownLevel = (s: SaveData): number => levelFor(shownXp(s))

/** Coins earned; the level bonus follows the shown level. */
export function deriveCoinsEarned(s: SaveData): CoinBreakdown {
  const c = counts(s)
  const b = { rooms: c.rooms * COIN.room, stars: c.stars * COIN.star, lessons: c.lessons * COIN.lesson, exam: Math.floor(c.examBest / COIN.examDivisor), levels: levelBonus(shownLevel(s)) }
  return { ...b, total: b.rooms + b.stars + b.lessons + b.exam + b.levels }
}
export const shownEarned = (s: SaveData): number => Math.max(deriveCoinsEarned(s).total, floors(s).earnedFloor)

/**
 * The save with its high-water marks raised to what it now shows, and (once the welcome was shown) seenLevel
 * raised to the shown level. The same object when nothing changes. Runs on load and on every write.
 */
export function raiseFloors(s: SaveData): SaveData {
  const r = s.rpg
  const xp = shownXp(s), earned = shownEarned(s)
  const level = levelFor(xp)
  const seen = r.seenLevel !== undefined && r.seenLevel < level ? level : r.seenLevel
  if (xp === r.xpFloor && earned === r.earnedFloor && seen === r.seenLevel) return s
  return { ...s, rpg: { ...r, xpFloor: xp, earnedFloor: earned, ...(seen !== undefined ? { seenLevel: seen } : {}) } }
}
