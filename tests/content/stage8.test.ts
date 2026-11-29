import { describe, it, expect } from 'vitest'
import { expectStageValid } from './stageTestUtils'
import { expectFullLesson, expectLessonsValid } from './lessonTestUtils'
import { CNT4, CNT4X, DET00, DET01, DET010, DET101, DET11, DOWN4, MOD3X, SIX4, FIVE3, MOD3, PAR4, SIX3, TOG1, ffCount } from '../../src/content/switching/stage8-rooms'
import { formatSOP, minimizeSOP } from '../../src/logic/qm'
import { askedRows, designFunctions, minLiterals, tableOf, varsOf } from '../../src/ui/lab/seqLogic'
import { reduceStates, canUseSingleFlipFlop } from '../../src/logic/fsm'
import { nextState } from '../../src/logic/sequential'
import type { Claim, Mcq } from '../../src/content/types'
import type { Lesson, Step } from '../../src/content/lessons/types'

const stage = expectStageValid('sw-8-design')
const lessons = expectLessonsValid('sw-8-design')
const clean = (s: string) => s.replace(/[\u2066-\u2069]/g, '').replace(/\u00A0/g, ' ')
const card = (id: string) => stage.cards.find(c => c.id === id)!
const mcqText = (id: string) => { const c = card(id) as Mcq; return clean(c.options[c.correct]) }
const rows = (m: Parameters<typeof tableOf>[0]) => tableOf(m).rows.map(r => [r.state, r.input, r.next, r.out])
const fns = (m: Parameters<typeof tableOf>[0], ff: 'D' | 'T' | 'JK') => designFunctions(tableOf(m), ff).map(f => [f.name, f.minterms, f.dontCares])
const lit = (m: Parameters<typeof tableOf>[0], ff: 'D' | 'T' | 'JK') => minLiterals(designFunctions(tableOf(m), ff), varsOf(tableOf(m)).length)
/** Output string of a machine from state `s0` for input bits. */
function run(m: Parameters<typeof tableOf>[0], s0: number, bits: string): string {
  const t = tableOf(m)
  const n = 1 << t.inputs.length
  let s = s0, o = ''
  for (const ch of bits) { const r = t.rows[s * n + Number(ch)]; o += r.out; s = r.next! }
  return o
}
const everyString = (len: number) => Array.from({ length: 1 << len }, (_, i) => i.toString(2).padStart(len, '0'))

describe('stage 8: structure', () => {
  it('counts, sample rooms kept, lessons', () => {
    expect(stage.rooms.slice(0, 2).map(r => r.id)).toEqual(['sw-8-r1', 'sw-8-r2'])
    expect(stage.rooms.length).toBeGreaterThanOrEqual(6)
    expect(stage.rooms.some(x => x.id === 'sw-8-r11')).toBe(true)
    expect(stage.cards.length).toBeGreaterThanOrEqual(15)
    const claims = stage.cards.filter((c): c is Claim => c.kind === 'claim')
    expect(claims.filter(c => !c.isTrue).length / claims.length).toBeGreaterThanOrEqual(0.4)
    expect(stage.cards.filter(c => c.kind === 'mcq').length).toBeGreaterThanOrEqual(5)
    expect(lessons.map(l => l.id)).toEqual(['sw-8-l1', 'sw-8-l2', 'sw-8-l3'])
    for (const l of lessons) {
      expectFullLesson(l)
      let run = 0
      for (const s of l.steps) {
        run = s.kind === 'explain' ? run + 1 : 0
        expect(run, `${l.id}`).toBeLessThanOrEqual(2)
        if (s.kind === 'explain') expect(s.text.trim().split(/\s+/).length, `${l.id}/${s.id}`).toBeLessThanOrEqual(60)
      }
    }
  })
  it('room kinds cover the content list', () => {
    const kinds = stage.rooms.map(r => r.puzzle.type)
    for (const k of ['state-table', 'fsm-equations', 'state-reduce', 'kmap', 'number']) expect(kinds).toContain(k)
    expect(stage.rooms.some(r => r.puzzle.type === 'fsm-equations' && r.puzzle.ff === 'T')).toBe(true)
    expect(stage.rooms.some(r => r.puzzle.type === 'fsm-equations' && r.puzzle.ff === 'JK')).toBe(true)
  })
})

describe('stage 8: answers re-derived by hand', () => {
  it('detector tables (rows A,B..X: state, input, next, out)', () => {
    // "11": S1 means the last input was 1; Z only in S1 with X=1
    expect(rows(DET11)).toEqual([[0, 0, 0, 0], [0, 1, 1, 0], [1, 0, 0, 0], [1, 1, 1, 1]])
    // "01": S1 = the last input was 0; Z in S1 with X=1
    expect(rows(DET01)).toEqual([[0, 0, 1, 0], [0, 1, 0, 0], [1, 0, 1, 0], [1, 1, 0, 1]])
    // "00": S1 means the last input was 0; Z in S1 with X=0
    expect(rows(DET00)).toEqual([[0, 0, 1, 0], [0, 1, 0, 0], [1, 0, 1, 1], [1, 1, 0, 0]])
    // "010" with overlap: S0 -0-> S1, -1-> S0; S1 -0-> S1, -1-> S2; S2 -0-> S1 with Z (the 0 starts a new 010), -1-> S0
    expect(rows(DET010).slice(0, 6)).toEqual([[0, 0, 1, 0], [0, 1, 0, 0], [1, 0, 1, 0], [1, 1, 2, 0], [2, 0, 1, 1], [2, 1, 0, 0]])
    expect(run(DET010, 0, '01010')).toBe('00101')
    // "101": S0 -0-> S0, S0 -1-> S1, S1 -0-> S2, S1 -1-> S1, S2 -0-> S0, S2 -1-> S1 with Z; code 3 unused
    expect(rows(DET101).slice(0, 6)).toEqual([[0, 0, 0, 0], [0, 1, 1, 0], [1, 0, 2, 0], [1, 1, 1, 0], [2, 0, 0, 0], [2, 1, 1, 1]])
    expect(tableOf(DET101).rows.slice(6).every(r => r.next === null)).toBe(true)
  })
  it('D covers by hand (index = A B X as a binary number)', () => {
    // 101: B+ =1 when next is S1 (X=1 from every state): rows 1,3,5 ; A+ =1 only for S1,X=0 (row 2); Z only row 5; rows 6,7 free
    expect(fns(DET101, 'D')).toEqual([['DA', [2], [6, 7]], ['DB', [1, 3, 5], [6, 7]], ['Z', [5], [6, 7]]])
    expect(lit(DET101, 'D')).toBe(2 + 1 + 2) // DA = BX', DB = X, Z = AX
    // 010: A+ =1 only for S1,X=1 (row 3, dc 6,7) = BX; B+ = 1 when the next state is S1, i.e. every X=0 row (0,2,4, dc 6) = X'; Z row 4 (dc 6,7) = AX'
    expect(fns(DET010, 'D')).toEqual([['DA', [3], [6, 7]], ['DB', [0, 2, 4], [6, 7]], ['Z', [4], [6, 7]]])
    expect(lit(DET010, 'D')).toBe(2 + 1 + 2)
    // mod 3 sample: D total 10 (as in the shell test)
    expect(lit(MOD3, 'D')).toBe(10)
  })
  it('T covers of the mod-4 counter: A flips on rows 011 and 111, B flips whenever X=1', () => {
    expect(fns(CNT4, 'T')).toEqual([['TA', [3, 7], []], ['TB', [1, 3, 5, 7], []], ['Z', [6, 7], []]])
    expect(lit(CNT4, 'T')).toBe(2 + 1 + 2) // TA = BX, TB = X, Z = AB
    expect(fns(TOG1, 'T')).toEqual([['TA', [1, 3], []], ['Z', [2, 3], []]])
    expect(lit(TOG1, 'T')).toBe(1 + 1)
  })
  it('mod-4 counter with an XOR output gate (sequential plus combinational)', () => {
    // Z = 1 when the count is 1 or 2: rows (A B X) 010,011,100,101 = 2,3,4,5; Z = A'B + AB' (4 literals), TA = BX, TB = X
    expect(fns(CNT4X, 'T')).toEqual([['TA', [3, 7], []], ['TB', [1, 3, 5, 7], []], ['Z', [2, 3, 4, 5], []]])
    expect(lit(CNT4X, 'T')).toBe(2 + 1 + 4)
    expect(mcqText('sw-8-c20')).toBe("A'B + AB'")
  })
  it('down-counter (r7) and the mod-3 counter with an output gate (r11), T covers by hand', () => {
    // down-counter, X=1 rows 001 (00->11), 011 (01->00), 101 (10->01), 111 (11->10): A flips in 001 and 101, B flips in all four; Z in S0
    expect(fns(DOWN4, 'T')).toEqual([['TA', [1, 5], []], ['TB', [1, 3, 5, 7], []], ['Z', [0, 1], []]])
    expect(lit(DOWN4, 'T')).toBe(2 + 1 + 2) // TA = B'X, TB = X, Z = A'B'
    // mod-3 with a gate: 001 (00->01) B flips; 011 (01->10) A and B flip; 101 (10->00) A flips; 110,111 unused; Z in S1,S2 (rows 2-5)
    expect(fns(MOD3X, 'T')).toEqual([['TA', [3, 5], [6, 7]], ['TB', [1, 3], [6, 7]], ['Z', [2, 3, 4, 5], [6, 7]]])
    expect(lit(MOD3X, 'T')).toBe(4 + 2 + 2) // TA = BX + AX, TB = A'X, Z = A + B (code 11 is free)
    expect(reduceStates(tableOf(SIX4))).toEqual([[0, 2], [1], [3, 4], [5]])
  })
  it('JK covers of the mod-3 counter by hand', () => {
    // rows 000 001 010 011 100 101; A: 0 0 0 1 1 0 (next A), B: 0 0 1 0 0 0 ... see derivation in the report
    expect(fns(MOD3, 'JK')).toEqual([
      ['JA', [3], [4, 5, 6, 7]], ['KA', [5], [0, 1, 2, 3, 6, 7]],
      ['JB', [1], [2, 3, 6, 7]], ['KB', [3], [0, 1, 4, 5, 6, 7]],
      ['Z', [4, 5], [6, 7]],
    ])
    expect(lit(MOD3, 'JK')).toBe(2 + 1 + 2 + 1 + 1) // JA = BX, KA = X, JB = A'X, KB = X, Z = A
  })
  it('partitions', () => {
    expect(reduceStates(tableOf(FIVE3))).toEqual([[0], [1, 3], [2, 4]])
    expect(reduceStates(tableOf(PAR4))).toEqual([[0, 2], [1, 3]])
    expect(reduceStates(tableOf(SIX3))).toEqual([[0, 3], [1, 4], [2, 5]])
    expect(canUseSingleFlipFlop(tableOf(PAR4))).toBe(true)
    expect(canUseSingleFlipFlop(tableOf(SIX3))).toBe(false)
  })
  it('flip-flop counts: ceil(log2 n)', () => {
    expect([2, 3, 4, 5, 6, 8, 9, 11].map(ffCount)).toEqual([1, 2, 2, 3, 3, 3, 4, 4])
    const r10 = stage.rooms.find(r => r.id === 'sw-8-r10')!.puzzle
    if (r10.type !== 'number') throw new Error('r10')
    expect([r10.answer, r10.compute!()]).toEqual(['2', '2']) // 4 - 2
  })
})

describe('stage 8: claims, by simulation', () => {
  const t = (id: string) => (card(id) as Claim).isTrue
  it('truth values', () => {
    expect(['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9', 'c10', 'c11', 'c12'].map(c => t(`sw-8-${c}`)))
      .toEqual([true, true, false, true, false, false, true, false, false, true, false, true])
  })
  it('c2 D follows its input; c3 T holds only with T=0; c11 JK 0 to 1 works with K free', () => {
    for (const q of [0, 1] as const) for (const d of [0, 1] as const) expect(nextState('D', q, [d])).toBe(d)
    expect(nextState('T', 1, [0])).toBe(1)
    expect(nextState('T', 1, [1])).toBe(0)
    expect(nextState('JK', 0, [1, 0])).toBe(1)
    expect(nextState('JK', 0, [1, 1])).toBe(1)
  })
  it('c6 and c13: 5 states fit 3 bits, 9 states need 4', () => {
    expect(2 ** 3 >= 5 && 2 ** 2 < 5).toBe(true)
    expect(mcqText('sw-8-c13')).toBe('4')
    expect(2 ** 3 < 9 && 2 ** 4 >= 9).toBe(true)
  })
  it('c7/c8/c9: equivalent states agree on every output string; same outputs alone do not suffice', () => {
    for (const len of [1, 2, 3, 4, 5, 6]) for (const w of everyString(len)) {
      expect(run(SIX3, 0, w)).toBe(run(SIX3, 3, w)) // S0 ~ S3
      expect(run(SIX3, 2, w)).toBe(run(SIX3, 5, w)) // S2 ~ S5
      expect(run(PAR4, 0, w)).toBe(run(PAR4, 2, w))
    }
    // c8: S0 and S2 of SIX3 have the same outputs on one input (0,0), yet differ on "01"... found by search
    expect(tableOf(SIX3).rows[0].out).toBe(tableOf(SIX3).rows[4].out)
    expect(everyString(3).some(w => run(SIX3, 0, w) !== run(SIX3, 2, w))).toBe(true)
  })
  it('c10 two classes mean one flip-flop; c12 the overlapping detector fires twice on 10101', () => {
    expect(ffCount(reduceStates(tableOf(PAR4)).length)).toBe(1)
    expect(run(DET101, 0, '10101')).toBe('00101')
  })
})

describe('stage 8: cards, by hand', () => {
  it('equations and numbers', () => {
    expect(mcqText('sw-8-c14')).toBe('X') // B+ = X
    expect(mcqText('sw-8-c15')).toBe('BX') // TA of the counter
    expect(mcqText('sw-8-c16')).toBe('J = x, K = 1') // 1 -> 0
    expect(mcqText('sw-8-c18')).toBe('2') // 3 classes
    expect(mcqText('sw-8-c19')).toBe('AX') // Z, rows 110/111 free
  })
  it('c17: 1101011 through the 101 detector, with and without overlap', () => {
    // S0 -1-> S1 0; -1-> S1 0; -0-> S2 0; -1-> S1 Z=1; -0-> S2 0; -1-> S1 Z=1; -1-> S1 0
    expect(run(DET101, 0, '1101011')).toBe('0001010')
    expect(mcqText('sw-8-c17')).toBe('0001010')
    // without overlap the 1 after a detection restarts from S0: 0001000
    expect((card('sw-8-c17') as Mcq).options.map(clean)).toContain('0001000')
  })
  it('every MCQ has six distinct options', () => {
    for (const c of stage.cards) if (c.kind === 'mcq') expect(new Set(c.options).size).toBe(6)
  })
})

describe('stage 8: lessons', () => {
  const chk = (l: Lesson, id: string) => l.steps.find(s => s.id === id) as Extract<Step, { kind: 'check' }>
  const num = (l: Lesson, id: string) => (l.steps.find(s => s.id === id) as Extract<Step, { kind: 'check-number' }>).compute()
  const opt = (l: Lesson, id: string) => clean(chk(l, id).options[chk(l, id).correct])
  const q = (l: Lesson, id: string) => { const x = l.skipQuiz.find(s => s.id === id)!; return clean(x.options[x.correct]) }
  it('l1', () => {
    const l = lessons[0]
    expect(opt(l, 'z-after')).toBe('Z = 1 ונשארים ב-S1') // S1, X=1: row 11 -> next 1, Z 1
    expect(opt(l, 'da')).toBe('X')
    expect(opt(l, 'ov-s2')).toBe('S1') // 01 then 0 completes 010; that 0 starts a new one
    expect(opt(l, 'da010')).toBe('BX') // cells 3 and 7 differ in A only
    expect([q(l, 'q2'), q(l, 'q3'), q(l, 'q4'), q(l, 'q6'), q(l, 'q7')]).toEqual(['1', '8', "X'", 'S0', 'AX'])
    const pick = l.steps.find(s => s.id === 'map-da') as Extract<Step, { kind: 'widget' }>
    expect(pick.goal).toEqual({ kind: 'pick', cells: [3, 7] })
  })
  it('l2', () => {
    const l = lessons[1]
    expect(opt(l, 't-need')).toBe('T = 1')
    expect(num(l, 'hold')).toBe('0')
    expect(opt(l, 'after3')).toBe('S3') // 0 -> 1 -> 2 -> 3
    expect(opt(l, 'jk-hold')).toBe('J = x, K = 0')
    expect(opt(l, 'jk-row')).toBe('JA = 1, KB = 1') // S1 -> S2: A 0->1 (J=1), B 1->0 (K=1)
    expect([q(l, 'q2'), q(l, 'q3'), q(l, 'q5'), q(l, 'q6')]).toEqual(['T = 1', 'J = x, K = 1', 'X', 'J = 0, K = x'])
  })
  it('l3', () => {
    const l = lessons[2]
    expect(opt(l, 'step0')).toBe('{S0, S2, S3, S5} {S1, S4}') // Z=1 in S1 and S4
    expect(opt(l, 'split')).toContain('מפצלים') // S0 -0-> S1 (Z=1 group), S2 -0-> S5 (Z=0 group)
    expect(num(l, 'classes')).toBe('3')
    expect(num(l, 'ff-after')).toBe('2')
    expect(opt(l, 'one-ff')).toMatch(/^כן/)
    expect([q(l, 'q1'), q(l, 'q2'), q(l, 'q3'), q(l, 'q6')]).toEqual(['3', '3', '4', '1'])
  })
  /** Whitespace collapsed and dropped around operators, so spacing or a line break cannot hide a giveaway. */
  const norm = (t: string) => t.replace(/\s+/g, ' ').replace(/ ?([=→+,{}·]) ?/g, '$1').trim()
  /** Every `{…}` group of a text, each with its members sorted (so `{S2, S0}` matches `{S0, S2}`). */
  const groupKey = (members: string[]) => [...members].map(m => m.trim()).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).join(',')
  const groupsIn = (t: string) => new Set([...t.matchAll(/\{([^{}]*)\}/g)].map(m => groupKey(m[1].split(','))))
  it('the giveaway guard sees through spacing and member order', () => {
    expect(norm('DA  =  B X\'\n+ A')).toBe(norm("DA = B X' + A"))
    expect(norm('01 1 →\n 10  0')).toBe(norm('01 1 → 10 0'))
    expect(groupsIn(clean('קבוצה { S2 ,S0, S10 } ושם')).has(groupKey(['S0', 'S2', 'S10']))).toBe(true)
  })
  it('lessons never state any room\'s full answer (rows, equation sets, partitions)', () => {
    const strs = (v: unknown): string[] => typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(strs) : v && typeof v === 'object' ? Object.values(v).flatMap(strs) : []
    const raw = clean(strs(lessons).join('\n'))
    const text = norm(raw)
    const groups = groupsIn(raw)
    const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const bin = (v: number, n: number) => v.toString(2).padStart(n, '0')
    for (const room of stage.rooms) {
      const p = room.puzzle
      if (p.type === 'state-table') {
        const t = tableOf(p.machine)
        const all = askedRows(t, p.rows).map(r => norm(`${bin(r.state, t.stateBits)} ${r.input} → ${bin(r.next!, t.stateBits)} ${r.out}`))
        expect(all.every(x => text.includes(x)), `${room.id}: every row of its table appears in a lesson`).toBe(false)
      } else if (p.type === 'fsm-equations') {
        const t = tableOf(p.machine)
        const vars = varsOf(t)
        const eqs = designFunctions(t, p.ff ?? 'D').map(f => ({ f, text: `${f.name} = ${formatSOP(minimizeSOP(vars.length, f.minterms, f.dontCares), vars)}` }))
        const found = (e: { text: string }) => new RegExp(esc(norm(e.text)) + "(?![A-Za-z'])").test(text)
        expect(eqs.every(found), `${room.id}: the full equation set appears in a lesson`).toBe(false)
        for (const e of eqs) if (e.f.kind === 'ff' && e.text.split('=')[1].replace(/[^A-Za-z]/g, '').length >= 2) expect(found(e), `${room.id}: ${e.text} appears in a lesson`).toBe(false)
      } else if (p.type === 'state-reduce') {
        const part = reduceStates(tableOf(p.machine))
        for (const grp of part.filter(x => x.length > 1)) {
          const members = grp.map(x => `S${x}`)
          expect(groups.has(groupKey(members)), `${room.id}: group {${members.join(', ')}} appears in a lesson (in some order)`).toBe(false)
        }
      }
    }
    // and the practice step of lesson 1 uses the 010 machine, not the 101 machine of r4-r6
    const pick = lessons[0].steps.find(x => x.id === 'map-da') as Extract<Step, { kind: 'widget' }>
    expect(JSON.stringify(pick.config)).toContain('[3]')
  })
  it('no check depends on a stage-7 room, and l3 points back to stage 7', () => {
    const text = JSON.stringify(lessons)
    expect(text).not.toMatch(/sw-7-r\d/)
    expect(clean((lessons[2].steps[0] as Extract<Step, { kind: 'explain' }>).text)).toContain('בשלב 7')
  })
})
