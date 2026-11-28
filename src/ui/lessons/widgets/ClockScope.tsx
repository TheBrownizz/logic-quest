import { useEffect, useMemo, useState } from 'react'
import type { KeyboardEvent } from 'react'
import type { Bit } from '../../../logic/boolean'
import type { WaveKind } from '../../../logic/waveform'
import type { WidgetProps } from './types'
import { initial, moveCursor, qOf, setGuess, type ClockScopeConfig, type ClockScopeGoal, type ClockScopeState } from './clockScopeLogic'
import './ClockScope.css'

const CW = 40 // column width
const RH = 54 // row height
const LBL = 64 // label gutter
const NAME: Record<WaveKind, string> = { 'latch-D': 'Latch D', 'latch-SR': 'Latch SR', 'ff-D': 'FF D', 'ff-T': 'FF T', 'ff-JK': 'FF JK' }

/** A step waveform for one signal row. */
function trace(v: readonly Bit[], row: number): string {
  const hi = row * RH + 10, lo = row * RH + RH - 10
  let d = ''
  v.forEach((b, i) => {
    const y = b ? hi : lo
    const x0 = LBL + i * CW
    d += i === 0 ? `M${x0},${y}` : v[i - 1] !== b ? ` V${y}` : ''
    d += ` H${x0 + CW}`
  })
  return d
}

/** ClockScope: waveforms of clock, inputs and Q. Move the cursor, or predict Q column by column. */
export function ClockScope({ config, onState, goal }: WidgetProps<ClockScopeConfig, ClockScopeState, ClockScopeGoal>) {
  const [st, setSt] = useState(() => initial(config))
  useEffect(() => { onState(st) }, [st])
  const n = config.clk.length
  const truth = useMemo(() => qOf(config), [config])
  const cmp = useMemo(() => (config.compare ? qOf(config, config.compare) : null), [config])
  const names = Object.keys(config.inputs)
  const edge = !config.kind.startsWith('latch') || (config.compare !== undefined && !config.compare.startsWith('latch'))
  const predicting = !config.showQ
  const rows: Array<{ label: string; v: readonly Bit[] }> = [
    { label: 'CLK', v: config.clk },
    ...names.map(k => ({ label: k, v: config.inputs[k] })),
  ]
  if (config.showQ) rows.push({ label: `Q ${NAME[config.kind]}`, v: truth })
  if (cmp) rows.push({ label: `Q ${NAME[config.compare!]}`, v: cmp })
  const guessRow = rows.length // the prediction row
  const total = rows.length + (predicting ? 1 : 0)
  const W = LBL + n * CW
  const H = total * RH
  const guessed = st.guess.map(g => g !== null)

  const key = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); setSt(moveCursor(st, config, st.cursor + 1)) }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); setSt(moveCursor(st, config, st.cursor - 1)) }
  }
  const cycle = (i: number) => setSt(setGuess(st, i, st.guess[i] === null ? 0 : ((st.guess[i] as Bit) ^ 1) as Bit))
  const risingAt = (i: number) => i > 0 && config.clk[i - 1] === 0 && config.clk[i] === 1
  const c = st.cursor
  const readout = [`עמודה ${c}`, `CLK=${config.clk[c]}`, ...names.map(k => `${k}=${config.inputs[k][c]}`),
    ...(config.showQ ? [`Q=${truth[c]}`] : st.guess[c] !== null ? [`ניחוש Q=${st.guess[c]}`] : [])]

  return (
    <div className="cs" data-testid="clock-scope" data-cursor={c}>
      <div className="cs-scroll" dir="ltr" tabIndex={0} onKeyDown={key} aria-label="צורות גל. חצים ימינה ושמאלה מזיזים את הסמן">
        <svg className="cs-svg" width={W} height={H + 22} viewBox={`0 0 ${W} ${H + 22}`} role="img" aria-label="צורות גל של שעון, כניסות ו-Q">
          {config.clk.map((v, i) => v === 1 && config.kind.startsWith('latch') && <rect key={`g${i}`} className="cs-open" x={LBL + i * CW} y={0} width={CW} height={H} />)}
          {Array.from({ length: n + 1 }, (_, i) => <line key={`l${i}`} className="cs-grid" x1={LBL + i * CW} y1={0} x2={LBL + i * CW} y2={H} />)}
          <rect className="cs-cursor" x={LBL + c * CW} y={0} width={CW} height={H} />
          {rows.map((r, ri) => (
            <g key={r.label}>
              <text className="cs-lbl" x={LBL - 8} y={ri * RH + RH / 2 + 5} textAnchor="end">{r.label}</text>
              <path className={`cs-trace${r.label.startsWith('Q') ? ' q' : ''}${ri === 0 ? ' clk' : ''}`} d={trace(r.v, ri)} />
            </g>
          ))}
          {edge && config.clk.map((_, i) => risingAt(i) && (
            <text key={`e${i}`} className="cs-edge" x={LBL + i * CW} y={H + 16} textAnchor="middle">↑</text>
          ))}
          {predicting && (
            <g>
              <text className="cs-lbl" x={LBL - 8} y={guessRow * RH + RH / 2 + 5} textAnchor="end">Q?</text>
              {st.guess.map((g, i) => g !== null && (
                <rect key={`r${i}`} className={`cs-gs${g === truth[i] ? ' ok' : ' no'}`} x={LBL + i * CW + 2} y={guessRow * RH + 8} width={CW - 4} height={RH - 16} rx={6} />
              ))}
            </g>
          )}
        </svg>
        {predicting && (
          <div className="cs-guess" style={{ width: W, paddingInlineStart: LBL }}>
            {Array.from({ length: n }, (_, i) => (
              <button key={i} type="button" className={`cs-gbtn${guessed[i] ? ' set' : ''}`} style={{ width: CW }}
                aria-label={`ניחוש Q בעמודה ${i}: ${st.guess[i] ?? 'ריק'}`} data-testid={`cs-guess-${i}`}
                onClick={() => { cycle(i); setSt(s => moveCursor(s, config, i)) }}>{st.guess[i] ?? '·'}</button>
            ))}
          </div>
        )}
      </div>
      <div className="cs-bar">
        <button type="button" className="btn" onClick={() => setSt(moveCursor(st, config, c - 1))} aria-label="עמודה קודמת" data-testid="cs-prev">→</button>
        <span className="cs-read mono" dir="ltr" data-testid="cs-read">{readout.join('  ')}</span>
        <button type="button" className="btn" onClick={() => setSt(moveCursor(st, config, c + 1))} aria-label="עמודה הבאה" data-testid="cs-next">←</button>
      </div>
      {predicting && <p className="cs-hint">לחצו על תא מתחת לגרף כדי לנחש את Q: הלחיצה הראשונה נותנת 0, ובכל לחיצה נוספת הערך מתחלף בין 0 ל-1.{goal?.kind === 'predict-at' ? ' שימו לב לעמודות שלפני הסוף.' : ''}</p>}
    </div>
  )
}
