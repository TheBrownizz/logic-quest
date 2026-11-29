import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { PuzzleView } from '../../src/ui/lab/PuzzleView'
import { CheckStep } from '../../src/ui/lessons/steps/CheckStep'
import { SaveProvider } from '../../src/ui/save'
import { LocalProgressStore } from '../../src/game/progress'
import { seededOrder } from '../../src/game/shuffle'
import { switchingWorld } from '../../src/content/switching/world'
import { allLessons } from '../../src/content/lessons/catalog'
import type { LabPuzzle } from '../../src/content/types'
import type { Step } from '../../src/content/lessons/types'
import type { PuzzleHost } from '../../src/ui/lab/roomParts'

const host: PuzzleHost = { hints: [], helped: false, markHelped: () => {}, solve: () => undefined, stars: true, onRestart: () => {} }
const store = () => new LocalProgressStore({ getItem: () => null, setItem: () => {}, removeItem: () => {} } as unknown as Storage)
const ids = (html: string, prefix: string) => [...html.matchAll(new RegExp(`data-testid="${prefix}(\\d+)"`, 'g'))].map(m => Number(m[1]))
type Identify = Extract<LabPuzzle, { type: 'identify' }>
type Check = Extract<Step, { kind: 'check' }>

describe('Review I4: identify rooms show their options in a stable seeded order', () => {
  const rooms = switchingWorld.stages.flatMap(s => s.rooms).filter(r => r.puzzle.type === 'identify')
  it('renders the room-seeded order, keeping identify-opt-<source index>', () => {
    expect(rooms.length).toBeGreaterThanOrEqual(4)
    for (const r of rooms) {
      const p = r.puzzle as Identify
      const html = renderToString(createElement(SaveProvider, { store: store(), children: createElement(PuzzleView, { host, puzzle: p, world: switchingWorld, room: { id: r.id, autofill: false } }) }))
      const shown = ids(html, 'identify-opt-')
      expect(shown).toEqual(seededOrder(p.options.length, `identify:${r.id}`))
      expect([...shown].sort()).toEqual(p.options.map((_, i) => i))
    }
  })
  it('the right option is not always shown first', () => {
    const firstRight = rooms.filter(r => { const p = r.puzzle as Identify; return seededOrder(p.options.length, `identify:${r.id}`)[0] === p.correct })
    expect(firstRight.length).toBeLessThan(rooms.length)
  })
})

describe('Review M3: lesson checks show their options in a seeded order, graded by source index', () => {
  const checks = allLessons.flatMap(l => l.steps.filter((s): s is Check => s.kind === 'check').map(step => ({ l, step })))
  it('renders the step-seeded order with check-opt-<source index>', () => {
    for (const { l, step } of checks.slice(0, 20)) {
      const html = renderToString(createElement(CheckStep, { step, completed: false, onComplete: () => {}, reducedMotion: true, autofill: false, world: switchingWorld, lessonId: l.id }))
      expect(ids(html, 'check-opt-')).toEqual(seededOrder(step.options.length, `check:${l.id}/${step.id}`))
    }
  })
  it('a completed check marks the source-index option right', () => {
    const { l, step } = checks[0]
    const html = renderToString(createElement(CheckStep, { step, completed: true, onComplete: () => {}, reducedMotion: true, autofill: false, world: switchingWorld, lessonId: l.id }))
    expect(html).toMatch(new RegExp(`class="check-opt right"[^>]*data-testid="check-opt-${step.correct}"`))
  })
  it('the right option is no longer mostly first: at most 40% overall, and never in every check of a stage', () => {
    const byStage = new Map<string, { first: number; n: number }>()
    for (const { l, step } of checks) {
      const e = byStage.get(l.stage) ?? { first: 0, n: 0 }
      e.n++
      if (seededOrder(step.options.length, `check:${l.id}/${step.id}`)[0] === step.correct) e.first++
      byStage.set(l.stage, e)
    }
    for (const [st, e] of byStage) if (e.n > 1) expect(e.first, st).toBeLessThan(e.n)
    const all = [...byStage.values()].reduce((a, e) => ({ first: a.first + e.first, n: a.n + e.n }), { first: 0, n: 0 })
    expect(all.first / all.n).toBeLessThanOrEqual(0.4)
  })
})
