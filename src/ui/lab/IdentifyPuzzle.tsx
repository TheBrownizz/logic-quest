import { useId, useMemo, useState } from 'react'
import type { LabPuzzle } from '../../content/types'
import type { RoomResult } from '../../game/progress'
import { seededOrder } from '../../game/shuffle'
import { Prose } from '../Prose'
import { Schematic } from '../schematic/Schematic'
import { ExamSaveNote, HostHints, RestartButton, SolvedVerdict, WRONG_TEXT, useExamGrade, type PuzzleHost } from './roomParts'

type Pz = Extract<LabPuzzle, { type: 'identify' }>

/**
 * Identify the memory element in a schematic. The optimal star needs the first answer right. In an exam the choice
 * is graded at submit. The options are shown in an order seeded by `seedKey` (the room id; else the question), so
 * the right one is not always first and a reload shows the same order. Test ids keep the source index.
 */
export function IdentifyPuzzle({ host, puzzle, seedKey }: { host: PuzzleHost; puzzle: Pz; seedKey?: string }) {
  const { solve, helped, onRestart } = host
  const [pick, setPick] = useState<number | null>(null)
  const [tries, setTries] = useState(0)
  const [lastWrong, setLastWrong] = useState(false)
  const [done, setDone] = useState<{ result?: RoomResult } | null>(null)
  const exam = !!host.exam
  const name = useId() // radio group name, unique when several puzzles are mounted (the exam's tabs)
  const order = useMemo(() => seededOrder(puzzle.options.length, `identify:${seedKey ?? puzzle.question}`), [puzzle, seedKey])
  const locked = !!done
  useExamGrade(host, pick === puzzle.correct, true, pick !== null)
  const check = () => {
    if (exam || pick === null || locked) return
    setTries(t => t + 1)
    if (pick === puzzle.correct) setDone({ result: solve({ solved: true, optimal: tries === 0, noHints: !helped }) })
    else setLastWrong(true)
  }
  return (
    <div className="lab-body seq-room">
      <Schematic netlist={puzzle.schematic} label="שרטוט של רכיב זיכרון" />
      <fieldset className="choice" disabled={locked}>
        <Prose as="legend" className="choice-q" text={puzzle.question} />
        {order.map((i, k) => (
          <label key={i} className={`choice-opt${pick === i ? ' on' : ''}`} data-testid={`identify-opt-${i}`}>
            <input type="radio" name={name} checked={pick === i} onChange={() => { setPick(i); setLastWrong(false) }} />
            <span className="mono choice-n">{k + 1}.</span> <Prose text={puzzle.options[i]} />
          </label>
        ))}
      </fieldset>
      {!exam && (
        <div className="lab-actions">
          <button type="button" className="btn primary" onClick={check} disabled={locked || pick === null}>בדוק</button>
          <RestartButton onRestart={onRestart} />
        </div>
      )}
      <div className="lab-panels">
        <div className="panel-col">
          {exam && <ExamSaveNote />}
          {done && <SolvedVerdict result={done.result}>{tries > 1 && <p className="muted">כוכב האופטימום ניתן על תשובה נכונה בניסיון הראשון.</p>}</SolvedVerdict>}
          {!done && lastWrong && <div className="verdict bad" role="alert" key={tries}><strong>{WRONG_TEXT}</strong></div>}
        </div>
        <HostHints host={host} />
      </div>
    </div>
  )
}
