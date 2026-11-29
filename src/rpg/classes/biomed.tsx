import type { FC } from 'react'
import { FloorShadow, IsoBox, IsoCylinder, OnWall, line } from '../art/kit'
import { INK, STROKE, TOKENS, WALL_H, WALL_W, isoBox, isoEllipse, mix, project, pts, roomPt, shade, tint, useSvgId } from '../art/iso'
import type { ArtProps, ClassArt, CompanionProps } from '../types'
import './biomed.css'

/**
 * ביו־רפואה (Biomedical): a clinical lab. Tiled walls with a first-aid cabinet, a biohazard sign and a wall clock, a
 * chequered floor. The companion is a hedgehog whose spines are sensor electrodes. Follows theorist.tsx for grid,
 * stroke and tokens.
 */

const P = (gx: number, gy: number, gz = 0) => project(gx, gy, gz)
const thin = { stroke: INK, strokeWidth: STROKE / 2, strokeLinejoin: 'round', strokeLinecap: 'round' } as const
const f1 = (n: number) => Math.round(n * 10) / 10
/** Origin of flat art on a box's left face: the top-left corner (x runs along gx). */
const faceL = (gx: number, gy: number, gz: number) => { const p = P(gx, gy, gz); return `matrix(1 0.5 0 1 ${f1(p.x)} ${f1(p.y)})` }

// ---------------------------------------------------------------- background

/** Tiled walls, a first-aid cabinet, a biohazard sign (left); a clock with a ticking hand and a hand-rub dispenser (right); a chequered floor. */
const Background: FC<ArtProps> = ({ palette }) => {
  const tile = tint(palette.primary, 10)
  const grout = shade(palette.primary, 26)
  const R = roomPt
  const cells: { gx: number; gy: number }[] = []
  for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) if ((i + j) % 2 === 0) cells.push({ gx: i, gy: j })
  const wallTiles = (
    <g stroke={grout} strokeWidth={STROKE / 2}>
      {Array.from({ length: 7 }, (_, i) => <line key={`h${i}`} x1={0} y1={(i + 1) * 20} x2={WALL_W} y2={(i + 1) * 20} />)}
      {Array.from({ length: 11 }, (_, i) => <line key={`v${i}`} x1={(i + 1) * 16} y1={0} x2={(i + 1) * 16} y2={WALL_H} />)}
    </g>
  )
  const clock = { x: 168, y: 40, r: 17 }
  return (
    <g className="rpg-biomed-bg">
      <g fill={shade(palette.secondary, 14)} stroke="none">
        {cells.map(c => <polygon key={`${c.gx}-${c.gy}`} points={pts(R(c.gx, c.gy), R(c.gx + 1, c.gy), R(c.gx + 1, c.gy + 1), R(c.gx, c.gy + 1))} />)}
      </g>
      <OnWall side="left">
        <rect x={0} y={0} width={WALL_W} height={WALL_H} fill={tile} />
        {wallTiles}
        {/* a first-aid cabinet */}
        <rect x={10} y={32} width={44} height={50} rx={3} fill={TOKENS.paper} {...line} />
        <rect x={16} y={38} width={32} height={38} rx={1.5} fill="none" {...thin} />
        <path d="M 30 46 h 4 v 6 h 6 v 4 h -6 v 6 h -4 v -6 h -6 v -4 h 6 Z" fill={palette.accent} {...thin} />
        <circle cx={46} cy={58} r={1.4} fill={TOKENS.metal} {...thin} />
        {/* the biohazard sign: a ring and three lobes */}
        <circle cx={176} cy={48} r={13} fill={palette.accent} {...line} />
        <g fill="none" stroke={INK} strokeWidth={2.2} strokeLinecap="round">
          {[0, 120, 240].map(a => <path key={a} d="M 176 48 m 0 -4 a 5 5 0 1 1 -4.3 7.4" transform={`rotate(${a} 176 48)`} />)}
        </g>
        <circle cx={176} cy={48} r={1.8} fill={INK} />
      </OnWall>
      <OnWall side="right">
        <rect x={0} y={0} width={WALL_W} height={WALL_H} fill={shade(tile, 6)} />
        {wallTiles}
        {/* a wall clock: its second hand ticks round */}
        <circle cx={clock.x} cy={clock.y} r={clock.r} fill={TOKENS.paper} {...line} />
        <g stroke={INK} strokeWidth={1}>
          {Array.from({ length: 12 }, (_, i) => <line key={i} x1={clock.x} y1={clock.y - clock.r + 2} x2={clock.x} y2={clock.y - clock.r + (i % 3 ? 4 : 5.5)} transform={`rotate(${i * 30} ${clock.x} ${clock.y})`} />)}
          <line x1={clock.x} y1={clock.y} x2={clock.x} y2={clock.y - 9} strokeWidth={1.8} strokeLinecap="round" transform={`rotate(40 ${clock.x} ${clock.y})`} />
          <line x1={clock.x} y1={clock.y} x2={clock.x} y2={clock.y - 12} strokeWidth={1.2} strokeLinecap="round" transform={`rotate(-70 ${clock.x} ${clock.y})`} />
        </g>
        <g transform={`translate(${clock.x} ${clock.y})`}>
          <line className="rpg-biomed-second" x1={0} y1={3} x2={0} y2={-13} stroke={palette.accent} strokeWidth={1} strokeLinecap="round" />
        </g>
        <circle cx={clock.x} cy={clock.y} r={1.6} fill={INK} />
        {/* a hand-rub dispenser */}
        <rect x={12} y={46} width={20} height={34} rx={3} fill={TOKENS.paper} {...line} />
        <rect x={16} y={54} width={12} height={10} rx={1.5} fill={mix(palette.glow, TOKENS.paper, 45)} {...thin} />
        <path d="M 14 46 h 16 v -5 q -8 -5 -16 0 Z" fill={palette.accent} {...line} />
      </OnWall>
    </g>
  )
}

// ---------------------------------------------------------------- companion

/** קיפוד־סנסור: a hedgehog whose spines end in electrode beads; an ECG runs on its belly. Idle: the beads blink in turn and it breathes. React: the spines puff up. Celebrate: it hops and every bead flashes. */
const Companion: FC<CompanionProps> = ({ palette, mood }) => {
  const body = shade(palette.primary, 30)
  const skin = tint(palette.secondary, 38)
  const cx = 56, cy = 70, rx = 31, ry = 25
  const spines = Array.from({ length: 17 }, (_, i) => {
    const a = (200 + i * 8.75) * Math.PI / 180
    const bx = cx + rx * Math.cos(a), by = cy + ry * Math.sin(a)
    const nx = Math.cos(a), ny = Math.sin(a)
    const len = 15 + (i % 3) * 2
    const tip = { x: bx + nx * len, y: by + ny * len * 1.0 }
    const w = 4.4
    const l = { x: bx - ny * w, y: by + nx * w }, r = { x: bx + ny * w, y: by - nx * w }
    return { l, r, tip, i }
  })
  const ecg = 'M 51 83 h 4 l 1.4 -3 l 1.6 3 h 2 l 1.2 3 l 2.4 -12 l 2 14 l 1.2 -5 h 3 q 2 -4 4 0 h 3'
  return (
    <g className={`rpg-biomed-hog is-${mood}`}>
      <FloorShadow r={0.8} />
      <g className="rpg-biomed-hog-hop">
        <g className="rpg-biomed-hog-sparks" fill={palette.glow}>
          {[[18, 36], [100, 30], [12, 72], [108, 60]].map(([x, y], i) => <path key={i} d={`M ${x} ${y - 6} L ${x + 1.6} ${y - 1.6} L ${x + 6} ${y} L ${x + 1.6} ${y + 1.6} L ${x} ${y + 6} L ${x - 1.6} ${y + 1.6} L ${x - 6} ${y} L ${x - 1.6} ${y - 1.6} Z`} />)}
        </g>
        <g className="rpg-biomed-hog-body">
          <g className="rpg-biomed-hog-spines">
            {spines.map(s => (
              <g key={s.i}>
                <path d={`M ${f1(s.l.x)} ${f1(s.l.y)} L ${f1(s.tip.x)} ${f1(s.tip.y)} L ${f1(s.r.x)} ${f1(s.r.y)} Z`} fill={shade(palette.primary, 12 + (s.i % 2) * 14)} {...thin} />
                <circle className="rpg-biomed-tip" cx={f1(s.tip.x)} cy={f1(s.tip.y)} r={2.1} fill={s.i % 2 ? palette.accent : palette.glow} {...thin} style={{ animationDelay: `${-s.i * 0.25}s` }} />
              </g>
            ))}
          </g>
          {/* feet */}
          <ellipse cx={44} cy={96} rx={8} ry={4} fill={skin} {...line} />
          <ellipse cx={72} cy={96} rx={8} ry={4} fill={skin} {...line} />
          <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={body} {...line} />
          {/* the belly patch and its ECG */}
          <ellipse cx={64} cy={80} rx={17} ry={13} fill={skin} {...thin} />
          <path d={ecg} fill="none" stroke={palette.accent} strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" />
          {/* the face */}
          <ellipse cx={86} cy={80} rx={17} ry={13} fill={skin} {...line} />
          <path d="M 96 74 C 104 76 110 80 110 84 C 108 88 100 90 94 88 Z" fill={skin} {...line} />
          <circle cx={109} cy={83} r={3} fill={INK} /><circle cx={108} cy={82} r={0.9} fill={TOKENS.paper} />
          <circle cx={88} cy={73} r={4.6} fill={TOKENS.paper} {...thin} />
          <circle cx={89} cy={73.4} r={2.6} fill={INK} /><circle cx={89.8} cy={72.4} r={0.9} fill={TOKENS.paper} />
          <path className="rpg-biomed-hog-lid" d="M 83 72 a 5 5 0 0 1 10 0 Z" fill={skin} />
          <path d="M 96 90 q 5 3 10 0" fill="none" {...thin} />
          <circle cx={80} cy={62} r={4.6} fill={skin} {...line} />
          <circle cx={80} cy={62} r={2} fill={mix(palette.accent, skin, 40)} />
        </g>
      </g>
    </g>
  )
}

// ---------------------------------------------------------------- items

/** One heartbeat of lead II starting at x0 on the baseline y: P wave, PR segment, Q, tall R, S, ST segment, T wave, rest. */
const beat = (x0: number, y: number): string =>
  `L ${x0 + 4} ${y} C ${x0 + 6} ${y - 5} ${x0 + 11} ${y - 5} ${x0 + 13} ${y} H ${x0 + 17} L ${x0 + 18.5} ${y + 3} L ${x0 + 21} ${y - 24} L ${x0 + 24} ${y + 7} L ${x0 + 26} ${y} H ${x0 + 29} C ${x0 + 32} ${y - 10} ${x0 + 38} ${y - 10} ${x0 + 41} ${y} H ${x0 + 46}`

/** צג ECG (left wall): a bedside monitor with a lead II trace (P, QRS, T in the right order and proportions), the heart rate and SpO2. The trace sweeps across the screen, a bright dot writing at the front of an erase gap. */
const EcgMonitor: FC<ArtProps> = ({ palette }) => {
  const screen = mix(TOKENS.night, palette.primary, 10)
  const y = 58
  const d = `M 12 ${y} ${beat(14, y)} ${beat(60, y)} H 108`
  return (
    <g className="rpg-biomed-ecg">
      <rect x={6} y={12} width={108} height={82} rx={6} fill={shade(TOKENS.metal, 30)} {...line} />
      <rect x={10} y={16} width={100} height={62} rx={3} fill={screen} {...line} />
      <g stroke={mix(palette.accent, screen, 78)} strokeWidth={0.4}>
        {Array.from({ length: 19 }, (_, i) => <line key={`v${i}`} x1={12 + i * 5} y1={17} x2={12 + i * 5} y2={77} />)}
        {Array.from({ length: 12 }, (_, i) => <line key={`h${i}`} x1={11} y1={19 + i * 5} x2={109} y2={19 + i * 5} />)}
      </g>
      <text x={14} y={25} fontSize={5} fill={palette.glow}>ECG II</text>
      <text x={106} y={37} textAnchor="end" fontSize={14} fontWeight={700} fill={palette.glow}>72</text>
      <text x={106} y={44} textAnchor="end" fontSize={5} fill={palette.glow}>bpm</text>
      <path d={d} fill="none" stroke={mix(palette.glow, screen, 25)} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" opacity={0.35} />
      <path className="rpg-biomed-trace" d={d} pathLength={100} fill="none" stroke={palette.glow} strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" />
      <path className="rpg-biomed-trace-dot" d={d} pathLength={100} fill="none" stroke={TOKENS.paper} strokeWidth={3.4} strokeLinecap="round" opacity={0} />
      <text x={14} y={74} fontSize={5} fill={palette.accent}>SpO2 98%</text>
      <text x={64} y={74} fontSize={5} fill={TOKENS.glass}>NIBP 120/80</text>
      <g {...thin}>
        <circle cx={20} cy={86} r={2.6} fill={shade(TOKENS.metal, 10)} /><circle cx={30} cy={86} r={2.6} fill={shade(TOKENS.metal, 10)} />
        <rect x={84} y={83.5} width={22} height={5} rx={1} fill={TOKENS.night} />
      </g>
      <circle cx={89} cy={86} r={1.3} fill={palette.glow} />
    </g>
  )
}

/** One axial head slice of an MRI (anterior at the top): scalp, skull, brain with sulci, ventricles that grow toward the middle slices, eyes on the lowest. */
function Slice({ cx, cy, k, palette }: { cx: number; cy: number; k: number; palette: ArtProps['palette'] }) {
  const sc = [0.62, 0.8, 0.94, 1, 0.84, 0.6][k]
  const vent = [0, 0.25, 0.6, 0.85, 0.3, 0][k]
  const scalp = tint(TOKENS.metal, 28), brain = mix(TOKENS.metal, TOKENS.night, 52)
  return (
    <g transform={`translate(${cx} ${cy}) scale(${sc})`}>
      <ellipse rx={11.2} ry={13.6} fill={scalp} />
      <ellipse rx={10} ry={12.4} fill={TOKENS.night} />
      <ellipse rx={8.8} ry={11.2} fill={brain} />
      <g fill="none" stroke={TOKENS.night} strokeWidth={0.7} strokeLinecap="round">
        <path d="M 0 -11 V 11" opacity={k > 2 ? 0.8 : 0.3} />
        <path d="M -7 -5 q 3 2 1 5 q -2 3 1 6 M 7 -5 q -3 2 -1 5 q 2 3 -1 6 M -4 -8 q 2 1 4 -1 M -5 8 q 3 -2 5 1" />
      </g>
      {vent > 0 && (
        <g fill={TOKENS.night}>
          <path d={`M -1 ${-3 * vent - 1} q -${5 * vent} -1 -${5 * vent} ${4 * vent} q ${1 * vent} ${5 * vent} ${5 * vent} ${4 * vent} Z`} />
          <path d={`M 1 ${-3 * vent - 1} q ${5 * vent} -1 ${5 * vent} ${4 * vent} q -${1 * vent} ${5 * vent} -${5 * vent} ${4 * vent} Z`} />
        </g>
      )}
      {k === 0 && <g fill={palette.glow}><circle cx={-5} cy={-10} r={1.8} /><circle cx={5} cy={-10} r={1.8} /></g>}
    </g>
  )
}

/** סריקת MRI (right wall): a light box with six axial T1 slices of a head; the scan steps through them one at a time. */
const MriScan: FC<ArtProps> = ({ palette }) => {
  const glowBg = mix(TOKENS.paper, palette.glow, 24)
  const tiles = Array.from({ length: 6 }, (_, i) => ({ i, x: 12 + (i % 3) * 32, y: 16 + Math.floor(i / 3) * 38 }))
  return (
    <g className="rpg-biomed-mri">
      <rect x={4} y={8} width={112} height={88} rx={3} fill={shade(TOKENS.metal, 28)} {...line} />
      <rect x={8} y={12} width={104} height={80} rx={1.5} fill={glowBg} {...line} />
      {tiles.map(t => (
        <g key={t.i}>
          <rect x={t.x} y={t.y} width={28} height={34} rx={1} fill={TOKENS.night} {...thin} />
          <Slice cx={t.x + 14} cy={t.y + 17} k={t.i} palette={palette} />
          <text x={t.x + 1.6} y={t.y + 32.6} fontSize={3.4} fill={TOKENS.glass}>{`T1 z${t.i + 1}`}</text>
          <rect className="rpg-biomed-slice" x={t.x - 1} y={t.y - 1} width={30} height={36} rx={1.5} fill="none" stroke={palette.accent} strokeWidth={1.6} opacity={0} style={{ animationDelay: `${t.i}s` }} />
        </g>
      ))}
    </g>
  )
}

/** מיקרוסקופ (floor): a compound light microscope: base with lamp, arm, focus knob, stage with a stained slide, objectives, body tube and eyepiece. The slide is scanned back and forth under the beam of light. */
const Microscope: FC<ArtProps> = ({ palette }) => {
  const body = palette.primary
  const st = (gx: number, gy: number, gz: number) => P(gx, gy, gz)
  const beamB = st(0.25, 0, 0.26), beamT = st(0.25, 0, 1.24)
  const cells: [number, number, number][] = [[0.05, 0.05, 0.05], [0.18, 0.1, 0.04], [0.3, 0.0, 0.05], [0.4, 0.12, 0.04], [0.12, 0.18, 0.035]]
  const slide = isoBoxPts(-0.05, -0.1, 1.35, 0.7, 0.26)
  return (
    <g className="rpg-biomed-scope" transform="translate(-12 0)">
      <FloorShadow r={1.2} />
      <IsoBox x={-0.8} y={-0.6} w={1.7} d={1.2} h={0.26} fill={body} />
      <ellipse {...isoEllipse(0.25, 0, 0.26, 0.28)} fill={palette.glow} {...thin} />
      {/* the arm */}
      <path d="M 70 40 C 92 42 96 76 76 92" fill="none" stroke={INK} strokeWidth={12} strokeLinecap="round" />
      <path d="M 70 40 C 92 42 96 76 76 92" fill="none" stroke={shade(body, 8)} strokeWidth={9} strokeLinecap="round" />
      <path d="M 71 38 C 92 40 95 62 90 72" fill="none" stroke={tint(body, 30)} strokeWidth={1.4} strokeLinecap="round" />
      {/* the condenser beam */}
      <polygon points={`${beamB.x - 7},${beamB.y} ${beamB.x + 7},${beamB.y} ${beamT.x + 4},${beamT.y} ${beamT.x - 4},${beamT.y}`} fill={mix(palette.glow, 'transparent', 70)} />
      {/* the stage */}
      <IsoBox x={-0.35} y={-0.55} z={1.2} w={1.2} d={1.1} h={0.1} fill={shade(TOKENS.metal, 16)} top={TOKENS.metal} />
      <g className="rpg-biomed-slide">
        <polygon points={slide} fill={mix(TOKENS.glass, 'transparent', 30)} {...thin} />
        {cells.map(([dx, dy, r], i) => <ellipse key={i} {...isoEllipse(dx + 0.1, dy, 1.36, r)} fill={i % 2 ? palette.accent : palette.secondary} stroke={INK} strokeWidth={0.4} />)}
      </g>
      {/* the objectives, turret and body tube */}
      <rect x={56} y={50} width={5} height={16} rx={1.4} fill={shade(TOKENS.metal, 22)} {...thin} />
      <rect x={63.5} y={50} width={4.5} height={12} rx={1.4} fill={TOKENS.metal} {...thin} />
      <path d="M 52 50 L 72 50 L 68 44 L 56 44 Z" fill={palette.accent} {...line} />
      <rect x={56} y={26} width={13} height={20} rx={2} fill={body} {...line} />
      <rect x={58} y={28} width={3} height={16} fill={tint(body, 30)} />
      <g transform="rotate(-24 62 28)">
        <rect x={57} y={6} width={11} height={22} rx={2} fill={shade(body, 14)} {...line} />
        <rect x={55.5} y={3} width={14} height={5} rx={1.6} fill={TOKENS.night} {...line} />
      </g>
      {/* focus knob */}
      <circle cx={86} cy={66} r={7} fill={palette.secondary} {...line} />
      <g stroke={shade(palette.secondary, 40)} strokeWidth={1}>{Array.from({ length: 8 }, (_, i) => <line key={i} x1={86} y1={61} x2={86} y2={63.4} transform={`rotate(${i * 45} 86 66)`} />)}</g>
      <circle cx={86} cy={66} r={2} fill={tint(palette.secondary, 25)} {...thin} />
    </g>
  )
}

/** The top face of a thin box as a points string. */
function isoBoxPts(x: number, y: number, z: number, w: number, d: number): string {
  return pts(P(x, y, z), P(x + w, y, z), P(x + w, y + d, z), P(x, y + d, z))
}

/** דגם DNA (floor): a double helix between two plates. The two sugar-phosphate backbones cross front and back; the rungs are base pairs (A-T, G-C). It turns slowly: a screw's turn is a slide along its axis, so the pattern climbs. */
const Dna: FC<ArtProps> = ({ palette }) => {
  const id = useSvgId('dna')
  // B-DNA proportions: the strands are 0.75 pi apart (a wide major and a narrow minor groove), pitch about 1.7 times the width
  const cx = 60, A = 9, pitch = 30, yTop = 40, yBot = 92, off = 0.75 * Math.PI
  const a = shade(palette.accent, 6), b = mix(palette.glow, palette.primary, 10)
  const pairs: [string, string][] = [[palette.accent, palette.glow], [tint(palette.primary, 30), TOKENS.paper], [palette.glow, palette.accent], [TOKENS.paper, tint(palette.primary, 30)]]
  // drawn over one turn more at the top, so sliding down one pitch loops seamlessly
  const phi1 = (yBot - (yTop - pitch)) / pitch * 2 * Math.PI
  const yOf = (ph: number) => yBot - (ph / (2 * Math.PI)) * pitch
  const xOf = (ph: number, s: number) => cx + A * Math.sin(ph + s * off)
  const dOf = (ph: number, s: number) => Math.cos(ph + s * off)
  type Run = { d: string; front: boolean; s: number }
  const runs: Run[] = []
  const step = Math.PI / 18
  for (const s of [0, 1]) {
    let cur: string[] = [], front = dOf(0, s) > 0
    const flush = () => { if (cur.length > 1) runs.push({ d: cur.join(' '), front, s }); cur = [] }
    for (let ph = 0; ph <= phi1 + 1e-6; ph += step) {
      const fr = dOf(ph, s) > 0
      if (fr !== front) { flush(); front = fr }
      cur.push(`${cur.length ? 'L' : 'M'} ${f1(xOf(ph, s))} ${f1(yOf(ph))}`)
    }
    flush()
  }
  const rungs: { y: number; x0: number; x1: number; k: number }[] = []
  for (let k = 0; k * (Math.PI / 5) <= phi1; k++) { const ph = k * Math.PI / 5; rungs.push({ y: yOf(ph), x0: xOf(ph, 0), x1: xOf(ph, 1), k }) }
  const draw = (r: Run, i: number) => (
    <g key={i} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={r.d} stroke={INK} strokeWidth={4} />
      <path d={r.d} stroke={r.s ? b : a} strokeWidth={2.6} opacity={r.front ? 1 : 0.8} />
    </g>
  )
  return (
    <g className="rpg-biomed-dna">
      <FloorShadow r={0.9} />
      <IsoCylinder r={0.72} h={0.2} fill={palette.secondary} top={tint(palette.secondary, 12)} />
      <IsoCylinder r={0.62} z={0.2} h={0.12} fill={TOKENS.metal} top={tint(TOKENS.metal, 14)} />
      <defs><clipPath id={id}><rect x={20} y={yTop} width={80} height={yBot - yTop} /></clipPath></defs>
      <rect x={cx - 1.2} y={yTop} width={2.4} height={yBot - yTop} fill={TOKENS.metal} {...thin} />
      <g clipPath={`url(#${id})`}>
        <g className="rpg-biomed-helix">
          {runs.filter(r => !r.front).map(draw)}
          {rungs.map(r => {
            const [c0, c1] = pairs[r.k % 4], m = (r.x0 + r.x1) / 2
            return (
              <g key={r.k} strokeLinecap="round">
                <line x1={r.x0} y1={r.y} x2={r.x1} y2={r.y} stroke={INK} strokeWidth={2.4} />
                <line x1={r.x0} y1={r.y} x2={m} y2={r.y} stroke={c0} strokeWidth={1.3} />
                <line x1={m} y1={r.y} x2={r.x1} y2={r.y} stroke={c1} strokeWidth={1.3} />
              </g>
            )
          })}
          {runs.filter(r => r.front).map(draw)}
        </g>
      </g>
      <IsoCylinder r={0.62} z={(100 - yTop) / 20 - 0.1} h={0.12} fill={TOKENS.metal} top={tint(TOKENS.metal, 14)} />
    </g>
  )
}

/** יד תותבת (floor): a myoelectric hand on a stand. Skin electrodes in the socket pick up the forearm's muscle signal (EMG); when the muscle fires, the fingers close into a grip and open again. */
const Prosthetic: FC<ArtProps> = ({ palette }) => {
  const shell = palette.primary
  const joint = palette.accent
  const fingers: { x: number; len: number }[] = [{ x: 50.5, len: 25 }, { x: 57.5, len: 29 }, { x: 64.5, len: 26 }, { x: 71.5, len: 20 }]
  return (
    <g className="rpg-biomed-hand" transform="translate(7 0)">
      <FloorShadow r={1} />
      <IsoCylinder r={0.75} h={0.16} fill={palette.secondary} top={tint(palette.secondary, 12)} />
      <rect x={57} y={66} width={6} height={30} fill={shade(TOKENS.metal, 24)} {...thin} />
      {/* the socket with two skin electrodes */}
      <path d="M 45 62 L 75 62 L 71 86 L 49 86 Z" fill={palette.secondary} {...line} />
      <g stroke={shade(palette.secondary, 34)} strokeWidth={0.8}>
        {[68, 74, 80].map(y => <path key={y} d={`M ${48 + (y - 62) * 0.15} ${y} H ${72 - (y - 62) * 0.15}`} />)}
      </g>
      <circle cx={53} cy={74} r={3.2} fill={joint} {...line} /><circle cx={67} cy={74} r={3.2} fill={joint} {...line} />
      <path d="M 67 77 C 76 84 84 78 86 90" fill="none" stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
      <path d="M 67 77 C 76 84 84 78 86 90" fill="none" stroke={palette.glow} strokeWidth={1} strokeLinecap="round" />
      <ellipse cx={60} cy={61} rx={14} ry={4.2} fill={TOKENS.metal} {...line} />
      {/* the thumb, then the palm and the fingers */}
      <g className="rpg-biomed-thumb">
        <g transform="rotate(-38 48 52)">
          <rect x={40} y={36} width={8.4} height={20} rx={4.2} fill={shade(shell, 8)} {...line} />
          <circle cx={44.2} cy={46} r={1.5} fill={joint} {...thin} />
          <rect x={41} y={36.6} width={6.4} height={6} rx={3} fill={joint} {...thin} />
        </g>
      </g>
      {fingers.map((f, i) => (
        <g key={i} className="rpg-biomed-finger" style={{ animationDelay: `${i * 0.08}s` }}>
          <rect x={f.x - 3.2} y={38 - f.len} width={6.4} height={f.len + 2} rx={3.2} fill={shade(shell, 8 + (i % 2) * 6)} {...line} />
          <rect x={f.x - 2.6} y={38 - f.len + 0.6} width={5.2} height={5.4} rx={2.6} fill={joint} {...thin} />
          <circle cx={f.x} cy={38 - f.len * 0.45} r={1.4} fill={joint} {...thin} />
        </g>
      ))}
      <rect x={46} y={36} width={32} height={26} rx={7} fill={shell} {...line} />
      <path d="M 50 40 H 74 M 50 58 H 74" stroke={tint(shell, 30)} strokeWidth={1} strokeLinecap="round" />
      <rect x={55} y={45} width={14} height={8} rx={2} fill={TOKENS.night} {...thin} />
      <circle cx={59} cy={49} r={1.4} fill={palette.glow} /><path d="M 62 49 h 2 l 1 -2 l 1 4 l 1 -2" fill="none" stroke={palette.glow} strokeWidth={0.8} />
    </g>
  )
}

/** צנטריפוגה (floor): a benchtop centrifuge with its lid open. Eight tubes, filled with different liquids, circle the rotor; the display reads the speed. */
const Centrifuge: FC<ArtProps> = ({ palette }) => {
  const id = useSvgId('fuge')
  const zt = 0.95, zl = zt + 0.12
  const orbit = isoEllipse(0, 0.05, zl - 0.06, 0.55)
  const liquids = [palette.accent, palette.glow, TOKENS.paper, palette.accent, palette.glow, TOKENS.paper, palette.accent, palette.glow]
  // the lid: a slab with a round glass window (even-odd hole in its top face); the tubes circle under the glass
  const lid = isoBox(-1.15, -1.0, zt, 2.3, 2.0, 0.12)
  const win = isoEllipse(0, 0.05, zl, 0.8)
  const hole = `M ${win.cx + win.rx} ${win.cy} A ${win.rx} ${win.ry} 0 1 1 ${win.cx - win.rx} ${win.cy} A ${win.rx} ${win.ry} 0 1 1 ${win.cx + win.rx} ${win.cy} Z`
  const topPath = `M ${lid.top.split(' ').join(' L ')} Z ${hole}`
  return (
    <g className="rpg-biomed-fuge">
      <FloorShadow r={1.4} />
      <IsoBox x={-1.15} y={-1.0} w={2.3} d={2.0} h={0.95} fill={shade(palette.primary, 6)} top={tint(palette.primary, 18)} />
      <g transform={faceL(-1.15, 1.0, 0.95)}>
        <rect x={3} y={4} width={16} height={9} rx={1.4} fill={TOKENS.night} {...thin} />
        <text x={11} y={10.4} textAnchor="middle" fontSize={5} fontWeight={700} fill={palette.glow}>4000</text>
        <text x={11} y={12.4} textAnchor="middle" fontSize={2.4} fill={palette.glow}>RPM</text>
        <circle cx={26} cy={8.5} r={3.4} fill={palette.accent} {...thin} /><line x1={26} y1={8.5} x2={27.6} y2={6} {...thin} />
        <rect x={31} y={5} width={4} height={7} rx={1} fill={palette.glow} {...thin} />
      </g>
      {/* the chamber under the lid */}
      <ellipse {...win} fill={shade(TOKENS.night, 10)} />
      <ellipse {...isoEllipse(0, 0.05, zl - 0.02, 0.7)} fill={shade(TOKENS.metal, 20)} {...thin} />
      <ellipse {...isoEllipse(0, 0.05, zl, 0.16)} fill={TOKENS.metal} {...thin} />
      <defs><clipPath id={id}><ellipse {...win} /></clipPath></defs>
      <g clipPath={`url(#${id})`}>
      {liquids.map((c, k) => {
        const th = (k * Math.PI) / 4
        return (
          <g key={k} className="rpg-biomed-tube" transform={`translate(${f1(orbit.cx + orbit.rx * Math.cos(th))} ${f1(orbit.cy + orbit.ry * Math.sin(th))})`} style={{ animationDelay: `${f1(-k * 2.8 / 8)}s` }}>
            <rect x={-2.4} y={-11} width={4.8} height={12} rx={2.2} fill={mix(TOKENS.glass, 'transparent', 30)} {...thin} />
            <rect x={-1.8} y={-6} width={3.6} height={6.4} rx={1.6} fill={c} />
            <rect x={-2.6} y={-12} width={5.2} height={2.6} rx={1} fill={palette.secondary} {...thin} />
          </g>
        )
      })}
      </g>
      <polygon points={lid.left} fill={shade(palette.primary, 24)} {...line} />
      <polygon points={lid.right} fill={shade(palette.primary, 42)} {...line} />
      <path d={topPath} fillRule="evenodd" fill={tint(palette.primary, 24)} {...line} />
      <ellipse {...win} fill={mix(TOKENS.glass, 'transparent', 72)} {...thin} />
      <path d={`M ${win.cx - win.rx * 0.7} ${win.cy - win.ry * 0.35} Q ${win.cx - win.rx * 0.3} ${win.cy - win.ry * 0.8} ${win.cx + win.rx * 0.15} ${win.cy - win.ry * 0.85}`} fill="none" stroke={mix(TOKENS.paper, 'transparent', 25)} strokeWidth={1.2} strokeLinecap="round" />
    </g>
  )
}

const art: ClassArt = {
  Background,
  Companion,
  items: {
    'biomed.ecg-monitor': EcgMonitor,
    'biomed.mri-scan': MriScan,
    'biomed.microscope': Microscope,
    'biomed.dna-model': Dna,
    'biomed.prosthetic': Prosthetic,
    'biomed.centrifuge': Centrifuge,
  },
}
export default art
