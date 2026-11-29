import { describe, it, expect } from 'vitest'
import { mergeSaves, MERGE_RULES, RPG_MERGE_RULES } from '../../src/game/merge'
import { emptyRpg } from '../../src/rpg/data'
import { SIG_SLOTS, type RpgData } from '../../src/rpg/types'
import { findItem } from '../../src/rpg/catalog'
import { visibleItems } from '../../src/ui/rpg/visible'
import { ownership } from '../../src/rpg/ownership'
import { applyUpdate, emptySave, LocalProgressStore, MAX_EXAM_ATTEMPTS, parseSave, SAVE_KEY, type ExamAttempt, type SaveData } from '../../src/game/progress'
import type { Chip, Circuit, GateKind } from '../../src/logic/circuit'

const circ = (gates: number): Circuit => ({
  nodes: [
    { id: 'a', kind: 'IN', label: 'A', x: 0, y: 0 },
    { id: 'o', kind: 'OUT', label: 'Q', x: 0, y: 0 },
    ...Array.from({ length: gates }, (_, i) => ({ id: `g${i}`, kind: 'AND' as GateKind, x: 0, y: 0 })),
  ],
  wires: [],
})
const chip = (name: string, gates: number): Chip => ({ name, inputs: ['A'], outputs: ['Q'], circuit: circ(gates) })
const mk = (p: Partial<SaveData>): SaveData => ({ ...emptySave(), ...p })
const flag = (solved: boolean, optimal: boolean, noHints: boolean) => ({ solved, optimal, noHints })
const att = (at: number, score: number, mode?: 'full' | 'short'): ExamAttempt => ({ at, score, perTopic: [score > 25 ? 25 : score, -1, 0, 0], ...(mode ? { mode } : {}) })

describe('MERGE_RULES', () => {
  it('has a rule for every SaveData field (a new field without a rule fails here)', () => {
    expect(Object.keys(MERGE_RULES).sort()).toEqual(Object.keys(emptySave()).sort())
  })
})

/**
 * One fixture per SaveData field (the Record type makes a new field a compile error until it has one): local and
 * remote each hold something the other lacks, and the merge must keep both.
 */
type Fixture = { local: Partial<SaveData>; remote: Partial<SaveData>; check: (m: SaveData) => void }
const FIXTURES: Record<keyof SaveData, Fixture> = {
  version: { local: {}, remote: {}, check: m => expect(m.version).toBe(1) },
  rooms: { local: { rooms: { a: flag(true, false, false) } }, remote: { rooms: { b: flag(false, true, false), a: flag(false, false, true) } },
    check: m => expect(m.rooms).toEqual({ a: flag(true, false, true), b: flag(false, true, false) }) },
  chips: { local: { chips: { A: chip('A', 1) } }, remote: { chips: { B: chip('B', 1) } }, check: m => expect(Object.keys(m.chips).sort()).toEqual(['A', 'B']) },
  drafts: { local: { drafts: { a: circ(1) } }, remote: { drafts: { b: circ(2) } }, check: m => expect(Object.keys(m.drafts).sort()).toEqual(['a', 'b']) },
  knowledge: { local: { knowledge: ['k1'] }, remote: { knowledge: ['k2'] }, check: m => expect([...m.knowledge].sort()).toEqual(['k1', 'k2']) },
  bestRun: { local: { bestRun: { s: 3, t: 1 } }, remote: { bestRun: { s: 5 } }, check: m => expect(m.bestRun).toEqual({ s: 5, t: 1 }) },
  flagged: { local: { flagged: ['f1'] }, remote: { flagged: ['f2'] }, check: m => expect([...m.flagged].sort()).toEqual(['f1', 'f2']) },
  helped: { local: { helped: { a: true } }, remote: { helped: { b: true } }, check: m => expect(m.helped).toEqual({ a: true, b: true }) },
  lessons: { local: { lessons: { l1: { stepId: 's', done: true } } }, remote: { lessons: { l1: { stepId: 't', done: false }, l2: { stepId: 'u', done: true } } },
    check: m => { expect(m.lessons.l1.done).toBe(true); expect(m.lessons.l2.done).toBe(true) } },
  openStages: { local: { openStages: ['s1'] }, remote: { openStages: ['s2'] }, check: m => expect([...m.openStages].sort()).toEqual(['s1', 's2']) },
  exams: { local: { exams: { attempts: [att(1, 40), att(3, 70, 'short')] } }, remote: { exams: { attempts: [att(2, 55), att(3, 70, 'short')] } },
    check: m => expect(m.exams.attempts).toEqual([att(1, 40), att(2, 55), att(3, 70, 'short')]) },
  savedAt: { local: { savedAt: 3 }, remote: { savedAt: 9 }, check: m => expect(m.savedAt).toBe(9) },
  resetGen: { local: { resetGen: 2 }, remote: { resetGen: 2 }, check: m => expect(m.resetGen).toBe(2) },
  rpg: { local: { rpg: { ...emptyRpg(), purchases: [{ itemId: 'shared.desk', at: 1 }] } }, remote: { rpg: { ...emptyRpg(), purchases: [{ itemId: 'shared.rug', at: 2 }] } },
    check: m => expect(m.rpg.purchases.map(p => p.itemId).sort()).toEqual(['shared.desk', 'shared.rug']) },
}

/** The same, one fixture per field of SaveData.rpg (RPG_MERGE_RULES is typed over RpgData, so a new field needs both). */
type RpgFixture = { local: Partial<RpgData>; remote: Partial<RpgData>; check: (m: RpgData) => void }
const owns = (...ids: string[]) => ids.map((itemId, i) => ({ itemId, at: i + 1 }))
const RPG_FIXTURES: Record<keyof RpgData, RpgFixture> = {
  classId: { local: { classId: 'rf', classAt: 5 }, remote: { classId: 'dsp', classAt: 9 }, check: m => expect(m.classId).toBe('dsp') },
  classAt: { local: { classId: 'rf', classAt: 5 }, remote: { classId: 'dsp', classAt: 9 }, check: m => expect(m.classAt).toBe(9) },
  purchases: { local: { purchases: [{ itemId: 'shared.desk', at: 1, price: 80 }, { itemId: 'shared.rug', at: 3, price: 35 }] }, remote: { purchases: [{ itemId: 'shared.desk', at: 1, price: 80 }, { itemId: 'shared.desk', at: 2 }] },
    check: m => expect(m.purchases).toEqual([{ itemId: 'shared.desk', at: 1, price: 80 }, { itemId: 'shared.desk', at: 2 }, { itemId: 'shared.rug', at: 3, price: 35 }]) },
  sales: { local: { purchases: owns('shared.desk'), sales: [{ itemId: 'shared.desk', at: 7 }] }, remote: { purchases: owns('shared.desk'), sales: [{ itemId: 'shared.desk', at: 8 }] },
    check: m => expect(m.sales).toEqual([{ itemId: 'shared.desk', at: 7 }, { itemId: 'shared.desk', at: 8 }]) },
  equipped: { local: { purchases: owns('shared.desk', 'shared.rug'), equipped: { ...emptyRpg().equipped, desk: 'shared.desk' }, equippedAt: 4 },
    remote: { purchases: owns('shared.desk', 'shared.rug'), equipped: { ...emptyRpg().equipped, rug: 'shared.rug' }, equippedAt: 6 },
    check: m => expect([m.equipped.desk, m.equipped.rug]).toEqual([null, 'shared.rug']) },
  equippedAt: { local: { equippedAt: 4 }, remote: { equippedAt: 6 }, check: m => expect(m.equippedAt).toBe(6) },
  xpFloor: { local: { xpFloor: 900 }, remote: { xpFloor: 400 }, check: m => expect(m.xpFloor).toBe(900) },
  earnedFloor: { local: { earnedFloor: 10 }, remote: { earnedFloor: 70 }, check: m => expect(m.earnedFloor).toBe(70) },
  seenLevel: { local: { seenLevel: 3 }, remote: {}, check: m => expect(m.seenLevel).toBe(3) },
}

describe('every SaveData.rpg field has an executable rule (typed per-field fixtures)', () => {
  it('has a rule and a fixture for every RpgData field', () => {
    const fields = ['classId', 'classAt', 'purchases', 'sales', 'equipped', 'equippedAt', 'xpFloor', 'earnedFloor', 'seenLevel']
    expect(Object.keys(RPG_MERGE_RULES).sort()).toEqual([...fields].sort())
    expect(Object.keys(RPG_FIXTURES).sort()).toEqual([...fields].sort())
    for (const rule of Object.values(RPG_MERGE_RULES)) expect(typeof rule).toBe('function')
  })
  for (const [field, fx] of Object.entries(RPG_FIXTURES)) {
    it(`rpg.${field}`, () => {
      const l = mk({ rpg: { ...emptyRpg(), ...fx.local } }), r = mk({ rpg: { ...emptyRpg(), ...fx.remote } })
      fx.check(mergeSaves(l, r).rpg)
      fx.check(mergeSaves(r, l).rpg)
    })
  }
  it('rpg: a class chosen at the same moment resolves the same either way round', () => {
    const l = mk({ rpg: { ...emptyRpg(), classId: 'rf', classAt: 5 } }), r = mk({ rpg: { ...emptyRpg(), classId: 'dsp', classAt: 5 } })
    expect(mergeSaves(l, r).rpg).toEqual(mergeSaves(r, l).rpg)
  })
  it('rpg: the same purchase stored with two prices resolves the same either way round (the stored one, then the lower)', () => {
    const l = mk({ rpg: { ...emptyRpg(), purchases: [{ itemId: 'shared.desk', at: 1, price: 70 }, { itemId: 'shared.rug', at: 2 }] } })
    const r = mk({ rpg: { ...emptyRpg(), purchases: [{ itemId: 'shared.desk', at: 1, price: 90 }, { itemId: 'shared.rug', at: 2, price: 40 }] } })
    expect(mergeSaves(l, r).rpg.purchases).toEqual([{ itemId: 'shared.desk', at: 1, price: 70 }, { itemId: 'shared.rug', at: 2, price: 40 }])
    expect(mergeSaves(r, l).rpg.purchases).toEqual(mergeSaves(l, r).rpg.purchases)
  })
  it('rpg: a class switch on one device and an equip on the other leave no foreign item (review I-1)', () => {
    const owns2 = [{ itemId: 'theorist.globe', at: 1 }]
    const a = mk({ rpg: { ...emptyRpg(), purchases: owns2, classId: 'rf', classAt: 30 } })
    const b = mk({ rpg: { ...emptyRpg(), purchases: owns2, equipped: { ...emptyRpg().equipped, sig4: 'theorist.globe' }, equippedAt: 40 } })
    for (const m of [mergeSaves(a, b), mergeSaves(b, a)]) {
      expect(m.rpg.classId).toBe('rf')
      expect(visibleItems('rf', m.rpg).sig4).toBeUndefined() // the raw register may hold it; it never shows
    }
    // a stored save reads the same way
    expect(visibleItems('rf', parseSave({ ...emptySave(), rpg: { ...emptyRpg(), purchases: owns2, classId: 'rf', equipped: { ...emptyRpg().equipped, sig4: 'theorist.globe' } } })!.rpg).sig4).toBeUndefined()
  })
  it('rpg: an equipped item the merged events no longer own becomes null', () => {
    const l = mk({ rpg: { ...emptyRpg(), purchases: owns('shared.desk'), equipped: { ...emptyRpg().equipped, desk: 'shared.desk' }, equippedAt: 9 } })
    const r = mk({ rpg: { ...emptyRpg(), purchases: owns('shared.desk'), sales: [{ itemId: 'shared.desk', at: 5 }], equippedAt: 2 } })
    for (const m of [mergeSaves(l, r), mergeSaves(r, l)]) expect(visibleItems('theorist', m.rpg).desk).toBeUndefined() // spec 5.3
  })
  it('rpg: a sold item no longer shows, on the same device (spec 5.3)', () => {
    const DESK = 'shared.desk'
    let s = mk({ rpg: { ...emptyRpg(), purchases: owns(DESK), equipped: { ...emptyRpg().equipped, desk: DESK }, equippedAt: 2 } })
    expect(visibleItems('theorist', s.rpg).desk).toBe(DESK)
    s = { ...s, rpg: { ...s.rpg, sales: [{ itemId: DESK, at: 9 }] } }
    expect(visibleItems('theorist', parseSave(s)!.rpg).desk).toBeUndefined()
  })
  it('a reset (higher resetGen) wipes rpg too', () => {
    const old = mk({ resetGen: 0, rpg: { ...emptyRpg(), purchases: owns('shared.desk'), classId: 'rf', classAt: 1, seenLevel: 4 } })
    const reset = mk({ resetGen: 1 })
    expect(mergeSaves(old, reset).rpg).toEqual(emptyRpg())
  })
})

describe('every SaveData field keeps what both sides hold (typed per-field fixtures)', () => {
  it('has a fixture for every field of emptySave()', () => {
    expect(Object.keys(FIXTURES).sort()).toEqual(Object.keys(emptySave()).sort())
  })
  for (const [field, fx] of Object.entries(FIXTURES)) {
    it(field, () => {
      const l = mk(fx.local), r = mk(fx.remote)
      fx.check(mergeSaves(l, r))
      fx.check(mergeSaves(r, l))
    })
  }
  it('a merge rule is code, not a label: a field outside SaveData is never given one by accident', () => {
    for (const rule of Object.values(MERGE_RULES)) expect(typeof rule).toBe('function')
  })
})

describe('mergeSaves field rules', () => {
  it('rooms: per-flag OR, union of rooms', () => {
    const a = mk({ rooms: { r1: flag(true, false, true), r2: flag(true, false, false) } })
    const b = mk({ rooms: { r1: flag(false, true, false), r3: flag(true, true, true) } })
    expect(mergeSaves(a, b).rooms).toEqual({ r1: flag(true, true, true), r2: flag(true, false, false), r3: flag(true, true, true) })
  })
  it('knowledge, flagged, openStages, helped: union', () => {
    const a = mk({ knowledge: ['k1'], flagged: ['f1'], openStages: ['s1'], helped: { r1: true } })
    const b = mk({ knowledge: ['k2', 'k1'], flagged: ['f2'], openStages: ['s2'], helped: { r2: true } })
    const m = mergeSaves(a, b)
    expect([...m.knowledge].sort()).toEqual(['k1', 'k2'])
    expect([...m.flagged].sort()).toEqual(['f1', 'f2'])
    expect([...m.openStages].sort()).toEqual(['s1', 's2'])
    expect(m.helped).toEqual({ r1: true, r2: true })
  })
  it('bestRun: max per stage', () => {
    expect(mergeSaves(mk({ bestRun: { s1: 5, s2: 9 } }), mk({ bestRun: { s1: 7, s3: 1 } })).bestRun).toEqual({ s1: 7, s2: 9, s3: 1 })
  })
  it('lessons: done is OR, stepId from the save with the higher savedAt', () => {
    const a = mk({ savedAt: 10, lessons: { l1: { stepId: 'x', done: true }, l2: { stepId: 'a2', done: false } } })
    const b = mk({ savedAt: 20, lessons: { l1: { stepId: 'y', done: false }, l3: { stepId: 'b3', done: false } } })
    const m = mergeSaves(a, b)
    expect(m.lessons.l1).toEqual({ stepId: 'y', done: true })
    expect(m.lessons.l2).toEqual({ stepId: 'a2', done: false })
    expect(m.lessons.l3).toEqual({ stepId: 'b3', done: false })
    expect(mergeSaves(b, a).lessons.l1.stepId).toBe('y')
  })
  it('lessons: skipped only if every done side was skipped; quizFailedAt max', () => {
    const a = mk({ lessons: { l: { stepId: 's', done: true, skipped: true, quizFailedAt: 5 } } })
    const b = mk({ lessons: { l: { stepId: 's', done: true, quizFailedAt: 9 } } })
    expect(mergeSaves(a, b).lessons.l).toMatchObject({ done: true, quizFailedAt: 9 })
    expect(mergeSaves(a, b).lessons.l.skipped).toBeFalsy()
    expect(mergeSaves(a, a).lessons.l.skipped).toBe(true)
  })
  it('chips: union by name, the one with fewer gates wins', () => {
    const a = mk({ chips: { HA: chip('HA', 5), FA: chip('FA', 2) } })
    const b = mk({ chips: { HA: chip('HA', 3), X: chip('X', 1) } })
    const m = mergeSaves(a, b)
    expect(m.chips.HA.circuit.nodes.length).toBe(2 + 3)
    expect(Object.keys(m.chips).sort()).toEqual(['FA', 'HA', 'X'])
    expect(mergeSaves(b, a).chips).toEqual(m.chips)
  })
  it('chips: equal gate counts resolve the same either way round', () => {
    const a = mk({ chips: { HA: { ...chip('HA', 2), inputs: ['P'] } } })
    const b = mk({ chips: { HA: { ...chip('HA', 2), inputs: ['Q'] } } })
    expect(mergeSaves(a, b).chips).toEqual(mergeSaves(b, a).chips)
  })
  it('drafts: union, the local draft wins for the same room', () => {
    const a = mk({ drafts: { r1: circ(1), r2: circ(2) } })
    const b = mk({ drafts: { r1: circ(4), r3: circ(3) } })
    const m = mergeSaves(a, b)
    expect(m.drafts.r1).toEqual(circ(1))
    expect(Object.keys(m.drafts).sort()).toEqual(['r1', 'r2', 'r3'])
  })
  it('exams: union by at, one per at, sorted by at, the newest 20 kept', () => {
    const l = mk({ exams: { attempts: Array.from({ length: 15 }, (_, i) => att(100 + 2 * i, i)) } }) // even ats
    const r = mk({ exams: { attempts: Array.from({ length: 15 }, (_, i) => att(101 + 2 * i, i)).concat([att(100, 0)]) } }) // odd + dup of 100
    for (const m of [mergeSaves(l, r), mergeSaves(r, l)]) {
      expect(m.exams.attempts).toHaveLength(MAX_EXAM_ATTEMPTS)
      const ats = m.exams.attempts.map(a => a.at)
      expect(ats).toEqual([...ats].sort((a, b) => a - b))
      expect(new Set(ats).size).toBe(ats.length)
      expect(ats[ats.length - 1]).toBe(129) // newest kept
      expect(ats[0]).toBe(110) // 30 distinct ats (100..129), oldest 10 dropped
    }
  })
  it('exams: a disagreeing duplicate at resolves the same either way round', () => {
    const l = mk({ exams: { attempts: [att(5, 30)] } }), r = mk({ exams: { attempts: [att(5, 60)] } })
    expect(mergeSaves(l, r).exams).toEqual(mergeSaves(r, l).exams)
    expect(mergeSaves(l, r).exams.attempts).toEqual([att(5, 60)])
  })
  it('savedAt is the max; version stays 1', () => {
    const m = mergeSaves(mk({ savedAt: 3 }), mk({ savedAt: 8 }))
    expect(m.savedAt).toBe(8)
    expect(m.version).toBe(1)
    expect(mergeSaves(mk({}), mk({})).savedAt).toBe(0)
  })
  it('unknown fields come from the newer save', () => {
    const a = { ...mk({ savedAt: 1 }), future: 'old', onlyA: 1 } as SaveData
    const b = { ...mk({ savedAt: 2 }), future: 'new' } as SaveData
    const m = mergeSaves(a, b) as unknown as Record<string, unknown>
    expect(m.future).toBe('new')
    expect(m.onlyA).toBe(1)
  })
  it('does not mutate its inputs', () => {
    const a = mk({ knowledge: ['a'], rooms: { r: flag(true, false, false) } })
    const b = mk({ knowledge: ['b'], rooms: { r: flag(false, true, false) } })
    const sa = JSON.stringify(a), sb = JSON.stringify(b)
    mergeSaves(a, b)
    expect(JSON.stringify(a)).toBe(sa)
    expect(JSON.stringify(b)).toBe(sb)
  })
})

// seeded generator (mulberry32)
function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function randSave(r: () => number): SaveData {
  const ids = ['r1', 'r2', 'r3', 'r4', 'r5']
  const pick = <T,>(xs: T[]) => xs.filter(() => r() < 0.5)
  const s = emptySave()
  for (const id of ids) if (r() < 0.6) s.rooms[id] = flag(r() < 0.5, r() < 0.5, r() < 0.5)
  for (const id of ids) if (r() < 0.4) s.drafts[id] = circ(Math.floor(r() * 5))
  for (const n of ['HA', 'FA', 'MUX']) if (r() < 0.5) s.chips[n] = chip(n, Math.floor(r() * 6))
  s.knowledge = pick(['k1', 'k2', 'k3', 'k4'])
  s.flagged = pick(['r1', 'r2', 'r3'])
  s.openStages = pick(['s1', 's2', 's3'])
  for (const st of ['s1', 's2', 's3']) if (r() < 0.5) s.bestRun[st] = Math.floor(r() * 100)
  for (const id of ['r1', 'r2']) if (r() < 0.5) s.helped[id] = true
  for (const l of ['l1', 'l2', 'l3']) if (r() < 0.6) s.lessons[l] = { stepId: `st${Math.floor(r() * 4)}`, done: r() < 0.5 }
  for (const l of Object.values(s.lessons)) {
    if (r() < 0.5) l.skipped = r() < 0.5
    if (r() < 0.5) l.quizFailedAt = Math.floor(r() * 50)
  }
  s.exams.attempts = Array.from({ length: Math.floor(r() * 4) }, () => att(Math.floor(r() * 10), Math.floor(r() * 25)))
  s.knowledge = [...new Set(s.knowledge)]
  const items = ['shared.desk', 'shared.rug', 'theorist.globe', 'theorist.telescope', 'rf.dish', 'gone.item', 'rf.yagi']
  const evs = () => Array.from({ length: Math.floor(r() * 4) }, () => ({ itemId: items[Math.floor(r() * items.length)], at: Math.floor(r() * 8), ...(r() < 0.5 ? { price: 10 + Math.floor(r() * 3) * 50 } : {}) }))
  const slots = ['desk', 'rug', 'sig4', 'sig6', 'sig3', 'sig4', 'sig4'] as const
  s.rpg = {
    ...emptyRpg(), purchases: evs(), sales: evs(),
    equipped: { ...emptyRpg().equipped, ...Object.fromEntries(slots.filter(() => r() < 0.5).map((sl, i) => [sl, items[i]])) },
    xpFloor: Math.floor(r() * 300), earnedFloor: Math.floor(r() * 50),
  }
  if (r() < 0.5) { s.rpg.classId = (['rf', 'theorist', 'dsp'] as const)[Math.floor(r() * 3)]; s.rpg.classAt = Math.floor(r() * 3) }
  if (r() < 0.5) s.rpg.equippedAt = Math.floor(r() * 3)
  if (r() < 0.5) s.rpg.seenLevel = 1 + Math.floor(r() * 4)
  if (r() < 0.5) (s as unknown as Record<string, unknown>).future = Math.floor(r() * 9)
  s.savedAt = Math.floor(r() * 5)
  return parseSave(s) as SaveData
}
const gates = (c: Circuit) => c.nodes.filter(n => n.kind !== 'IN' && n.kind !== 'OUT').length

function assertNoLoss(m: SaveData, x: SaveData) {
  for (const [id, f] of Object.entries(x.rooms)) {
    for (const k of ['solved', 'optimal', 'noHints'] as const) if (f[k]) expect(m.rooms[id]?.[k]).toBe(true)
  }
  for (const k of ['knowledge', 'flagged', 'openStages'] as const) for (const v of x[k]) expect(m[k]).toContain(v)
  for (const [id, v] of Object.entries(x.bestRun)) expect(m.bestRun[id]).toBeGreaterThanOrEqual(v)
  for (const [id, l] of Object.entries(x.lessons)) if (l.done) expect(m.lessons[id]?.done).toBe(true)
  for (const [n, c] of Object.entries(x.chips)) {
    expect(m.chips[n]).toBeDefined()
    expect(gates(m.chips[n].circuit)).toBeLessThanOrEqual(gates(c.circuit))
  }
  for (const id of Object.keys(x.drafts)) expect(m.drafts[id]).toBeDefined()
  for (const id of Object.keys(x.helped)) expect(m.helped[id]).toBe(true)
  for (const a of x.exams.attempts) expect(m.exams.attempts.some(b => b.at === a.at)).toBe(true) // < 20 attempts here
  for (const e of x.rpg.purchases) expect(m.rpg.purchases.some(f => f.itemId === e.itemId && f.at === e.at)).toBe(true)
  for (const e of x.rpg.sales) expect(m.rpg.sales).toContainEqual(e)
  expect(m.rpg.xpFloor).toBeGreaterThanOrEqual(x.rpg.xpFloor)
  expect(m.rpg.earnedFloor).toBeGreaterThanOrEqual(x.rpg.earnedFloor)
}

describe('mergeSaves properties (seeded)', () => {
  const r = rng(20261128)
  const cases = Array.from({ length: 300 }, () => [randSave(r), randSave(r)] as const)
  it('never shows another class\'s signature item, or one not owned (review I-1)', () => {
    for (const [a, b] of cases) {
      for (const m of [mergeSaves(a, b), mergeSaves(b, a)]) {
        const cls = m.rpg.classId ?? 'theorist'
        const shown = visibleItems(cls, m.rpg)
        for (const slot of SIG_SLOTS) {
          const id = shown[slot]
          if (id !== undefined) expect(findItem(id)!.classId).toBe(cls)
        }
        for (const id of Object.values(shown)) expect(ownership(m.rpg).owned.has(id!)).toBe(true)
      }
    }
  })
  it('never loses progress from either side', () => {
    for (const [a, b] of cases) {
      const m = mergeSaves(a, b)
      assertNoLoss(m, a)
      assertNoLoss(m, b)
    }
  })
  it('is idempotent: merge(a, a) == a, merge(merge(a,b), b) == merge(a,b)', () => {
    for (const [a, b] of cases) {
      expect(mergeSaves(a, a)).toEqual(a)
      const m = mergeSaves(a, b)
      expect(mergeSaves(m, b)).toEqual(m)
      expect(mergeSaves(m, m)).toEqual(m)
    }
  })
  it('is commutative except for drafts (local wins) and savedAt-tied lesson steps', () => {
    for (const [a, b] of cases) {
      const sorted = (m: SaveData): SaveData => ({ ...m, knowledge: [...m.knowledge].sort(), flagged: [...m.flagged].sort(), openStages: [...m.openStages].sort() })
      const x = sorted(mergeSaves(a, b)), y = sorted(mergeSaves(b, a))
      const { drafts: dx, lessons: lx, future: _fx, ...rx } = x as SaveData & { future?: unknown }
      const { drafts: dy, lessons: ly, future: _fy, ...ry } = y as SaveData & { future?: unknown }
      expect(rx).toEqual(ry)
      expect(Object.keys(dx).sort()).toEqual(Object.keys(dy).sort())
      expect(Object.keys(lx).sort()).toEqual(Object.keys(ly).sort())
      for (const id of Object.keys(lx)) expect(lx[id].done).toBe(ly[id].done)
    }
  })
  it('lesson stepId is also commutative when savedAt is tied (deterministic)', () => {
    for (const [a, b] of cases) {
      const t = { ...b, savedAt: a.savedAt }
      expect(mergeSaves(a, t).lessons).toEqual(mergeSaves(t, a).lessons)
    }
  })
})

describe('savedAt and per-owner local stores', () => {
  function fake(init: Record<string, string> = {}) {
    const m = { ...init }
    const st = {
      getItem: (k: string) => (k in m ? m[k] : null),
      setItem: (k: string, v: string) => { m[k] = v },
    } as unknown as Storage
    return { st, m }
  }
  it('save() persists the savedAt it is given; default is 0', () => {
    const { st } = fake()
    const s = new LocalProgressStore({ storage: st })
    expect(s.load().savedAt).toBe(0)
    s.save(mk({ savedAt: 1234 }))
    expect(s.load().savedAt).toBe(1234)
  })
  it('applyUpdate stamps savedAt once: the returned save equals the stored one (I1)', () => {
    const { st } = fake()
    const s = new LocalProgressStore({ storage: st })
    const before = Date.now()
    const next = applyUpdate(s, s.load(), d => ({ ...d, knowledge: ['k'] }))
    expect(next.savedAt).toBeGreaterThanOrEqual(before)
    expect(s.load()).toEqual(next)
  })
  it('a stored save without savedAt loads with 0', () => {
    const { st } = fake({ [SAVE_KEY]: '{"version":1}' })
    expect(new LocalProgressStore({ storage: st }).load().savedAt).toBe(0)
  })
  it('uses the default key, and a custom key keeps owners apart', () => {
    const { st, m } = fake()
    const guest = new LocalProgressStore({ storage: st })
    const user = new LocalProgressStore({ storage: st, key: 'logic-quest-save:u1' })
    guest.save(mk({ knowledge: ['g'] }))
    user.save(mk({ knowledge: ['u'] }))
    expect(Object.keys(m).sort()).toEqual(['logic-quest-save', 'logic-quest-save:u1'])
    expect(guest.load().knowledge).toEqual(['g'])
    expect(user.load().knowledge).toEqual(['u'])
  })
  it('a custom key has its own unreadable-save backup and latest()', () => {
    const { st, m } = fake({ 'logic-quest-save:u1': '{bad' })
    const user = new LocalProgressStore({ storage: st, key: 'logic-quest-save:u1' })
    expect(user.load()).toEqual(emptySave())
    expect(m['logic-quest-save:u1-backup']).toBe('{bad')
    expect(m['logic-quest-save-backup']).toBeUndefined()
  })
})

describe('regressions from review', () => {
  it('I2: nested chips are counted by their real gate count, each side with its own chips', () => {
    const node = (id: string, kind: GateKind | { chip: string }) => ({ id, kind, x: 0, y: 0 })
    const ha = chip('HA', 2)
    const nestedFA: Chip = { name: 'FA', inputs: ['A'], outputs: ['Q'], circuit: { nodes: [node('h1', { chip: 'HA' }), node('h2', { chip: 'HA' }), node('o', 'OR')], wires: [] } }
    const rawFA = chip('FA', 4)
    const local = mk({ chips: { HA: ha, FA: nestedFA } }) // 2 + 2 + 1 = 5 real gates, shallow 3
    const remote = mk({ chips: { FA: rawFA } })
    expect(mergeSaves(local, remote).chips.FA).toEqual(rawFA)
    expect(mergeSaves(remote, local).chips.FA).toEqual(rawFA)
  })
  it('I2: an unresolvable chip loses', () => {
    const broken: Chip = { name: 'FA', inputs: [], outputs: [], circuit: { nodes: [{ id: 'h', kind: { chip: 'MISSING' }, x: 0, y: 0 }], wires: [] } }
    const good = chip('FA', 9)
    expect(mergeSaves(mk({ chips: { FA: broken } }), mk({ chips: { FA: good } })).chips.FA).toEqual(good)
  })
  it('I3: a malformed side is ignored, the valid side kept', () => {
    const good = parseSave(mk({ knowledge: ['k'], savedAt: 7 }))!
    const bad: unknown[] = [null, {}, { version: 1, knowledge: 5 }, { version: 1, chips: { X: { name: 'X', inputs: [], outputs: [] } } }, 'x']
    for (const b of bad) {
      expect(() => mergeSaves(good, b as SaveData)).not.toThrow()
      expect(mergeSaves(good, b as SaveData)).toEqual(good)
      expect(mergeSaves(b as SaveData, good)).toEqual(good)
    }
    expect(mergeSaves({ version: 1 } as SaveData, good).knowledge).toEqual(['k'])
    expect(mergeSaves(null as unknown as SaveData, undefined as unknown as SaveData)).toEqual(emptySave())
  })
  it('M1: parseSave is canonical', () => {
    const p = parseSave({ version: 1, knowledge: ['a', 'a'], flagged: ['f', 'f'], openStages: ['s', 's'], lessons: { l: { stepId: 'x', done: false, skipped: true } } })!
    expect(p.knowledge).toEqual(['a'])
    expect(p.flagged).toEqual(['f'])
    expect(p.openStages).toEqual(['s'])
    expect('skipped' in p.lessons.l).toBe(false)
  })
})

describe('resetGen (reset reaches every device)', () => {
  const old = mk({ resetGen: 0, knowledge: ['old'], rooms: { r1: flag(true, true, true) }, savedAt: 99 })
  const reset = mk({ resetGen: 1, savedAt: 5 })
  it('the higher generation wins wholesale, in either argument order', () => {
    expect(mergeSaves(old, reset)).toEqual(reset)
    expect(mergeSaves(reset, old)).toEqual(reset)
  })
  it('equal generations merge as usual and keep the generation', () => {
    const m = mergeSaves(mk({ resetGen: 2, knowledge: ['a'] }), mk({ resetGen: 2, knowledge: ['b'] }))
    expect(m.resetGen).toBe(2)
    expect([...m.knowledge].sort()).toEqual(['a', 'b'])
  })
  it('parseSave defaults and sanitises resetGen', () => {
    expect(parseSave({ version: 1 })!.resetGen).toBe(0)
    expect(parseSave({ version: 1, resetGen: -3 })!.resetGen).toBe(0)
    expect(parseSave({ version: 1, resetGen: 4 })!.resetGen).toBe(4)
  })
})

describe('mergeSaves(...).rpg is associative (review I-1, seeded)', () => {
  const rpgSave = (rpg: Partial<RpgData>): SaveData => parseSave(mk({ rpg: { ...emptyRpg(), ...rpg } }))!
  const assoc = (a: SaveData, b: SaveData, c: SaveData) => [mergeSaves(mergeSaves(a, b), c).rpg, mergeSaves(a, mergeSaves(b, c)).rpg] as const
  const CHALK = 'theorist.chalkboard'
  const owned1 = [{ itemId: CHALK, at: 1 }]
  const eqChalk = { ...emptyRpg().equipped, sig1: CHALK }

  it('a class switch away and back on two other devices: (ab)c == a(bc), and the chalkboard shows', () => {
    const a = rpgSave({ classId: 'theorist', classAt: 1, purchases: owned1, equipped: eqChalk, equippedAt: 10 })
    const b = rpgSave({ classId: 'vlsi', classAt: 2, purchases: owned1 })
    const c = rpgSave({ classId: 'theorist', classAt: 3, purchases: owned1 })
    const [x, y] = assoc(a, b, c)
    expect(x).toEqual(y)
    expect(x.classId).toBe('theorist')
    expect(visibleItems('theorist', x).sig1).toBe(CHALK)
  })
  it('a sale on one device and a buy-back on another: (ab)c == a(bc), and the chalkboard shows', () => {
    const a = rpgSave({ classId: 'theorist', classAt: 0, purchases: owned1, equipped: eqChalk, equippedAt: 10 })
    const b = rpgSave({ classId: 'theorist', classAt: 0, purchases: owned1, sales: [{ itemId: CHALK, at: 2 }] })
    const c = rpgSave({ classId: 'theorist', classAt: 0, purchases: [...owned1, { itemId: CHALK, at: 3 }], sales: [{ itemId: CHALK, at: 2 }] })
    const [x, y] = assoc(a, b, c)
    expect(x).toEqual(y)
    expect(visibleItems('theorist', x).sig1).toBe(CHALK)
  })

  it('holds for 3000 random triples', () => {
    const r = rng(20261129)
    const items = [CHALK, 'theorist.globe', 'vlsi.layout-screen', 'rf.dish', 'shared.desk', 'shared.rug', 'gone.item']
    const classes = ['theorist', 'vlsi', 'rf'] as const
    const slots = ['sig1', 'sig4', 'sig3', 'desk', 'rug'] as const
    const n = (k: number) => Math.floor(r() * k)
    const evs = () => Array.from({ length: n(4) }, () => ({ itemId: items[n(items.length)], at: n(6) }))
    const side = (): SaveData => {
      const rpg: Partial<RpgData> = { purchases: evs(), sales: evs(), equipped: { ...emptyRpg().equipped } }
      for (const sl of slots) if (r() < 0.5) rpg.equipped![sl] = r() < 0.2 ? null : items[n(items.length)]
      if (r() < 0.7) { rpg.classId = classes[n(3)]; rpg.classAt = n(5) }
      if (r() < 0.7) rpg.equippedAt = n(5)
      return rpgSave(rpg)
    }
    let shownSome = 0
    for (let i = 0; i < 3000; i++) {
      const a = side(), b = side(), c = side()
      const [x, y] = assoc(a, b, c)
      expect(x).toEqual(y)
      // and the merge order never changes what is shown
      expect(visibleItems(x.classId ?? 'theorist', x)).toEqual(visibleItems(y.classId ?? 'theorist', y))
      if (Object.keys(visibleItems(x.classId ?? 'theorist', x)).length) shownSome++
    }
    expect(shownSome).toBeGreaterThan(100) // the generator does reach the interesting cases
  })
})
