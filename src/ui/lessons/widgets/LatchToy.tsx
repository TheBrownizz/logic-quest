import { useEffect, useState } from 'react'
import type { KeyboardEvent } from 'react'
import type { Bit } from '../../../logic/boolean'
import type { WidgetProps } from './types'
import { hasEnable, initial, inputNames, isForbiddenInput, isRacing, idleOf, setInput, setInputs, type LatchToyConfig, type LatchToyGoal, type LatchToyState } from './latchToyLogic'
import './LatchToy.css'

/** Values the two cross-coupled gates see (a = the top gate's free input, b = the bottom gate's free input) and the pre-gates' outputs. */
function coreInputs(c: LatchToyConfig, i: Record<string, Bit>, q: Bit, qn: Bit): { a: Bit; b: Bit } {
  const e = hasEnable(c) ? i.E : 1
  const and = (...v: number[]) => (v.every(x => x === 1) ? 1 : 0) as Bit
  const nand = (...v: number[]) => (and(...v) ^ 1) as Bit
  switch (c.kind) {
    case 'SR-NOR': return { a: and(i.R, e), b: and(i.S, e) }
    case 'SR-NAND': return c.enable ? { a: nand(i.S, e), b: nand(i.R, e) } : { a: i.S, b: i.R }
    case 'D': return { a: and(i.D, e), b: and(i.D ^ 1, e) }
    case 'JK': return { a: and(i.J, e, qn), b: and(i.K, e, q) }
  }
}

const CORE_LABEL: Record<string, string> = { 'SR-NOR': 'NOR', 'SR-NAND': 'NAND', D: 'NOR', JK: 'NOR' }

function Switch({ name, y, on, onToggle }: { name: string; y: number; on: boolean; onToggle: () => void }) {
  const key = (e: KeyboardEvent) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); onToggle() } }
  const label = name === 'S' || name === 'R' ? name : name
  return (
    <g className={`lt-sw${on ? ' on' : ''}`} role="switch" aria-checked={on} aria-label={`מתג ${label}`} tabIndex={0}
      data-testid={`latch-switch-${name}`} onClick={onToggle} onKeyDown={key}>
      <text className="lt-var" x={14} y={y + 6} textAnchor="middle">{name}</text>
      <rect className="lt-pill" x={32} y={y - 14} width={54} height={28} rx={14} />
      <circle className="lt-knob" cx={on ? 72 : 46} cy={y} r={10} />
      <text className="lt-sv" x={on ? 52 : 66} y={y + 5} textAnchor="middle">{on ? 1 : 0}</text>
    </g>
  )
}

const wcls = (v: Bit) => `lt-wire${v ? ' on' : ''}`

/** LatchToy: flip the inputs, watch Q catch the value, hold it, and hit the forbidden input. */
export function LatchToy({ config, onState }: WidgetProps<LatchToyConfig, LatchToyState, LatchToyGoal>) {
  const [st, setSt] = useState(() => initial(config))
  useEffect(() => { onState(st) }, [st])

  const names = inputNames(config)
  const gates = config.showGates !== false
  const forb = isForbiddenInput(config, st.inputs)
  const race = isRacing(config, st.inputs)
  const unk = st.indeterminate === true
  const { a, b } = coreInputs(config, st.inputs, st.q, st.qn)
  const core = CORE_LABEL[config.kind]
  const pre = gates && (hasEnable(config) || config.kind === 'D')
  const n = names.length
  const H = Math.max(190, 56 + n * 52)
  const ys = names.map((_, i) => 48 + i * ((H - 96) / Math.max(1, n - 1 || 1)))
  const yTop = H / 2 - 44, yBot = H / 2 + 44
  const CX = pre ? 300 : 230 // core gate left edge
  const W = CX + 200
  const qv = (v: Bit) => (unk || race ? '?' : String(v))

  const status = forb ? 'מצב אסור: Q ו-Q’ שווים' : race ? 'מרוץ: Q מתנדנד כל עוד E פתוח' : unk ? 'לא מוגדר: Q יתייצב ל-0 או ל-1 באופן לא צפוי' : `Q = ${st.q}`
  const set = (name: string, v: Bit) => setSt(setInput(st, config, name, v))

  return (
    <div className="lt" data-testid="latch-toy" data-q={st.q} data-forbidden={forb} data-unknown={unk} data-race={race}>
      <svg className="lt-svg" viewBox={`0 0 ${W} ${H}`} role="group" aria-label="נעילה עם מתגים ונורות">
        {names.map((nm, i) => {
          if (!pre) return <line key={nm} className={wcls(st.inputs[nm])} x1={86} y1={ys[i]} x2={gates ? CX - 40 : CX - 20} y2={gates ? (nm === 'R' || nm === 'K' ? yBot : yTop) : H / 2} />
          // each input reaches the pre-gates it feeds: E both, the others one (D feeds both, through an inverter for the lower)
          const targets = nm === 'E' ? [yTop + 12, yBot + 12] : nm === 'R' || nm === 'K' ? [yBot - 12] : nm === 'D' ? [yTop - 12, yBot - 12] : [yTop - 12]
          const xv = 100 + i * 14
          return (
            <g key={nm}>
              <path className={wcls(st.inputs[nm])} fill="none" d={`M86,${ys[i]} H${xv}`} />
              {targets.map((ty, k) => <path key={k} className={wcls(st.inputs[nm])} fill="none" d={`M${xv},${ys[i]} V${ty} H170`} />)}
            </g>
          )
        })}
        {gates ? (
          <g>
            {pre && (
              <g>
                <rect className="lt-gate" x={170} y={yTop - 26} width={64} height={52} rx={10} />
                <rect className="lt-gate" x={170} y={yBot - 26} width={64} height={52} rx={10} />
                <text className="lt-gl" x={202} y={yTop + 5} textAnchor="middle">{config.kind === 'SR-NAND' ? 'NAND' : 'AND'}</text>
                <text className="lt-gl" x={202} y={yBot + 5} textAnchor="middle">{config.kind === 'SR-NAND' ? 'NAND' : 'AND'}</text>
                <line className={wcls(a)} x1={234} y1={yTop} x2={CX} y2={yTop} />
                <line className={wcls(b)} x1={234} y1={yBot} x2={CX} y2={yBot} />
              </g>
            )}
            {!pre && (
              <g>
                <line className={wcls(a)} x1={CX - 40} y1={yTop} x2={CX} y2={yTop} />
                <line className={wcls(b)} x1={CX - 40} y1={yBot} x2={CX} y2={yBot} />
              </g>
            )}
            <rect className={`lt-gate core${forb ? ' bad' : ''}`} x={CX} y={yTop - 26} width={64} height={52} rx={10} />
            <rect className={`lt-gate core${forb ? ' bad' : ''}`} x={CX} y={yBot - 26} width={64} height={52} rx={10} />
            <text className="lt-gl" x={CX + 32} y={yTop + 5} textAnchor="middle">{core}</text>
            <text className="lt-gl" x={CX + 32} y={yBot + 5} textAnchor="middle">{core}</text>
            {/* feedback: top output down to the bottom gate, bottom output up to the top gate */}
            <path className={wcls(st.q)} d={`M${CX + 64},${yTop} H${CX + 84} V${H / 2 - 8} H${CX - 14} V${yBot + 12} H${CX}`} fill="none" />
            <path className={wcls(st.qn)} d={`M${CX + 64},${yBot} H${CX + 96} V${H / 2 + 8} H${CX - 24} V${yTop + 12} H${CX}`} fill="none" />
            <line className={wcls(st.q)} x1={CX + 84} y1={yTop} x2={CX + 130} y2={yTop} />
            <line className={wcls(st.qn)} x1={CX + 96} y1={yBot} x2={CX + 130} y2={yBot} />
          </g>
        ) : (
          <g>
            <rect className="lt-gate core" x={CX - 20} y={H / 2 - 50} width={100} height={100} rx={12} />
            <text className="lt-gl" x={CX + 30} y={H / 2 + 5} textAnchor="middle">{config.kind}</text>
            <line className={wcls(st.q)} x1={CX + 80} y1={yTop} x2={CX + 130} y2={yTop} />
            <line className={wcls(st.qn)} x1={CX + 80} y1={yBot} x2={CX + 130} y2={yBot} />
          </g>
        )}
        <g className={`lt-lamp${!unk && !race && st.q ? ' on' : ''}`} role="img" aria-label={`Q: ${qv(st.q)}`} data-testid="latch-q">
          <circle className="lt-bulb" cx={CX + 154} cy={yTop} r={20} />
          <text className="lt-lv" x={CX + 154} y={yTop + 6} textAnchor="middle">{qv(st.q)}</text>
          <text className="lt-var" x={CX + 154} y={yTop - 28} textAnchor="middle">Q</text>
        </g>
        <g className={`lt-lamp${!unk && !race && st.qn ? ' on' : ''}`} role="img" aria-label={`Q': ${qv(st.qn)}`} data-testid="latch-qn">
          <circle className="lt-bulb" cx={CX + 154} cy={yBot} r={20} />
          <text className="lt-lv" x={CX + 154} y={yBot + 6} textAnchor="middle">{qv(st.qn)}</text>
          <text className="lt-var" x={CX + 154} y={yBot + 38} textAnchor="middle">Q&#8217;</text>
        </g>
        {names.map((nm, i) => <Switch key={nm} name={nm} y={ys[i]} on={st.inputs[nm] === 1} onToggle={() => set(nm, (st.inputs[nm] ^ 1) as Bit)} />)}
      </svg>
      <p className={`lt-status${forb || unk || race ? ' warn' : ''}`} role="status" data-testid="latch-status">{status}</p>
      {forb && config.kind !== 'D' && config.kind !== 'JK' && (
        <button type="button" className="btn" data-testid="latch-release"
          onClick={() => setSt(setInputs(st, config, { S: idleOf(config), R: idleOf(config) }))}>שחררו את S ו-R יחד</button>
      )}
      {config.kind === 'JK' && gates && !race && <p className="lt-note">בנעילת JK גם Q וגם Q&#8217; חוזרים אל שערי ה-AND שלפני הנעילה, כמו בשרטוט בחדר "JK בשרטוט". הם לא מצוירים כאן כדי לא להעמיס.</p>}
      {race && <p className="lt-note">במימוש אמיתי של נעילת JK רגישת רמה, כש-J=K=1 וה-E פתוח, Q הופך שוב ושוב מהר מאוד. לכן משתמשים בדלגלג רגיש לקצה.</p>}
      {unk && <p className="lt-note">אחרי המצב האסור שתי היציאות היו שוות. כשהכניסות חוזרות למצב החזקה, הרכיב מתייצב בצד אקראי, ולכן אי אפשר לחזות את Q.</p>}
    </div>
  )
}
