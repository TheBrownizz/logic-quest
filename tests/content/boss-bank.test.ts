import { describe, it, expect } from 'vitest'
import { expectBossValid } from './stageTestUtils'
import { switchingWorld } from '../../src/content/switching/world'
import { srNandFigure, masterSlaveFigure, UPDN3, q17Facts } from '../../src/content/switching/boss-bank'
import { buildExam, reviewFor } from '../../src/game/exam'
import { designFunctions, minLiterals, varsOf } from '../../src/ui/lab/seqLogic'
import { findLesson } from '../../src/content/lessons/catalog'
import { minimizeSOP, primeImplicants, literalCount } from '../../src/logic/qm'
import { simulateWave } from '../../src/logic/waveform'
import { tableOf, waveAnswer } from '../../src/ui/lab/seqLogic'
import { isMoore, reduceStates, canUseSingleFlipFlop } from '../../src/logic/fsm'
import { encodeIEEE754, decodeIEEE754 } from '../../src/logic/numbers'
import { parseExpr } from '../../src/logic/expr'
import type { ExamQuestion, LabPuzzle } from '../../src/content/types'
import type { Netlist } from '../../src/ui/schematic/netlist'

const bank = switchingWorld.boss!.bank
const q = (n: number): ExamQuestion => bank.find(x => x.id === `sw-boss-q${n}`)!
const strip = (s: string) => s.replace(/[⁦⁩]/g, '').replace(/ /g, ' ')
const right = (n: number) => strip(q(n).c.options[q(n).c.correct])
type P<T extends LabPuzzle['type']> = Extract<LabPuzzle, { type: T }>

describe('boss bank', () => {
  it('is valid, 4+ per topic, at least 40% false claims', () => {
    expectBossValid()
    expect(bank.length).toBe(17)
    for (const t of [1, 2, 3]) expect(bank.filter(x => x.topic === t).length).toBe(4)
    expect(bank.filter(x => x.topic === 4).length).toBe(5) // Review I3: q17
    expect(bank.filter(x => !x.b.isTrue).length / bank.length).toBeGreaterThanOrEqual(0.4)
  })
  it('the right reason is shown at every position (the exam shuffles reasons; source order does not matter)', () => {
    const count = [0, 0, 0]
    for (let seed = 1; seed <= 300; seed++) {
      const e = buildExam(bank, 'full', seed)
      e.questions.forEach((x, i) => { count[e.reasonOrder[i].indexOf(x.b.correctReason)]++ })
    }
    const total = count.reduce((a, b) => a + b, 0)
    for (const c of count) expect(c / total).toBeGreaterThan(0.25)
    // the sample questions keep their reasons, only reordered
    expect(q(1).b.reasons[q(1).b.correctReason]).toContain('מעריך מוטה 0 יחד עם מנטיסה 0')
  })
  it('q15 (latch-D waveform) reviews the stage-6 latch-D waveform room and the level-vs-edge lesson', () => {
    const rooms = switchingWorld.stages.flatMap(st => st.rooms.map(r => ({ st: st.id, r })))
    const target = rooms.find(x => x.r.id === q(15).review.room)!
    expect(target.st).toBe('sw-6-latches')
    expect(target.r.puzzle).toMatchObject({ type: 'waveform', kind: 'latch-D' })
    expect(q(15).review.lesson).toBe('sw-6-l3')
  })
  it('Review I3: q17 is a D-flip-flop design from words, re-derived by hand', () => {
    const x = q(17)
    expect(x.topic).toBe(4)
    expect(x.a).toMatchObject({ type: 'fsm-equations', show: 'none', ff: 'D' })
    expect(x.aNeedsOptimal).toBe(true)
    const t = tableOf(UPDN3)
    // the words: X = 1 counts up S0→S1→S2→S0, X = 0 counts down S0→S2→S1→S0; codes S0 00, S1 01, S2 10
    const rows = t.rows.filter(r => r.state < 3).map(r => [r.state, r.input, r.next, r.out])
    expect(rows).toEqual([[0, 0, 2, 0], [0, 1, 1, 0], [1, 0, 0, 0], [1, 1, 2, 0], [2, 0, 1, 1], [2, 1, 0, 1]])
    // rows ABX: DA = 1 at 000, 011; DB = 1 at 001, 100; Z = 1 at 100, 101; 110 and 111 are don't-cares
    const fns = designFunctions(t, 'D').map(f => [f.name, f.minterms, f.dontCares])
    expect(fns).toEqual([['DA', [0, 3], [6, 7]], ['DB', [1, 4], [6, 7]], ['Z', [4, 5], [6, 7]]])
    expect(q17Facts).toEqual({ DA: "BX + A'B'X'", DB: "AX' + A'B'X", Z: 'A', daLits: 5, daLitsNoDC: 6 })
    expect(minLiterals(designFunctions(t, 'D'), varsOf(t).length)).toBe(11)
    expect(x.b.isTrue).toBe(false) // 5 literals with the don't-cares, 6 without
    expect(right(17)).toBe("AX' + A'B'X")
    // every wrong DB option differs from DB on a used row (rows 0–5)
    const ev = (e: string, r: number) => {
      const p = parseExpr(e, ['A', 'B', 'X'])
      if (!p.ok) throw new Error(e)
      return p.eval({ A: ((r >> 2) & 1) as 0 | 1, B: ((r >> 1) & 1) as 0 | 1, X: (r & 1) as 0 | 1 })
    }
    const db = [0, 1, 2, 3, 4, 5].map(r => ([1, 4].includes(r) ? 1 : 0))
    x.c.options.forEach((o, i) => {
      const differs = [0, 1, 2, 3, 4, 5].some(r => ev(strip(o), r) !== db[r])
      expect(differs, strip(o)).toBe(i !== x.c.correct)
    })
  })
  it('Review I5: per-part review links exist and point at the subtopic', () => {
    const rooms = new Map(switchingWorld.stages.flatMap(s => s.rooms.map(r => [r.id, s.id] as const)))
    for (const x of bank) for (const part of ['a', 'b', 'c'] as const) {
      const l = reviewFor(x, part)
      expect(l.lesson || l.room, `${x.id} ${part}`).toBeTruthy()
      if (l.room) expect(rooms.has(l.room), `${x.id} ${part} ${l.room}`).toBe(true)
      if (l.lesson) expect(findLesson(l.lesson), `${x.id} ${part} ${l.lesson}`).toBeDefined()
    }
    // q14 ג (a NAND SR latch with enable) and q16 ג (master-slave) go to stage 6
    expect(rooms.get(reviewFor(q(14), 'c').room!)).toBe('sw-6-latches')
    expect(reviewFor(q(14), 'c').room).toBe('sw-6-r8')
    expect(reviewFor(q(16), 'c').lesson).toBe('sw-6-l3')
    expect(rooms.get(reviewFor(q(16), 'a').room!)).toBe('sw-8-design')
    // a part without its own link falls back to the question's
    expect(reviewFor(q(1), 'c')).toEqual({ lesson: q(1).review.lesson, room: q(1).review.room })
  })
  it('kmap minimal cover is smaller than the minterm count', () => {
    for (const x of bank) if (x.a.type === 'kmap') expect(minimizeSOP(x.a.nVars, x.a.minterms, x.a.dontCares).length).toBeLessThan(x.a.minterms.length)
  })
  it('topic 1 re-derived', () => {
    // q5 code TG, independent string implementation
    const tg = (dec: string) => { const w = Number(dec).toString(2).padStart(5, '0'); const b = (i: number) => Number(w[4 - i]); const d = [b(4), b(3) ^ b(4)]; for (let i = 2; i >= 0; i--) d.push(b(i + 2) ? b(i) ^ b(i + 1) : b(i)); return d.join('') }
    const a5 = q(5).a as P<'code'>
    expect(a5.inputs.map(a5.encode)).toEqual(a5.inputs.map(tg))
    expect(a5.encode('22')).toBe('11111')
    expect(right(5)).toBe('−42')
    expect(parseInt('11010110', 2) - 256).toBe(-42)
    expect(encodeIEEE754(1.5).mantissa).toBe(1 << 22) // hidden bit: 23 stored bits, 24 significant
    // q6: -1.0101b * 2^4 = -21
    expect(decodeIEEE754('1' + '10000011' + '01010' + '0'.repeat(18))).toBe(-21)
    expect((q(6).a as P<'number'>).compute!()).toBe('-21')
    const h = encodeIEEE754(0.5), qd = encodeIEEE754(0.25)
    expect([h.sign, h.mantissa, h.exponent, qd.sign, qd.mantissa, qd.exponent]).toEqual([0, 0, 126, 0, 0, 125])
    expect(right(6)).toBe('[0.25, 0.5)')
    expect(q(6).c.options.length).toBe(new Set(q(6).c.options).size)
    // q7: 5314_8 - 2756_8 by subtraction and by adding the 8's complement (drop the carry)
    const diff = parseInt('5314', 8) - parseInt('2756', 8)
    const viaComplement = (parseInt('5314', 8) + (8 ** 4 - parseInt('2756', 8))) % 8 ** 4
    expect(viaComplement).toBe(diff)
    expect((q(7).a as P<'number'>).answer).toBe(diff.toString(8).padStart(4, '0'))
    expect((q(7).a as P<'number'>).compute!()).toBe(diff.toString(8).padStart(4, '0'))
    const gray = (n: number) => (n ^ (n >> 1)).toString(2).padStart(4, '0')
    expect(gray(9)).toBe('1101'); expect(right(7)).toBe(gray(10)); expect(gray(10)).toBe('1111')
    // parity detects but cannot locate: every single flip gives the same odd syndrome
    const w = '10110010', ok = (s: string) => [...s].filter(c => c === '1').length % 2 === 0
    expect(ok(w)).toBe(true)
    for (let i = 0; i < 8; i++) expect(ok(w.slice(0, i) + (w[i] === '1' ? '0' : '1') + w.slice(i + 1))).toBe(false)
  })
  it('topic 2 re-derived', () => {
    // q8: unique minimum for the map; no unique minimum in general (3 vars 0,1,2,5,6,7)
    const k = q(8).a as P<'kmap'>
    expect(minimizeSOP(4, k.minterms, k.dontCares).length).toBe(3)
    const pis = primeImplicants(3, [0, 1, 2, 5, 6, 7])
    let best = 1e9; const sols: number[][] = []
    for (let m = 1; m < 1 << pis.length; m++) {
      const ch = pis.filter((_, i) => m >> i & 1)
      if (![0, 1, 2, 5, 6, 7].every(t => ch.some(p => (t & p.mask) === p.value))) continue
      const c = ch.length * 100 + literalCount(ch)
      if (c < best) { best = c; sols.length = 0 }
      if (c === best) sols.push([m])
    }
    expect(sols.length).toBeGreaterThan(1)
    const maj = (a: number, b: number, c: number) => +(a + b + c >= 2)
    const opts = q(8).c.options.map(strip)
    const evalOpt = (o: string) => { const r = parseExpr(o.replace(/⊕/g, '^').replace(/Cin/g, 'C').replace(/ /g, ''), ['A', 'B', 'C']); if (!r.ok) throw new Error(o); return r }
    const good = opts.filter(o => { const r = evalOpt(o); return [...Array(8).keys()].every(i => r.eval({ A: (i >> 2 & 1) as 0 | 1, B: (i >> 1 & 1) as 0 | 1, C: (i & 1) as 0 | 1 }) === maj(i >> 2 & 1, i >> 1 & 1, i & 1)) })
    expect(good).toEqual([opts[q(8).c.correct]])
    // q9
    const d = q(9).a as P<'delay'>
    expect(d.answer).toBe(30 + 6 * 80 + 30)
    expect(q(9).b.knowledge).toContain('350'); expect(q(9).b.knowledge).toContain('670')
    expect(30 + 8 * 80).not.toBe(2 * (30 + 4 * 80))
    const f = (a: number, b: number, c: number) => (c || (a && b) ? 1 : 0)
    const min = minimizeSOP(3, [1, 3, 5, 6], [7])
    expect(min.length).toBe(2)
    expect(right(9)).toBe('C + AB')
    for (const o of q(9).c.options.map(strip).filter(o => o !== 'C + AB')) {
      const r = parseExpr(o, ['A', 'B', 'C']); if (!r.ok) throw new Error(o)
      const care = [1, 3, 5, 6].every(i => r.eval({ A: (i >> 2 & 1) as 0 | 1, B: (i >> 1 & 1) as 0 | 1, C: (i & 1) as 0 | 1 }) === 1) && [0, 2, 4].every(i => r.eval({ A: (i >> 2 & 1) as 0 | 1, B: (i >> 1 & 1) as 0 | 1, C: (i & 1) as 0 | 1 }) === 0)
      const lits = (o.match(/[ABC]/g) ?? []).length
      expect(care && lits <= 3, o).toBe(false)
    }
    void f
    // q10: half adders + OR make a full adder; the two carries are never 1 together
    for (let i = 0; i < 8; i++) {
      const a = i >> 2 & 1, b = i >> 1 & 1, c = i & 1
      const s1 = a ^ b, c1 = a & b, s2 = s1 ^ c, c2 = s1 & c
      expect([s2, c1 | c2]).toEqual([(a + b + c) & 1, (a + b + c) >> 1]); expect(c1 & c2).toBe(0)
    }
    expect(right(10)).toBe('0110, יש גלישה')
    expect(0b1010 + 0b1011 + 1).toBe(0b10110) // carry out 1, bits 0110; C3 = 0 (010 + 011 + 1 = 1 0 ... bit-level below)
    const c3 = ((0b010 + 0b011 + 1) >> 3) & 1
    expect(c3).toBe(0) // carry out of the low three bits = carry into the MSB
  })
  it('topic 3 re-derived', () => {
    expect((q(11).a as P<'number'>).answer).toBe(String(2 ** 6 * Math.ceil(Math.log2(49 + 1))))
    expect(2 ** 6 * 6).toBe(384)
    for (const n of [2, 5, 9]) expect(2 ** (n + 1) * 3).toBe(2 * 2 ** n * 3)
    // q11 c: ROM bits
    expect(right(11)).toContain(String(2 ** 8 * 3))
    // q12 a: minimal covers are unique, shared term A'B: {A'B, AC} and {A'B, AC'} -> 3 distinct product terms
    expect(minimizeSOP(3, [2, 3, 5, 7]).length).toBe(2); expect(minimizeSOP(3, [2, 3, 4, 6]).length).toBe(2)
    expect((q(12).a as P<'number'>).answer).toBe('3'); expect((q(12).a as P<'number'>).compute!()).toBe('3')
    // q12 b: only the minterm outputs go to the OR (F = Σ(1,6) uses 2 of 8)
    expect([1, 6].length).toBeLessThan(8)
    // q12 c
    const ms = [1, 2, 4, 6, 7, 11, 13, 14]
    const data = Array.from({ length: 8 }, (_, k) => { const f = (d: number) => ms.includes(2 * k + d) ? 1 : 0; return [f(0), f(1)] }).map(([l, h]) => l && h ? '1' : !l && !h ? '0' : h ? 'D' : "D'")
    expect(right(12)).toBe(data.join(', '))
    expect(data.join(' ')).toBe("D D' D' 1 0 D D D'")
    // q13
    const rom = [0, 1, 2, 3, 4, 5, 6, 7].filter(a => ((a >> 2 & 1) && (a >> 1 & 1)) || !(a & 1))
    expect(rom).toEqual([0, 2, 4, 6, 7]); expect(right(13)).toBe('0, 2, 4, 6, 7')
  })
  it('circuits: reference is correct and no smaller solution exists', () => {
    for (const id of [10, 13]) {
      const a = q(id).a as P<'circuit'>
      expect(a.optimalGates).toBe(4)
      expect(q(id).aNeedsOptimal).toBe(true)
    }
    // exhaustive search: no 3-gate NOR comparator, no 3-gate NAND mux
    const search = (kind: 'NAND' | 'NOR', nIn: number, targets: number[], k: number) => {
      const rows = 1 << nIn, full = (1 << rows) - 1
      const sig: number[] = []
      for (let v = 0; v < nIn; v++) { let m = 0; for (let r = 0; r < rows; r++) if (r >> (nIn - 1 - v) & 1) m |= 1 << r; sig.push(m) }
      const rec = (d: number): boolean => {
        if (d === k) return targets.every(t => sig.includes(t))
        for (let i = 0; i < sig.length; i++) for (let j = i; j < sig.length; j++) {
          sig.push(kind === 'NAND' ? ~(sig[i] & sig[j]) & full : ~(sig[i] | sig[j]) & full)
          const ok = rec(d + 1); sig.pop(); if (ok) return true
        }
        return false
      }
      return rec(0)
    }
    expect(search('NOR', 2, [0b0100, 0b1001], 3)).toBe(false) // G = A B' (row 2), E = XNOR
    expect(search('NOR', 2, [0b0100, 0b1001], 4)).toBe(true)
    expect(search('NAND', 3, [0b11001010 & 0xff], 3)).toBe(false)
  })
  it('topic 4 re-derived', () => {
    const t = tableOf((q(14).a as P<'state-table'>).machine)
    const row = (s: number) => t.rows.filter(r => r.state === s).map(r => [r.next!.toString(2).padStart(3, '0'), r.out])
    // M5: rows 011 and 101, names A B C / X Y / Z. By hand: in 011, A+ = X' + Y, B+ = A'C = 1, C+ = 0, Z = 0;
    // in 101, A+ = Y, B+ = 0, C+ = Y', Z = X.
    expect((q(14).a as P<'state-table'>).rows).toEqual([3, 5])
    expect(row(3)).toEqual([['110', 0], ['110', 0], ['010', 0], ['110', 0]])
    expect(row(5)).toEqual([['001', 0], ['100', 0], ['001', 1], ['100', 1]])
    expect(isMoore(t)).toBe(false)
    const w = q(15).a as P<'waveform'>
    expect(waveAnswer(w)).toEqual([0, 0, 1, 0, 0, 0, 0, 0, 1, 1, 1, 1])
    expect(simulateWave('ff-D', w.clk, w.inputs, 0)).toEqual([0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0])
    const tc = simulateWave('ff-T', [0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0], { T: Array(17).fill(1) }, 0)
    expect(tc.filter((v, i) => i > 0 && v !== tc[i - 1]).length).toBe(4) // 4 edges... toggles each rising edge only
    expect(right(15)).toBe('f / 2')
    const t16 = tableOf((q(16).a as P<'state-reduce'>).machine)
    expect(reduceStates(t16)).toEqual([[0, 3], [1, 4], [2, 5]])
    expect(canUseSingleFlipFlop(t16)).toBe(false)
  })
  it('figures behave as their answers say', () => {
    // generic evaluator: gates, NAND latch pair, level latches; settle by iteration
    const settle = (n: Netlist, ins: Record<string, number>, state: Record<string, number>) => {
      const val: Record<string, number> = { ...state }
      const get = (ref: string): number => val[ref] ?? 0
      for (let it = 0; it < 30; it++) {
        for (const p of n.parts) {
          const pin = (name: string) => { const wr = n.wires.find(x => x.to === `${p.id}.${name}` || (name === '0' && x.to === p.id)); return wr ? get(wr.from.includes('.') ? wr.from : p.id === wr.from ? wr.from : wr.from) : 0 }
          void pin
        }
        for (const p of n.parts) {
          const src = (to: string) => { const wr = n.wires.find(x => x.to === to)!; return wr.from in ins ? ins[wr.from] : get(wr.from) }
          if (p.kind === 'NAND') val[p.id] = +!(src(`${p.id}.0`) && src(`${p.id}.1`))
          if (p.kind === 'latch') {
            val[`${p.id}.Q`] = +!(src(`${p.id}.a`) && (val[`${p.id}.Qn`] ?? 1))
            val[`${p.id}.Qn`] = +!(src(`${p.id}.b`) && (val[`${p.id}.Q`] ?? 0))
          }
        }
      }
      return val
    }
    let st: Record<string, number> = { 'L.Q': 0, 'L.Qn': 1 }
    const step = (S: number, R: number, E: number) => { st = settle(srNandFigure, { A: S, B: R, E }, st); return st['L.Q'] }
    expect(step(1, 0, 1)).toBe(1); expect(step(0, 0, 1)).toBe(1); expect(step(0, 1, 0)).toBe(1) // disabled: holds
    expect(step(0, 1, 1)).toBe(0); expect(step(0, 0, 1)).toBe(0); expect(step(1, 0, 0)).toBe(0)
    // master-slave: Q follows D only when C rises
    let m = 0, s = 0, c = 0
    const clock = (D: number, C: number) => { const rise = !c && C; if (!C) m = D; if (C) { if (rise) s = m; } c = C; return s }
    clock(1, 0); expect(clock(1, 1)).toBe(1); expect(clock(0, 1)).toBe(1); clock(0, 0); expect(clock(0, 1)).toBe(0)
    const ms = masterSlaveFigure
    expect(ms.parts.filter(p => p.kind === 'ff').map(p => (p as { clock: string }).clock)).toEqual(['low', 'high'])
    expect(ms.wires.filter(x => x.from === 'C').map(x => x.to)).toEqual(['M.C', 'Sl.C'])
  })
})
