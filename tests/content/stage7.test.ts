import { describe, it, expect } from 'vitest'
import { expectStageValid } from './stageTestUtils'
import { expectFullLesson, expectLessonsValid } from './lessonTestUtils'
import { switchingWorld } from '../../src/content/switching/world'
import { EQ3, FIVE, FOUR, MEALY01, MOORE3, PARITY, SIX } from '../../src/content/switching/stage7-rooms'
import { tableOf } from '../../src/ui/lab/seqLogic'
import { isMoore, reduceStates } from '../../src/logic/fsm'
import { initial, isGoalMet, step, type StateWalkerConfig } from '../../src/ui/lessons/widgets/stateWalkerLogic'
import type { Claim, Mcq } from '../../src/content/types'
import type { Lesson, Step } from '../../src/content/lessons/types'

const stage = expectStageValid('sw-7-fsm')
const lessons = expectLessonsValid('sw-7-fsm')
const clean = (s: string) => s.replace(/[⁦⁩]/g, '').replace(/ /g, ' ')
const card = (id: string) => stage.cards.find(c => c.id === id)!
const mcqText = (id: string) => { const c = card(id) as Mcq; return clean(c.options[c.correct]) }
const rows = (m: Parameters<typeof tableOf>[0]) => tableOf(m).rows.map(r => [r.state, r.input, r.next, r.out])
const step_ = (l: Lesson, id: string) => l.steps.find(s => s.id === id) as Extract<Step, { kind: 'check' }>

describe('stage 7: structure', () => {
  it('counts and lessons', () => {
    expect(stage.rooms.length).toBeGreaterThanOrEqual(6)
    expect(stage.cards.length).toBeGreaterThanOrEqual(15)
    const claims = stage.cards.filter((c): c is Claim => c.kind === 'claim')
    expect(claims.filter(c => !c.isTrue).length / claims.length).toBeGreaterThanOrEqual(0.4)
    expect(lessons.map(l => l.id)).toEqual(['sw-7-l1', 'sw-7-l2'])
    for (const l of lessons) {
      expectFullLesson(l)
      let run = 0
      for (const s of l.steps) {
        run = s.kind === 'explain' ? run + 1 : 0
        expect(run).toBeLessThanOrEqual(2)
        if (s.kind === 'explain') expect(s.text.trim().split(/\s+/).length, `${l.id}/${s.id}`).toBeLessThanOrEqual(60)
      }
    }
    expect(stage.rooms.some(r => r.puzzle.type === 'state-table' && r.puzzle.rows !== undefined)).toBe(true)
  })
  it('the world keeps the sample room and the boss bank', () => {
    expect(stage.rooms[0].id).toBe('sw-7-r1')
    expect(switchingWorld.boss?.bank.length).toBeGreaterThanOrEqual(4)
  })
})

describe('stage 7: answers re-derived by hand', () => {
  it('Moore and Mealy classification', () => {
    expect(isMoore(tableOf(MOORE3))).toBe(true)
    expect(isMoore(tableOf(PARITY))).toBe(true)
    expect(isMoore(tableOf(FOUR))).toBe(true)
    expect(isMoore(tableOf(MEALY01))).toBe(false)
  })
  it('tables (hand: next state code and output per row)', () => {
    expect(rows(MOORE3).slice(0, 6)).toEqual([[0, 0, 0, 0], [0, 1, 1, 0], [1, 0, 2, 0], [1, 1, 1, 0], [2, 0, 0, 1], [2, 1, 2, 1]])
    expect(rows(MEALY01)).toEqual([[0, 0, 1, 0], [0, 1, 0, 0], [1, 0, 1, 0], [1, 1, 0, 1]])
    expect(rows(PARITY)).toEqual([[0, 0, 0, 0], [0, 1, 1, 0], [1, 0, 1, 1], [1, 1, 0, 1]])
    // EQ3 rows 010 and 101: A+ = BC'+X, B+ = A xor C, C+ = A'X+B, Z = AB'C+X
    const t = tableOf(EQ3).rows
    expect([t[4].next, t[4].out, t[5].next, t[5].out]).toEqual([0b101, 0, 0b101, 1]) // 010: X=0, X=1
    expect([t[10].next, t[10].out, t[11].next, t[11].out]).toEqual([0b000, 1, 0b100, 1]) // 101
    // room r1 (sample), row ABX=011: A+ = B'X+AB = 0, B+ = A'X+BX' = 1
    expect(tableOf({ from: 'equations', stateVars: ['A', 'B'], inputs: ['X'], next: { A: "B'X + AB", B: "A'X + BX'" }, out: { Y: 'AX' } }).rows[3].next).toBe(0b01)
  })
  it('equivalence classes by hand', () => {
    expect(reduceStates(tableOf(FIVE))).toEqual([[0], [1], [2], [3, 4]])
    expect(reduceStates(tableOf(FOUR))).toEqual([[0, 2], [1, 3]])
    expect(reduceStates(tableOf(SIX))).toEqual([[0, 3], [1, 4], [2, 5]])
  })
  it('room answers: flip-flop counts', () => {
    const ans = (id: string) => { const p = stage.rooms.find(r => r.id === id)!.puzzle; if (p.type !== 'number') throw new Error(id); return [p.answer, p.compute!()] }
    expect(ans('sw-7-r6')).toEqual([String(Math.ceil(Math.log2(4))), '2']) // 4 classes
    expect(ans('sw-7-r8')).toEqual([String(Math.ceil(Math.log2(2))), '1']) // 2 classes
  })
  it('cards', () => {
    expect(mcqText('sw-7-c12')).toBe('8')
    expect(mcqText('sw-7-c13')).toBe('32')
    expect(mcqText('sw-7-c14')).toBe('3') // 4 < 6 <= 8
    expect(mcqText('sw-7-c16')).toBe('01001') // S0 0 S1 z0; 1 S0 z1; 1 S0 z0; 0 S1 z0; 1 S0 z1
    expect(mcqText('sw-7-c17')).toBe('2') // 3 classes
    expect(mcqText('sw-7-c18')).toBe('3') // 8 - 5
    expect(mcqText('sw-7-c19')).toMatch(/^Moore, כי היציאה זהה/)
    expect(mcqText('sw-7-c15')).toMatch(/^Mealy: הכניסה x והיציאה z/)
    // claims: truth values
    const t = (id: string) => (card(id) as Claim).isTrue
    expect([t('sw-7-c1'), t('sw-7-c2'), t('sw-7-c3'), t('sw-7-c4'), t('sw-7-c5'), t('sw-7-c6'), t('sw-7-c7'), t('sw-7-c8'), t('sw-7-c9'), t('sw-7-c10'), t('sw-7-c11')])
      .toEqual([true, false, true, false, true, false, true, false, false, true, false])
    expect(2 ** (2 + 2)).not.toBe(8) // c4 says 8 rows: false
    expect(2 ** 2 < 5 && 5 <= 2 ** 3).toBe(true) // c5
    expect(tableOf(MEALY01).rows[3].out !== tableOf(MEALY01).rows[2].out).toBe(true) // c10
    expect(tableOf(MOORE3).rows.some(r => r.next === null)).toBe(true) // c11: code 11 unused
  })
  it('lesson answers', () => {
    const l1 = lessons[0], l2 = lessons[1]
    expect(clean(step_(l1, 'follow').options[step_(l1, 'follow').correct])).toBe('S0') // 0 -1> 1 -1> 0
    expect(clean(step_(l1, 'where').options[step_(l1, 'where').correct])).toBe('על החץ, ליד הכניסה')
    const rowsStep = l1.steps.find(s => s.id === 'rows') as Extract<Step, { kind: 'check-number' }>
    expect(rowsStep.compute()).toBe('4')
    const sub = l2.steps.find(s => s.id === 'substitute') as Extract<Step, { kind: 'check-number' }>
    expect(sub.compute()).toBe('01')
    const c9 = l2.steps.find(s => s.id === 'count-9') as Extract<Step, { kind: 'check-number' }>
    expect(c9.compute()).toBe('4') // 8 < 9 <= 16
    const five = l2.steps.find(s => s.id === 'five') as Extract<Step, { kind: 'check-number' }>
    expect(five.compute()).toBe('2')
    expect(clean(step_(l2, 'unused').options[step_(l2, 'unused').correct])).toBe('3')
    expect(clean(step_(l2, 'one-ff').options[step_(l2, 'one-ff').correct])).toContain('כן')
    const q = (l: Lesson, id: string) => { const x = l.skipQuiz.find(s => s.id === id)!; return clean(x.options[x.correct]) }
    expect(q(l1, 'q3')).toBe('8')
    expect(q(l1, 'q6')).toBe('S0') // 1: S1, 0: S1, 1: S0
    expect(q(l1, 'q7')).toBe('2')
    expect(q(l2, 'q1')).toBe('3')
    expect(q(l2, 'q3')).toBe('0')
    expect(q(l2, 'q5')).toBe('3')
    expect(q(l2, 'q7')).toBe('10') // ABX = 101: A=1, B=0
  })
})

describe('StateWalker logic on the stage machines', () => {
  it('Moore outputs come from the entered state; Mealy from the arrow', () => {
    const moore: StateWalkerConfig = { table: FOUR, kind: 'moore' }
    let s = initial(moore)
    for (const x of [0, 1, 0]) s = step(s, moore, x)
    expect(s.history.map(h => h.out)).toEqual([1, 0, 1])
    expect(isGoalMet(s, { kind: 'outputs', seq: [1, 0, 1] }, moore)).toBe(true)
    const mealy: StateWalkerConfig = { table: MEALY01, kind: 'mealy' }
    s = step(step(initial(mealy), mealy, 0), mealy, 1)
    expect(s.history.map(h => h.out)).toEqual([0, 1])
    expect(s.state).toBe(0)
  })
})
