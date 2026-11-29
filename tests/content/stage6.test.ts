import { describe, it, expect } from 'vitest'
import { expectStageValid } from './stageTestUtils'
import { lessonsForStage } from '../../src/content/lessons/catalog'
import { validateWaveConfig, simulateWave } from '../../src/logic/waveform'
import { nextState } from '../../src/logic/sequential'
import * as lt from '../../src/ui/lessons/widgets/latchToyLogic'
import type { Bit } from '../../src/logic/boolean'
import type { Netlist } from '../../src/ui/schematic/netlist'
import type { Claim, Mcq, Room } from '../../src/content/types'

const stage = expectStageValid('sw-6-latches')
const card = <T,>(id: string) => stage.cards.find(c => c.id === id) as unknown as T
const room = (id: string): Room => stage.rooms.find(r => r.id === id)!
const B = (s: string): Bit[] => s.split('').map(Number) as Bit[]

describe('stage 6: independent re-derivation of every verdict', () => {
  const nor: lt.LatchToyConfig = { kind: 'SR-NOR' }
  const run = (c: lt.LatchToyConfig, steps: Array<[string, Bit]>, q0: Bit = 0) =>
    steps.reduce((s, [n, v]) => lt.setInput(s, c, n, v), lt.initial({ ...c, q0 }))

  it('claims', () => {
    const truth: Record<string, boolean> = {}
    // c1, c10: JK table
    truth['sw-6-c1'] = [0, 1].every(q => nextState('JK', q as Bit, [1, 1]) === q)
    // c2: NOR 00 holds both values
    truth['sw-6-c2'] = [1, 0].every(q => { const s = run(nor, [['S', q as Bit], ['R', q ? 0 : 1], ['S', 0], ['R', 0]]); return s.q === q && !s.indeterminate })
    // c3: forbidden then release is indeterminate (not the old value)
    // (releasing ONE input first leaves a defined set/reset; only a simultaneous release is undefined)
    truth['sw-6-c3'] = (() => { const s = lt.setInputs(run(nor, [['S', 1], ['S', 0], ['S', 1], ['R', 1]]), nor, { S: 0, R: 0 }); return !s.indeterminate })()
    expect(run(nor, [['S', 1], ['R', 1], ['S', 0]]).indeterminate).toBeFalsy()
    // c4: NAND forbidden = both inputs 0; c5: 11 holds
    const nand: lt.LatchToyConfig = { kind: 'SR-NAND' }
    truth['sw-6-c4'] = lt.isForbiddenInput(nand, { S: 0, R: 0 }) && !lt.isForbiddenInput(nand, { S: 1, R: 1 }) && !lt.isForbiddenInput(nand, { S: 0, R: 1 })
    truth['sw-6-c5'] = run(nand, [['S', 1]], 0).q === 1 && run(nand, [['S', 1], ['R', 1]], 0).q === 1 && run(nand, [], 0).q === 1 && lt.initial({ ...nand, q0: 0 }).q === 1
    // c6: D latch core S = D.E, R = D'.E is never both 1
    truth['sw-6-c6'] = [0, 1].some(d => [0, 1].some(e => (d & e) === 1 && ((d ^ 1) & e) === 1))
    // c7: E = 0 holds for any D toggling
    const dl: lt.LatchToyConfig = { kind: 'D' }
    truth['sw-6-c7'] = [0, 1].every(q0 => {
      let s = run(dl, [['E', 1], ['D', q0 as Bit], ['E', 0]])
      for (const d of [0, 1, 0, 1] as Bit[]) s = lt.setInput(s, dl, 'D', d)
      return s.q === q0
    })
    // c8: the FF changes only at rising edges, whatever D does while CLK = 1
    const clk = B('0011100110011100'), D = B('0110111100110111')
    const ff = simulateWave('ff-D', clk, { D }, 0)
    truth['sw-6-c8'] = ff.every((q, i) => i === 0 || q === ff[i - 1] || (clk[i - 1] === 0 && clk[i] === 1)) ? false : true
    // c9, c10
    truth['sw-6-c9'] = nextState('T', 0, [1]) === 1 && nextState('T', 1, [1]) === 0
    truth['sw-6-c10'] = nextState('JK', 0, [0, 1]) === 0 && nextState('JK', 1, [0, 1]) === 0
    // c11: J=K=E=1 races; settling to one stable toggle is false
    truth['sw-6-c11'] = !lt.isRacing({ kind: 'JK' }, { J: 1, K: 1, E: 1 })
    // c12: master-slave (own reference model) equals the FF on the same trace
    const ms = (() => { let m: Bit = 0, s: Bit = 0; return clk.map((c, i) => { if (!c) m = D[i]; else s = m; return s }) })()
    const ffq = simulateWave('ff-D', clk, { D }, 0)
    truth['sw-6-c12'] = ms.every((v, i) => v === ffq[i]) && ms.every((q, i) => i === 0 || q === ms[i - 1] || (clk[i - 1] === 0 && clk[i] === 1))
    // c13: gated SR with E = 0 ignores S
    truth['sw-6-c13'] = run({ kind: 'SR-NOR', enable: true }, [['S', 1]]).q === 1
    // c14: gated NAND active-high, S=R=E=1 forbidden, S=1 alone sets
    const gn: lt.LatchToyConfig = { kind: 'SR-NAND', enable: true }
    truth['sw-6-c14'] = lt.isForbiddenInput(gn, { S: 1, R: 1, E: 1 }) && run(gn, [['E', 1], ['S', 1]]).q === 1 && !lt.isForbiddenInput(gn, { S: 1, R: 1, E: 0 })
    for (const [id, v] of Object.entries(truth)) expect(card<Claim>(id).isTrue, id).toBe(v)
    expect(Object.keys(truth).length).toBe(stage.cards.filter(c => c.kind === 'claim').length)
  })

  it('MCQs', () => {
    const bitsOf = (o: string) => o.replace(/[⁦⁩]/g, '')
    const CLK = B('0011100110011100'), D = B('0110111100110111'), T = B('0110111100001110')
    const c16 = card<Mcq>('sw-6-c16'), c17 = card<Mcq>('sw-6-c17')
    expect(bitsOf(c16.options[c16.correct])).toBe(simulateWave('ff-D', CLK, { D }, 0).join(''))
    expect(bitsOf(c17.options[c17.correct])).toBe(simulateWave('ff-T', CLK, { T }, 0).join(''))
    for (const c of [c16, c17]) expect(new Set(c.options).size).toBe(6)
    // the trace fed to those two cards really has a latch-vs-FF difference
    expect(simulateWave('latch-D', CLK, { D }, 0).join('')).not.toBe(simulateWave('ff-D', CLK, { D }, 0).join(''))
    // c15: gates of the standard gated NAND latch (room r8's netlist)
    const r8 = (room('sw-6-r8').puzzle as { schematic: Netlist }).schematic
    const count = r8.parts.reduce((n, p) => n + (p.kind === 'NAND' ? 1 : p.kind === 'latch' && p.gate === 'NAND' ? 2 : 0), 0)
    expect(card<Mcq>('sw-6-c15').options[card<Mcq>('sw-6-c15').correct]).toBe(String(count))
    // c19: the SR-NOR forbidden input
    expect(lt.isForbiddenInput({ kind: 'SR-NOR' }, { S: 1, R: 1 })).toBe(true)
    expect(card<Mcq>('sw-6-c19').options[card<Mcq>('sw-6-c19').correct]).toContain('S = 1, R = 1'.replace(/ /g, ' '))
    // c20: JK at 11 from Q = 0
    expect(card<Mcq>('sw-6-c20').options[card<Mcq>('sw-6-c20').correct]).toContain(`Q = ${nextState('JK', 0, [1, 1])}`)
    for (const c of stage.cards.filter((x): x is Mcq => x.kind === 'mcq')) expect(new Set(c.options).size, c.id).toBe(6)
  })
})

/** A tiny netlist evaluator (independent of the geometry code): returns Q after settling, or 'osc' when it never settles. */
function evalNet(n: Netlist, inp: Record<string, Bit>, q0: Bit): { q: Bit | 'osc'; qn: Bit | 'osc' } {
  const v = new Map<string, Bit>()
  const get = (ref: string): Bit => {
    const [id, pin] = ref.split('.')
    const p = n.parts.find(x => x.id === id)!
    if (p.kind === 'in') return inp[p.label]
    if (p.kind === 'latch') return v.get(`${id}.${pin ?? 'Q'}`) ?? ((pin === 'Qn' ? q0 ^ 1 : q0) as Bit)
    return v.get(id) ?? 0
  }
  const ins = (id: string, pin: string): Bit => { const w = n.wires.find(x => x.to === `${id}.${pin}` || (pin === '0' && x.to === id))!; return get(w.from) }
  const seen: string[] = []
  for (let it = 0; it < 45; it++) {
    const next = new Map(v)
    const settling = it < 5 // first let the gates in front of the latch settle, the latch itself keeps q0
    for (const p of n.parts) {
      if (p.kind === 'AND' || p.kind === 'NAND' || p.kind === 'NOT') {
        const k = p.kind === 'NOT' ? 1 : p.inputs ?? 2
        const xs = Array.from({ length: k }, (_, i) => ins(p.id, String(i)))
        const a = p.kind === 'NOT' ? (xs[0] ^ 1) : xs.every(x => x === 1) ? 1 : 0
        next.set(p.id, (p.kind === 'NAND' ? a ^ 1 : a) as Bit)
      } else if (p.kind === 'latch' && !settling) {
        const a = ins(p.id, 'a'), b = ins(p.id, 'b')
        const q = get(`${p.id}.Q`), qn = get(`${p.id}.Qn`)
        const f = (x: Bit, y: Bit): Bit => (p.gate === 'NOR' ? (x | y) ^ 1 : (x & y) ^ 1) as Bit
        next.set(`${p.id}.Q`, f(a, qn)); next.set(`${p.id}.Qn`, f(b, q))
      }
    }
    for (const [k, x] of next) v.set(k, x)
    seen.push(JSON.stringify([...v.entries()].sort()))
  }
  const last = seen[seen.length - 1]
  if (seen[seen.length - 2] !== last) return { q: 'osc', qn: 'osc' }
  const L = n.parts.find(p => p.kind === 'latch')!.id
  return { q: v.get(`${L}.Q`)!, qn: v.get(`${L}.Qn`)! }
}

describe('stage 6: identify schematics behave like their answer', () => {
  const net = (id: string) => (room(id).puzzle as { schematic: Netlist }).schematic
  it('sw-6-r2 is a D latch (transparent when E = 1, holds when E = 0)', () => {
    for (const q0 of [0, 1] as Bit[]) {
      for (const d of [0, 1] as Bit[]) {
        expect(evalNet(net('sw-6-r2'), { D: d, E: 1 }, q0).q).toBe(d)
        expect(evalNet(net('sw-6-r2'), { D: d, E: 0 }, q0).q).toBe(q0)
      }
    }
  })
  it('sw-6-r7 is a level JK latch: set, reset, hold, and a race at J = K = 1', () => {
    const n = net('sw-6-r7')
    for (const q0 of [0, 1] as Bit[]) {
      expect(evalNet(n, { J: 1, K: 0, C: 1 }, q0).q).toBe(1)
      expect(evalNet(n, { J: 0, K: 1, C: 1 }, q0).q).toBe(0)
      expect(evalNet(n, { J: 0, K: 0, C: 1 }, q0).q).toBe(q0)
      expect(evalNet(n, { J: 1, K: 1, C: 0 }, q0).q).toBe(q0)
      expect(evalNet(n, { J: 1, K: 1, C: 1 }, q0).q).toBe('osc')
    }
  })
  it('sw-6-r8 is a gated NAND SR latch with active-high S, R', () => {
    const n = net('sw-6-r8')
    for (const q0 of [0, 1] as Bit[]) {
      expect(evalNet(n, { S: 1, R: 0, E: 1 }, q0).q).toBe(1)
      expect(evalNet(n, { S: 0, R: 1, E: 1 }, q0).q).toBe(0)
      expect(evalNet(n, { S: 0, R: 0, E: 1 }, q0).q).toBe(q0)
      expect(evalNet(n, { S: 1, R: 1, E: 0 }, q0).q).toBe(q0)
      const f = evalNet(n, { S: 1, R: 1, E: 1 }, q0)
      expect([f.q, f.qn]).toEqual([1, 1])
    }
  })
})

describe('stage 6: rooms', () => {
  const waves = stage.rooms.filter(r => r.puzzle.type === 'waveform')
  it('every waveform is well defined and some clock phase spans several columns', () => {
    for (const r of waves) {
      const p = r.puzzle as Extract<Room['puzzle'], { type: 'waveform' }>
      expect(validateWaveConfig(p.kind, p.clk, p.inputs, p.q0), r.id).toEqual([])
      let run = 1, longest = 1
      p.clk.forEach((c, i) => { run = i > 0 && c === p.clk[i - 1] ? run + 1 : 1; longest = Math.max(longest, run) })
      expect(longest, r.id).toBeGreaterThanOrEqual(2)
    }
  })
  it('r3 and r4 have the same clock and D but different Q (latch vs flip-flop)', () => {
    const a = room('sw-6-r3').puzzle as any, b = room('sw-6-r4').puzzle as any
    expect(a.clk).toEqual(b.clk); expect(a.inputs).toEqual(b.inputs)
    expect(simulateWave(a.kind, a.clk, a.inputs, a.q0)).not.toEqual(simulateWave(b.kind, b.clk, b.inputs, b.q0))
  })
  it('the SR room never applies S = R = 1', () => {
    const p = room('sw-6-r5').puzzle as any
    expect(p.inputs.S.some((s: Bit, i: number) => s === 1 && p.inputs.R[i] === 1)).toBe(false)
  })
  it('identify rooms: the correct option names the schematic', () => {
    const t = (id: string) => { const p = room(id).puzzle as any; return p.options[p.correct] as string }
    expect(t('sw-6-r2')).toMatch(/D Latch/)
    expect(t('sw-6-r7')).toMatch(/JK Latch/)
    expect(t('sw-6-r8')).toMatch(/NAND/)
    expect(t('sw-6-r9')).toMatch(/קצה יורד/)
  })
})

describe('stage 6: lessons', () => {
  const lessons = lessonsForStage('sw-6-latches')
  it('no goal teaches a clean JK-latch toggle', () => {
    for (const l of lessons) for (const s of l.steps) {
      if (s.kind === 'widget') expect((s.goal as { kind?: string } | undefined)?.kind, `${l.id}/${s.id}`).not.toBe('toggle')
    }
  })
  it('the lessons explain the JK race and the indeterminate release', () => {
    const text = JSON.stringify(lessons)
    expect(text).toContain('מתנדנד')
    expect(text).toContain('לא מוגדר')
  })
  it('the polarity of the gated NAND latch is spelled out', () => {
    expect(JSON.stringify(lessons)).toContain('פעילות בגבוה')
    expect(JSON.stringify(lessons)).toContain('פעילה בנמוך')
  })
})
