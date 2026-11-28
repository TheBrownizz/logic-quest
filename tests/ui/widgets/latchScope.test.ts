import { describe, it, expect } from 'vitest'
import * as lt from '../../../src/ui/lessons/widgets/latchToyLogic'
import * as cs from '../../../src/ui/lessons/widgets/clockScopeLogic'
import type { Bit } from '../../../src/logic/boolean'

describe('LatchToy: indeterminate release, gated NAND polarity, JK race', () => {
  it('releasing S and R together from the forbidden input is indeterminate; one at a time is defined', () => {
    const c: lt.LatchToyConfig = { kind: 'SR-NOR' }
    let f = lt.setInput(lt.setInput(lt.initial(c), c, 'S', 1), c, 'R', 1)
    expect([f.q, f.qn]).toEqual([0, 0])
    const both = lt.setInputs(f, c, { S: 0, R: 0 })
    expect(both.indeterminate).toBe(true)
    expect(lt.isGoalMet(both, { kind: 'q', value: 0 }, c)).toBe(false)
    const one = lt.setInput(f, c, 'S', 0)
    expect(one.indeterminate).toBeFalsy()
    expect(one.q).toBe(0) // R = 1 alone resets
    f = lt.setInput(lt.setInput(lt.initial(c), c, 'S', 1), c, 'R', 1)
    expect(lt.setInputs(lt.setInput(both, c, 'S', 1), c, {}).indeterminate).toBeFalsy() // a set clears it
  })
  it('the NAND latch with enable is active high; without it, active low', () => {
    const g: lt.LatchToyConfig = { kind: 'SR-NAND', enable: true }
    const s0 = lt.initial(g)
    expect(s0.inputs).toEqual({ S: 0, R: 0, E: 0 })
    let s = lt.setInput(lt.setInput(s0, g, 'E', 1), g, 'S', 1)
    expect(s.q).toBe(1)
    s = lt.setInput(s, g, 'R', 1)
    expect(lt.isForbiddenInput(g, s.inputs)).toBe(true)
    expect([s.q, s.qn]).toEqual([1, 1])
    expect(lt.isForbiddenInput({ kind: 'SR-NAND' }, { S: 0, R: 0 })).toBe(true)
  })
  it('E falling during the forbidden input is indeterminate', () => {
    const g: lt.LatchToyConfig = { kind: 'SR-NOR', enable: true }
    let s = lt.initial(g)
    for (const [n, v] of [['E', 1], ['S', 1], ['R', 1]] as Array<[string, Bit]>) s = lt.setInput(s, g, n, v)
    s = lt.setInput(s, g, 'E', 0)
    expect(s.indeterminate).toBe(true)
  })
  it('a JK latch at J = K = E = 1 races and its Q is flagged undefined', () => {
    const c: lt.LatchToyConfig = { kind: 'JK' }
    let s = lt.initial(c)
    for (const [n, v] of [['E', 1], ['J', 1], ['K', 1]] as Array<[string, Bit]>) s = lt.setInput(s, c, n, v)
    expect(lt.isRacing(c, s.inputs)).toBe(true)
    expect(s.indeterminate).toBe(true)
    expect(lt.isGoalMet(s, { kind: 'q', value: s.q }, c)).toBe(false)
  })
})

describe('ClockScope: predict goals', () => {
  const c: cs.ClockScopeConfig = { kind: 'ff-D', clk: [0, 0, 1, 1, 0, 0, 1, 1], inputs: { D: [0, 1, 1, 0, 0, 1, 1, 1] }, q0: 0, showQ: false }
  it('predict needs every column; predict-at only the listed ones', () => {
    const q = cs.qOf(c)
    let s = cs.initial(c)
    q.forEach((v, i) => { s = cs.setGuess(s, i, v) })
    expect(cs.isGoalMet(s, { kind: 'predict' }, c)).toBe(true)
    s = cs.setGuess(s, 3, (q[3] ^ 1) as Bit)
    expect(cs.isGoalMet(s, { kind: 'predict' }, c)).toBe(false)
    expect(cs.isGoalMet(s, { kind: 'predict-at', cols: [2] }, c)).toBe(true)
  })
})
