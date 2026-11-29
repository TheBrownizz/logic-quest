import { describe, expect, it } from 'vitest'
import { mergeSaves } from '../../src/game/merge'
import { emptySave, parseSave, upsertAttempts, type SaveData } from '../../src/game/progress'
import { CLASSES, CLASS_LIST, towerPrice } from '../../src/rpg/catalog'
import {
  COIN, MAX_EARNED_FLOOR, MAX_XP_FLOOR, deriveCoinsEarned, deriveXp, levelBonus, levelFor, rankFor, rankTitle, raiseFloors, RUN_XP_DIVISOR, shownEarned, shownLevel, shownXp, XP, xpFor,
} from '../../src/rpg/derive'
import { attempt, PERFECT_RUN, played, STAGES } from './fixtures'

const mk = (p: Partial<SaveData>): SaveData => parseSave({ ...emptySave(), ...p })!

describe('levels and ranks (spec 5.1)', () => {
  it('xpFor is round(100·n^1.5), cumulative', () => {
    expect([1, 2, 3, 4, 10, 25].map(xpFor)).toEqual([100, 283, 520, 800, 3162, 12500])
  })
  it('level n is reached at xpFor(n); everyone starts at level 1', () => {
    expect(levelFor(0)).toBe(1)
    expect(levelFor(282)).toBe(1)
    expect(levelFor(283)).toBe(2)
    expect(levelFor(519)).toBe(2)
    expect(levelFor(520)).toBe(3)
    expect(levelFor(12500)).toBe(25)
    expect(levelFor(-5)).toBe(1)
  })
  it('ranks by level', () => {
    const ids = [1, 4, 5, 9, 10, 19, 20, 34, 35, 49, 50, 80].map(l => rankFor(l).id)
    expect(ids).toEqual(['intern', 'intern', 'junior', 'junior', 'engineer', 'engineer', 'senior', 'senior', 'principal', 'principal', 'fellow', 'fellow'])
  })
  it('rank titles, with the class noun where it has one', () => {
    expect(rankTitle(rankFor(1))).toBe('מתלמד')
    expect(rankTitle(rankFor(5))).toBe('מהנדס צעיר')
    expect(rankTitle(rankFor(23), CLASSES.vlsi)).toBe('מהנדס בכיר')
    expect(rankTitle(rankFor(23), CLASSES.theorist)).toBe('חוקר בכיר')
    expect(rankTitle(rankFor(12), CLASSES.theorist)).toBe('חוקר')
    expect(rankTitle(rankFor(60), CLASSES.theorist)).toBe('עמית')
  })
})

describe('deriveXp (spec 5.1 table)', () => {
  it('an empty save has no XP', () => {
    expect(deriveXp(emptySave()).total).toBe(0)
    expect(deriveCoinsEarned(emptySave()).total).toBe(0)
  })
  it('counts every source once', () => {
    const s = mk({
      rooms: { a: { solved: true, optimal: true, noHints: false }, b: { solved: true, optimal: true, noHints: true }, c: { solved: false, optimal: true, noHints: true } },
      lessons: { l1: { stepId: 'x', done: true }, l2: { stepId: 'x', done: true, skipped: true }, l3: { stepId: 'x', done: false } },
      knowledge: ['k1', 'k2', 'k3'],
      bestRun: { s1: 2000, s2: 999 },
      exams: { attempts: [attempt(1, 55), attempt(2, 72), attempt(3, 60)] },
    })
    const x = deriveXp(s)
    expect(x).toMatchObject({ rooms: 2 * XP.room, stars: 3 * XP.star, lessons: 2 * XP.lesson, knowledge: 3 * XP.knowledge, examBest: 72 * 2, examPasses: 2 * XP.examPass })
    expect(x.runs).toBe(Math.floor(2000 / RUN_XP_DIVISOR) + Math.floor(999 / RUN_XP_DIVISOR))
    expect(x.total).toBe(x.rooms + x.stars + x.lessons + x.knowledge + x.runs + x.examBest + x.examPasses)
  })
  it('exam passes count up to 5', () => {
    const s = mk({ exams: { attempts: Array.from({ length: 9 }, (_, i) => attempt(i, 61)) } })
    expect(deriveXp(s).examPasses).toBe(5 * XP.examPass)
  })
  it('no grinding: solving a solved room again, or finishing a skipped lesson, adds nothing', () => {
    const a = mk({ rooms: { r: { solved: true, optimal: false, noHints: true } }, lessons: { l: { stepId: 's', done: true, skipped: true } } })
    const b = mk({ rooms: { r: { solved: true, optimal: false, noHints: true } }, lessons: { l: { stepId: 't', done: true } } })
    expect(deriveXp(b).total).toBe(deriveXp(a).total)
  })
  it('stars count only on a solved room', () => {
    expect(deriveXp(mk({ rooms: { r: { solved: false, optimal: true, noHints: true } } })).total).toBe(0)
  })
})

describe('bounded work and values (review I-2)', () => {
  const loopLevel = (xp: number) => { let n = 1; while (xpFor(n + 1) <= xp) n++; return n }
  it('levelFor matches the step-by-step definition for levels 0–200, at and around every threshold', () => {
    for (let n = 0; n <= 200; n++) for (const xp of [xpFor(n) - 1, xpFor(n), xpFor(n) + 1]) expect(levelFor(xp)).toBe(loopLevel(xp))
  })
  it('levelFor is instant for absurd values', () => {
    const t = Date.now()
    for (const xp of [1e15, Number.MAX_SAFE_INTEGER, Infinity, NaN, -Infinity]) expect(Number.isFinite(levelFor(xp))).toBe(true)
    expect(Date.now() - t).toBeLessThan(50)
  })
  it('the floors are clamped on load to a plausible maximum, above twice a perfect game', () => {
    const perfect = played({ stars: true, run: PERFECT_RUN, knowledge: 1, exams: [100, 100, 100, 100, 100] })
    expect(MAX_XP_FLOOR).toBeGreaterThanOrEqual(2 * shownXp(perfect))
    expect(MAX_EARNED_FLOOR).toBeGreaterThanOrEqual(2 * shownEarned(perfect))
    const s = parseSave({ ...emptySave(), rpg: { xpFloor: 1e300, earnedFloor: Number.MAX_VALUE } })!
    expect(s.rpg.xpFloor).toBe(MAX_XP_FLOOR)
    expect(s.rpg.earnedFloor).toBe(MAX_EARNED_FLOOR)
  })
  it('a stage\'s run gives at most 400 XP, whatever its stored score', () => {
    expect(deriveXp(mk({ bestRun: { s1: 4000, s2: 1e12 } })).runs).toBe(800)
  })
})

describe('coins earned (spec 5.2)', () => {
  it('room, star, lesson, exam and the level bonus', () => {
    const s = mk({
      rooms: { a: { solved: true, optimal: true, noHints: true } },
      lessons: { l: { stepId: 's', done: true } },
      exams: { attempts: [attempt(1, 87)] },
    })
    const c = deriveCoinsEarned(s)
    expect(c).toMatchObject({ rooms: COIN.room, stars: 2 * COIN.star, lessons: COIN.lesson, exam: 8 })
    expect(c.levels).toBe(levelBonus(shownLevel(s)))
    expect(c.total).toBe(c.rooms + c.stars + c.lessons + c.exam + c.levels)
  })
  it('the level bonus sums COIN.perLevel·n for n = 2 up to the level', () => {
    expect(levelBonus(1)).toBe(0)
    expect(levelBonus(2)).toBe(2 * COIN.perLevel)
    expect(levelBonus(4)).toBe((2 + 3 + 4) * COIN.perLevel)
  })
})

describe('calibration against the real content (spec 5.1, 5.2)', () => {
  it('the content is what the constants were calibrated on', () => {
    expect(STAGES).toHaveLength(8)
    expect(PERFECT_RUN).toBe(4000)
  })
  it('everything with all stars (perfect runs, a perfect exam) reaches level 25–30, about 27', () => {
    for (const knowledge of [0, 0.5, 1]) {
      const lvl = shownLevel(played({ stars: true, run: PERFECT_RUN, knowledge, exams: [80, 92, 100, 100, 100] }))
      expect(lvl).toBeGreaterThanOrEqual(26)
      expect(lvl).toBeLessThanOrEqual(28)
    }
  })
  it('runs carry at most a quarter of the all-stars XP: XP reflects learning (ruling R1)', () => {
    for (const knowledge of [0, 1]) {
      const x = deriveXp(played({ stars: true, run: PERFECT_RUN, knowledge, exams: [80, 92, 100, 100, 100] }))
      expect(x.runs / x.total).toBeLessThanOrEqual(0.25)
      expect((x.rooms + x.stars + x.lessons) / x.total).toBeGreaterThanOrEqual(0.65)
    }
  })
  it('everything with no stars (fair runs, a pass) reaches level 15–20', () => {
    for (const [run, knowledge] of [[1200, 1], [2000, 0.5], [2600, 0]] as const) {
      const lvl = shownLevel(played({ stars: false, run, knowledge, exams: [55, 65] }))
      expect(lvl).toBeGreaterThanOrEqual(15)
      expect(lvl).toBeLessThanOrEqual(20)
    }
  })
  it('after stages 1–4 a player can afford about half a tower, in every class', () => {
    // a typical player: every room solved, stars on half of them, a fair run (2000 of 4000) per stage
    const typical = played({ upto: 4, stars: 'half', run: 2000, knowledge: 0.3 })
    const best = played({ upto: 4, stars: true, run: 2000, knowledge: 0.3 })
    const plain = played({ upto: 4, stars: false, run: 2000, knowledge: 0.3 })
    for (const c of CLASS_LIST) {
      const share = (s: SaveData) => shownEarned(s) / towerPrice(c.id)
      expect(share(typical)).toBeGreaterThanOrEqual(0.4)
      expect(share(typical)).toBeLessThanOrEqual(0.6)
      for (const s of [best, plain]) { expect(share(s)).toBeGreaterThanOrEqual(0.3); expect(share(s)).toBeLessThanOrEqual(0.7) }
    }
  })
  it('a full tower costs about 1500', () => {
    for (const c of CLASS_LIST) {
      expect(towerPrice(c.id)).toBeGreaterThanOrEqual(1400)
      expect(towerPrice(c.id)).toBeLessThanOrEqual(1600)
    }
  })
})

describe('XP never goes down (spec 5.9.3, Review Focus 2)', () => {
  it('trimming old exam attempts keeps the shown XP', () => {
    let s = raiseFloors(mk({ exams: { attempts: [attempt(1, 100)] } }))
    const before = shownXp(s)
    s = raiseFloors({ ...s, exams: { attempts: upsertAttempts(s.exams.attempts, Array.from({ length: 20 }, (_, i) => attempt(10 + i, 10))) } })
    expect(s.exams.attempts.some(a => a.score === 100)).toBe(false)
    expect(deriveXp(s).total).toBeLessThan(before)
    expect(shownXp(s)).toBe(before)
  })
  it('a stored save loads with floors at least its derived values', () => {
    const s = parseSave({ ...played({ stars: true, run: 3000 }), rpg: { xpFloor: 3, earnedFloor: 1 } })!
    expect(s.rpg.xpFloor).toBe(deriveXp(s).total)
    expect(s.rpg.earnedFloor).toBe(deriveCoinsEarned(s).total)
  })
  it('a merge never shows less than either side', () => {
    const a = raiseFloors(mk({ exams: { attempts: [attempt(1, 100)] }, rooms: { r: { solved: true, optimal: false, noHints: false } } }))
    const trimmed = raiseFloors({ ...a, exams: { attempts: upsertAttempts(a.exams.attempts, Array.from({ length: 20 }, (_, i) => attempt(10 + i, 0))) } })
    const b = mk({ rooms: { q: { solved: true, optimal: true, noHints: true } } })
    for (const [x, y] of [[trimmed, b], [b, trimmed], [a, trimmed]]) {
      const m = mergeSaves(x, y)
      expect(shownXp(m)).toBeGreaterThanOrEqual(Math.max(shownXp(x), shownXp(y)))
      expect(shownEarned(m)).toBeGreaterThanOrEqual(Math.max(shownEarned(x), shownEarned(y)))
    }
  })
  it('re-solving a room with fewer stars never lowers the XP (flags only go up)', () => {
    const a = mk({ rooms: { r: { solved: true, optimal: true, noHints: true } } })
    const m = mergeSaves(a, mk({ rooms: { r: { solved: true, optimal: false, noHints: false } } }))
    expect(shownXp(m)).toBe(shownXp(a))
  })
})
