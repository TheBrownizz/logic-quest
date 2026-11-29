import { useEffect, useState } from 'react'
import type { KeyboardEvent } from 'react'
import type { Bit } from '../../../logic/boolean'
import type { WidgetProps } from './types'
import { drawn, initial, inputNames, isForbiddenInput, isRacing, idleOf, setInput, setInputs, type LatchToyConfig, type LatchToyGoal, type LatchToyState } from './latchToyLogic'
import './LatchToy.css'

function Switch({ name, label, y, on, onToggle }: { name: string; label: string; y: number; on: boolean; onToggle: () => void }) {
  const key = (e: KeyboardEvent) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); onToggle() } }
  return (
    <g className={`lt-sw${on ? ' on' : ''}`} role="switch" aria-checked={on} aria-label={`מתג ${label}`} tabIndex={0}
      data-testid={`latch-switch-${name}`} onClick={onToggle} onKeyDown={key}>
      <text className="lt-var" x={14} y={y + 6} textAnchor="middle">{label}</text>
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

  const gates = config.showGates !== false
  const forb = isForbiddenInput(config, st.inputs)
  const race = isRacing(config, st.inputs)
  const unk = st.indeterminate === true
  const d = drawn(config, st)
  const pre = gates && d.top !== undefined
  // NOR latches take R, K, D' into the gate that outputs Q (top), so those switches are listed above S, J, D.
  const names = (() => {
    const n = inputNames(config)
    if (config.kind === 'SR-NOR') return ['R', 'S', ...n.slice(2)]
    if (config.kind === 'JK') return ['K', 'J', 'E']
    return n
  })()
  const labelOf = (nm: string) => (config.kind === 'SR-NAND' && !config.enable && (nm === 'S' || nm === 'R') ? `${nm}'` : nm)
  const n = names.length
  const H = Math.max(200, 64 + n * 52)
  const ys = names.map((_, i) => 52 + i * ((H - 104) / Math.max(1, n - 1)))
  const yTop = H / 2 - 44, yBot = H / 2 + 44
  const CX = pre ? 300 : 230 // core gate left edge
  const W = CX + 200
  const qv = (v: Bit) => (unk || race ? '?' : String(v))
  const trunk = (nm: string) => 100 + names.indexOf(nm) * 12
  const yOf = (nm: string) => ys[names.indexOf(nm)]
  const val = (nm: string): Bit => st.inputs[nm]
  const slot = (cy: number, k: number, total: number) => cy + (k - (total - 1) / 2) * (total === 3 ? 16 : 24)
  const coreName = d.core

  const status = forb ? 'מצב אסור: Q ו-\u2066Q\'\u2069 שווים' : race ? 'מרוץ: Q מתנדנד כל עוד E פתוח' : unk ? 'לא מוגדר: Q יתייצב ל-0 או ל-1 באופן לא צפוי' : `Q = ${st.q}`
  const set = (name: string, v: Bit) => setSt(setInput(st, config, name, v))

  const preGate = (g: NonNullable<typeof d.top>, cy: number, isTop: boolean) => {
    const total = g.inputs.length
    return (
      <g>
        {g.inputs.map((inp, k) => {
          const y = slot(cy, k, total)
          if (inp.src === 'Q' || inp.src === 'Qn') {
            const tapX = inp.src === 'Q' ? CX + 84 : CX + 96
            const tapY = inp.src === 'Q' ? yTop : yBot
            const lane = isTop ? 8 : H - 8
            return <path key={k} className={wcls(inp.v)} fill="none" d={`M${tapX},${tapY} V${lane} H158 V${y} H170`} />
          }
          if (inp.src === '~D') {
            const x = trunk('D')
            return (
              <g key={k}>
                <path className={wcls(val('D'))} fill="none" d={`M${x},${yOf('D')} V${y} H126`} />
                <path className="lt-not" d={`M126,${y - 9} L146,${y} L126,${y + 9} Z`} />
                <circle className="lt-not" cx={150} cy={y} r={4} />
                <path className={wcls(inp.v)} fill="none" d={`M154,${y} H170`} />
              </g>
            )
          }
          return <path key={k} className={wcls(inp.v)} fill="none" d={`M${trunk(inp.src)},${yOf(inp.src)} V${y} H170`} />
        })}
        <rect className="lt-gate" x={170} y={cy - 26} width={64} height={52} rx={10} />
        <text className="lt-gl" x={202} y={cy + 5} textAnchor="middle">{g.kind}</text>
      </g>
    )
  }

  return (
    <div className="lt" data-testid="latch-toy" data-q={st.q} data-forbidden={forb} data-unknown={unk} data-race={race}>
      <svg className="lt-svg" viewBox={`0 0 ${W} ${H}`} role="group" aria-label="נעילה עם מתגים ונורות">
        {pre && names.map(nm => <path key={nm} className={wcls(val(nm))} fill="none" d={`M86,${yOf(nm)} H${trunk(nm)}`} />)}
        {gates ? (
          <g>
            {pre ? (
              <g>
                {preGate(d.top!, yTop, true)}
                {preGate(d.bottom!, yBot, false)}
                <line className={wcls(d.a)} x1={234} y1={yTop} x2={CX} y2={yTop} />
                <line className={wcls(d.b)} x1={234} y1={yBot} x2={CX} y2={yBot} />
              </g>
            ) : (
              <g>
                <path className={wcls(d.a)} fill="none" d={`M86,${ys[0]} H${CX - 30} V${yTop} H${CX}`} />
                <path className={wcls(d.b)} fill="none" d={`M86,${ys[1]} H${CX - 30} V${yBot} H${CX}`} />
              </g>
            )}
            <rect className={`lt-gate core${forb ? ' bad' : ''}`} x={CX} y={yTop - 26} width={64} height={52} rx={10} />
            <rect className={`lt-gate core${forb ? ' bad' : ''}`} x={CX} y={yBot - 26} width={64} height={52} rx={10} />
            <text className="lt-gl" x={CX + 32} y={yTop + 5} textAnchor="middle">{coreName}</text>
            <text className="lt-gl" x={CX + 32} y={yBot + 5} textAnchor="middle">{coreName}</text>
            {/* cross-coupled feedback: the top (Q) output goes down into the bottom gate, the bottom (Q') output up into the top gate */}
            <path className={wcls(st.q)} d={`M${CX + 64},${yTop} H${CX + 84} V${H / 2 - 8} H${CX - 14} V${yBot + 12} H${CX}`} fill="none" />
            <path className={wcls(st.qn)} d={`M${CX + 64},${yBot} H${CX + 96} V${H / 2 + 8} H${CX - 24} V${yTop + 12} H${CX}`} fill="none" />
            <line className={wcls(st.q)} x1={CX + 84} y1={yTop} x2={CX + 130} y2={yTop} />
            <line className={wcls(st.qn)} x1={CX + 96} y1={yBot} x2={CX + 130} y2={yBot} />
          </g>
        ) : (
          <g>
            {names.map(nm => <line key={nm} className={wcls(val(nm))} x1={86} y1={yOf(nm)} x2={CX - 20} y2={yOf(nm)} />)}
            <rect className="lt-gate core" x={CX - 20} y={H / 2 - 60} width={100} height={120} rx={12} />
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
        {names.map((nm, i) => <Switch key={nm} name={nm} label={labelOf(nm)} y={ys[i]} on={st.inputs[nm] === 1} onToggle={() => set(nm, (st.inputs[nm] ^ 1) as Bit)} />)}
      </svg>
      <p className={`lt-status${forb || unk || race ? ' warn' : ''}`} role="status" data-testid="latch-status">{status}</p>
      {forb && config.kind !== 'D' && config.kind !== 'JK' && (
        <button type="button" className="btn" data-testid="latch-release"
          onClick={() => setSt(setInputs(st, config, { S: idleOf(config), R: idleOf(config) }))}>שחררו את S ו-R יחד</button>
      )}
      {race && <p className="lt-note">במימוש אמיתי של נעילת JK רגישת רמה, כש-{'\u2066J\u00A0=\u00A0K\u00A0=\u00A0E\u00A0=\u00A01\u2069'}, Q הופך שוב ושוב מהר מאוד, כי היציאה החדשה חוזרת אל שערי ה-AND. לכן משתמשים בדלגלג רגיש לקצה.</p>}
      {unk && <p className="lt-note">אחרי המצב האסור שתי היציאות היו שוות. כשהכניסות חוזרות למצב החזקה, הרכיב מתייצב בצד אקראי, ולכן אי אפשר לחזות את Q.</p>}
    </div>
  )
}
