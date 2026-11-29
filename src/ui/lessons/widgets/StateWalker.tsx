import { useEffect, useMemo, useRef, useState } from 'react'
import type { WidgetProps } from './types'
import { StateDiagram } from '../../schematic/StateDiagram'
import { bitsOf } from '../../schematic/stateDiagram'
import {
  initial, step, tableOfConfig,
  type StateWalkerConfig, type StateWalkerGoal, type StateWalkerState,
} from './stateWalkerLogic'
import './StateWalker.css'

/**
 * StateWalker: a state diagram you walk through. Pick an input value and the current state jumps along the
 * matching arrow. Moore: the output is written in the state, so it shows the entered state's output. Mealy: the
 * output is written on the arrow, so it shows the output of the arrow just taken.
 */
export function StateWalker({ config, onState }: WidgetProps<StateWalkerConfig, StateWalkerState, StateWalkerGoal>) {
  const table = useMemo(() => tableOfConfig(config), [config])
  const options = useMemo(() => ({ kind: config.kind }), [config.kind])
  const [s, setS] = useState<StateWalkerState>(() => initial(config))
  const report = useRef(onState)
  report.current = onState
  useEffect(() => { report.current(s) }, [s])

  const nIn = 1 << table.inputs.length
  const nOut = table.outputs.length
  const last = s.history[s.history.length - 1]
  const lastEdge = last ? `${last.from}>${last.to}` : undefined
  const inName = table.inputs.join('')
  const outName = table.outputs.join('')
  const inputLabel = (x: number) => (table.inputs.length ? bitsOf(x, table.inputs.length) : '–')

  return (
    <div className="sw" dir="ltr" data-testid="state-walker" data-state={s.state} data-steps={s.history.length}>
      <StateDiagram table={table} options={options} label="דיאגרמת מצבים" current={s.state} lastEdge={lastEdge} />
      <div className="sw-controls" role="group" aria-label={`הזנת כניסה ${inName}`}>
        <span className="sw-lab">{inName} =</span>
        {Array.from({ length: nIn }, (_, x) => (
          <button key={x} type="button" className="btn sw-in" data-testid={`sw-in-${x}`} aria-label={`כניסה ${inName} שווה ${inputLabel(x)}`} onClick={() => setS(step(s, config, x))}>
            {inputLabel(x)}
          </button>
        ))}
        <button type="button" className="btn ghost sw-reset" data-testid="sw-reset" aria-label="איפוס: חזרה למצב ההתחלה" title="איפוס" onClick={() => setS(initial(config))}>↺</button>
      </div>
      <div className="sw-read" aria-live="polite" aria-atomic="true">
        <span><bdi>מצב</bdi>: <b className="sw-now" data-testid="sw-state">S{s.state}</b></span>
        {nOut > 0 && (
          <span>{outName} = <b className="sw-out" data-testid="sw-out">{last ? bitsOf(last.out, nOut) : config.kind === 'moore' ? bitsOf(table.rows[s.state * nIn].out ?? 0, nOut) : '–'}</b></span>
        )}
      </div>
      <ol className="sw-hist" data-testid="sw-history" aria-label="היסטוריית צעדים">
        {s.history.map((h, i) => (
          <li key={i}>
            S{h.from} <span className="sw-arrow">—{inputLabel(h.input)}→</span> S{h.to}{nOut > 0 && <span className="sw-hout"> [{outName}={bitsOf(h.out, nOut)}]</span>}
          </li>
        ))}
      </ol>
    </div>
  )
}
