import { lessonsForStage } from '../../src/content/lessons/catalog'
import { switchingMapWorld } from '../../src/content/switching/worldBase'
import { emptySave, parseSave, type ExamAttempt, type SaveData } from '../../src/game/progress'
import { RUN_LENGTH, MAX_MULTIPLIER } from '../../src/game/run'

/** The real content: 8 stages, their rooms, lessons and run cards. */
export const STAGES = [...switchingMapWorld.stages].sort((a, b) => a.order - b.order)

/** The best possible run score (run.ts: 100 × multiplier, the multiplier +1 per correct answer up to MAX_MULTIPLIER). */
export function perfectRunScore(): number {
  let s = 0
  for (let i = 0, m = 1; i < RUN_LENGTH; i++, m = Math.min(MAX_MULTIPLIER, m + 1)) s += 100 * m
  return s
}
export const PERFECT_RUN = perfectRunScore()

export const attempt = (at: number, score: number): ExamAttempt => ({ at, score, perTopic: [0, 0, 0, 0] })

export interface PlayOpts {
  /** Stages played, by order (default all 8). */
  upto?: number
  /** Extra stars on every room (true), on none (false), or on every other room ('half'). */
  stars: boolean | 'half'
  /** Best run score per stage. */
  run: number
  /** Share of each stage's run cards collected as knowledge (0–1). */
  knowledge?: number
  /** Mock-exam scores. */
  exams?: number[]
}

/** A save that played the real content: every room solved, every lesson done, a run per stage. */
export function played(o: PlayOpts): SaveData {
  const s = emptySave()
  for (const st of STAGES.filter(x => x.order <= (o.upto ?? 8))) {
    st.rooms.forEach((r, i) => { const on = o.stars === 'half' ? i % 2 === 0 : o.stars; s.rooms[r.id] = { solved: true, optimal: on, noHints: on } })
    for (const l of lessonsForStage(st.id)) s.lessons[l.id] = { stepId: l.steps[0].id, done: true }
    s.bestRun[st.id] = o.run
    const k = Math.round(st.cards.length * (o.knowledge ?? 0))
    s.knowledge.push(...st.cards.slice(0, k).map(c => c.id))
  }
  s.exams.attempts = (o.exams ?? []).map((score, i) => attempt(1000 + i, score))
  return parseSave(s)!
}
