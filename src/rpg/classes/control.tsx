import type { FC } from 'react'
import { FloorShadow, IsoBox, IsoCylinder, IsoLyingCylinder, OnWall, line } from '../art/kit'
import { INK, STROKE, TOKENS, WALL_H, WALL_W, isoEllipse, mix, project, pts, roomPt, shade, tint } from '../art/iso'
import type { ArtProps, ClassArt, CompanionProps } from '../types'
import './control.css'

/**
 * מהנדס בקרה ורובוטיקה (Control Engineer): a robot workshop. Pegboard walls with tools, a parts cabinet, an
 * emergency-stop box, an overhead rail whose trolley rolls along, and a hazard-striped work cell in the floor.
 * Follows the grid, stroke and token conventions of the theorist (src/rpg/art/STYLE.md).
 */

const P = (gx: number, gy: number, gz = 0) => project(gx, gy, gz)
const thin = { stroke: INK, strokeWidth: STROKE / 2, strokeLinejoin: 'round', strokeLinecap: 'round' } as const
const sparkle = (x: number, y: number, r = 6) => `M ${x} ${y - r} L ${x + r * 0.27} ${y - r * 0.27} L ${x + r} ${y} L ${x + r * 0.27} ${y + r * 0.27} L ${x} ${y + r} L ${x - r * 0.27} ${y + r * 0.27} L ${x - r} ${y} L ${x - r * 0.27} ${y - r * 0.27} Z`

/** A rod between two points: an outline, then the fill. */
const Link = ({ a, b, w, fill }: { a: { x: number; y: number }; b: { x: number; y: number }; w: number; fill: string }) => (
  <g strokeLinecap="round">
    <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={INK} strokeWidth={w + 3} />
    <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={fill} strokeWidth={w} />
  </g>
)

// ---------------------------------------------------------------- background

/** A pegboard with tools and a pressure gauge, an E-stop box and a parts cabinet; an overhead rail with a trolley; a hazard-striped work cell in the floor. */
const Background: FC<ArtProps> = ({ palette }) => {
  const wall = palette.primary
  const seam = shade(wall, 30)
  const steel = TOKENS.metal
  const cell = (k: number) => [roomPt(7 - k, 7 - k), roomPt(7 + k, 7 - k), roomPt(7 + k, 7 + k), roomPt(7 - k, 7 + k)]
  const wallBase = (
    <g>
      {Array.from({ length: 6 }, (_, i) => <line key={i} x1={(i + 1) * 32} y1={14} x2={(i + 1) * 32} y2={WALL_H} stroke={seam} strokeWidth={STROKE / 2} />)}
      <rect x={0} y={WALL_H - 22} width={WALL_W} height={22} fill={shade(wall, 22)} {...thin} />
      {/* the overhead rail */}
      <rect x={0} y={5} width={WALL_W} height={5} fill={tint(steel, 5)} {...thin} />
      <g stroke={shade(steel, 35)} strokeWidth={1}>{Array.from({ length: 12 }, (_, i) => <line key={i} x1={8 + i * 16} y1={5} x2={8 + i * 16} y2={10} />)}</g>
    </g>
  )
  return (
    <g className="rpg-control-bg">
      {/* floor: a work cell marked with hazard dashes */}
      <polygon points={pts(...cell(3.6))} fill="none" stroke={INK} strokeWidth={4.2} strokeLinejoin="round" />
      <polygon points={pts(...cell(3.6))} fill="none" stroke={palette.accent} strokeWidth={4.2} strokeLinejoin="round" strokeDasharray="6 6" />
      <polygon points={pts(...cell(2.4))} fill="none" stroke={palette.glow} strokeWidth={STROKE / 2} strokeOpacity={0.6} strokeDasharray="2 4" />
      <OnWall side="left">
        {wallBase}
        {/* the pegboard, toward the front corner, with hanging tools */}
        <rect x={6} y={22} width={64} height={84} rx={2} fill={tint(wall, 14)} {...line} />
        <g fill={shade(wall, 40)}>
          {Array.from({ length: 8 }, (_, r) => Array.from({ length: 7 }, (_, c) => <circle key={`${r}${c}`} cx={13 + c * 8.6} cy={29 + r * 10} r={0.9} />))}
        </g>
        {/* a spanner */}
        <g {...thin} fill={steel}>
          <path d="M 18 38 L 18 76 a 3.4 3.4 0 0 0 6.8 0 L 24.8 38 Z" />
          <path d="M 14.6 34 a 7.4 7.4 0 1 1 14.6 0 l -3.2 3.4 h -8 Z M 21.9 27 v 7" fill={steel} />
        </g>
        {/* pliers */}
        <g {...thin}>
          <path d="M 36 30 L 42 58 L 38 82 L 35 82 L 37 58 Z" fill={palette.secondary} />
          <path d="M 48 30 L 42 58 L 46 82 L 49 82 L 47 58 Z" fill={palette.secondary} />
          <path d="M 36 30 L 42 20 L 48 30 L 42 40 Z" fill={steel} />
          <circle cx={42} cy={52} r={1.5} fill={INK} />
        </g>
        {/* a coil of cable and a hex-key ring */}
        <circle cx={58} cy={46} r={9} fill="none" stroke={INK} strokeWidth={5.4} />
        <circle cx={58} cy={46} r={9} fill="none" stroke={palette.accent} strokeWidth={3} />
        <path d="M 58 55 q 3 10 8 16" fill="none" stroke={palette.accent} strokeWidth={2.2} strokeLinecap="round" />
        <circle cx={58} cy={88} r={4.4} fill="none" stroke={steel} strokeWidth={1.6} />
        <path d="M 54 88 l -4 4 M 62 88 l 4 4 M 58 92.4 v 5" stroke={steel} strokeWidth={1.6} strokeLinecap="round" />
        <rect x={2} y={104} width={72} height={5} fill={tint(wall, 6)} {...line} />
        {/* a pressure gauge near the back corner */}
        <circle cx={177} cy={40} r={12} fill={steel} {...line} />
        <circle cx={177} cy={40} r={9.2} fill={TOKENS.paper} {...thin} />
        <path d="M 170.4 46.6 A 9.2 9.2 0 0 1 169.6 38" fill="none" stroke={palette.glow} strokeWidth={1.8} />
        <path d="M 184.4 46.6 A 9.2 9.2 0 0 0 185 38" fill="none" stroke={palette.accent} strokeWidth={1.8} />
        <line x1={177} y1={40} x2={181.6} y2={34.4} stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
        <circle cx={177} cy={40} r={1.5} fill={INK} />
      </OnWall>
      <OnWall side="right">
        {wallBase}
        {/* the emergency-stop box, toward the back corner */}
        <rect x={8} y={20} width={32} height={42} rx={3} fill={palette.accent} {...line} />
        <circle cx={24} cy={38} r={11} fill={shade(palette.secondary, 30)} {...thin} />
        <circle cx={24} cy={36} r={9} fill={palette.secondary} {...line} />
        <path d="M 18 32 a 8 8 0 0 1 8 -4" fill="none" stroke={tint(palette.secondary, 50)} strokeWidth={1.6} strokeLinecap="round" />
        <text x={24} y={58} textAnchor="middle" fontSize={5.6} fontWeight={700} fill={INK}>E-STOP</text>
        {/* the trolley rolls along the rail */}
        <g className="rpg-control-trolley">
          <rect x={4} y={10} width={20} height={7} rx={2} fill={palette.accent} {...line} />
          <circle cx={9} cy={8} r={2.4} fill={shade(steel, 15)} {...thin} />
          <circle cx={19} cy={8} r={2.4} fill={shade(steel, 15)} {...thin} />
          <line x1={14} y1={17} x2={14} y2={22} stroke={INK} strokeWidth={1.6} strokeLinecap="round" />
          <path d="M 14 22 q 4 0 3 4 q -1 3 -4 2" fill="none" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
        </g>
        {/* a parts cabinet toward the far end: drawers with handles and label slots */}
        <rect x={152} y={22} width={36} height={80} rx={2} fill={shade(palette.secondary, 12)} {...line} />
        {Array.from({ length: 2 }, (_, c) => Array.from({ length: 5 }, (_, r) => (
          <g key={`${c}${r}`}>
            <rect x={155 + c * 16.2} y={25 + r * 15.4} width={14.6} height={13} rx={1} fill={tint(palette.secondary, 8 + ((r + c) % 2) * 8)} {...thin} />
            <rect x={159 + c * 16.2} y={27.4 + r * 15.4} width={6.6} height={3} fill={TOKENS.paper} stroke="none" />
            <line x1={158.6 + c * 16.2} y1={34.6 + r * 15.4} x2={166 + c * 16.2} y2={34.6 + r * 15.4} stroke={INK} strokeWidth={1.2} strokeLinecap="round" />
          </g>
        )))}
      </OnWall>
    </g>
  )
}

// ---------------------------------------------------------------- companion

/** כלב־רובוט: a robot dog, sitting, with a visor, floppy plate ears and a springy antenna tail. The tail wags and the visor blinks; it tilts its head and hops when clicked; wags fast and jumps when celebrating. */
const Companion: FC<CompanionProps> = ({ palette, mood }) => {
  const shell = palette.secondary
  const head = tint(shell, 10)
  const dark = shade(palette.primary, 45)
  return (
    <g className={`rpg-control-dog is-${mood}`}>
      <FloorShadow r={0.85} />
      <g className="rpg-control-dog-hop">
        <g className="rpg-control-dog-sparks" fill={palette.glow}>
          {[[18, 36], [100, 30], [12, 72], [106, 66]].map(([x, y], i) => <path key={i} d={sparkle(x, y)} />)}
        </g>
        {/* the tail: a spring ending in a bulb */}
        <g className="rpg-control-dog-tail">
          <path d="M 78 88 C 92 90 96 80 92 70 C 90 64 94 60 98 58" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <path d="M 78 88 C 92 90 96 80 92 70 C 90 64 94 60 98 58" fill="none" stroke={TOKENS.metal} strokeWidth={1.8} strokeLinecap="round" strokeDasharray="2.6 1.8" />
          <circle cx={99} cy={56} r={4.2} fill={palette.accent} {...line} />
        </g>
        {/* hind legs, front legs and paws */}
        <ellipse cx={42} cy={90} rx={10} ry={11} fill={shade(shell, 20)} {...line} />
        <ellipse cx={78} cy={90} rx={10} ry={11} fill={shade(shell, 20)} {...line} />
        {[[40, 100], [80, 100]].map(([x, y]) => <rect key={x} x={x - 8} y={y - 2.5} width={16} height={6} rx={3} fill={dark} {...line} />)}
        <ellipse cx={60} cy={80} rx={22} ry={21} fill={shell} {...line} />
        {/* the chest panel with rivets and a battery gauge */}
        <rect x={48} y={72} width={24} height={20} rx={3} fill={tint(shell, 28)} {...thin} />
        {[0, 1, 2].map(i => <rect key={i} x={51 + i * 7.4} y={76} width={5.4} height={6} rx={1} fill={palette.glow} {...thin} />)}
        {[[51, 87], [69, 87]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={1.2} fill={dark} />)}
        {[[52, 84], [68, 84]].map(([x]) => <rect key={x} x={x - 6} y={96} width={12} height={5} fill="none" />)}
        {[52, 68].map(x => (
          <g key={x}>
            <rect x={x - 5} y={88} width={10} height={13} rx={4} fill={tint(shell, 6)} {...line} />
            <rect x={x - 6} y={98} width={12} height={5} rx={2.5} fill={dark} {...line} />
          </g>
        ))}
        {/* the collar and its tag */}
        <path d="M 46 62 Q 60 70 74 62" fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />
        <path d="M 46 62 Q 60 70 74 62" fill="none" stroke={palette.accent} strokeWidth={3.4} strokeLinecap="round" />
        <circle cx={60} cy={69} r={3.2} fill={palette.accent} {...thin} />
        <g className="rpg-control-dog-head">
          {/* floppy plate ears */}
          <g className="rpg-control-dog-ear-l"><path d="M 40 32 L 28 36 L 26 58 L 38 52 Z" fill={dark} {...line} /><circle cx={32} cy={42} r={1.6} fill={palette.accent} /></g>
          <g className="rpg-control-dog-ear-r"><path d="M 80 32 L 92 36 L 94 58 L 82 52 Z" fill={dark} {...line} /><circle cx={88} cy={42} r={1.6} fill={palette.accent} /></g>
          {/* a bolt on top */}
          <rect x={56} y={23} width={8} height={5} rx={1} fill={TOKENS.metal} {...thin} />
          <rect x={38} y={26} width={44} height={36} rx={11} fill={head} {...line} />
          {/* the visor and its eyes */}
          <rect x={41} y={34} width={38} height={15} rx={7.5} fill={dark} {...line} />
          <g className="rpg-control-dog-eyes">
            <circle cx={51} cy={41.5} r={4.6} fill={palette.glow} {...thin} />
            <circle cx={69} cy={41.5} r={4.6} fill={palette.glow} {...thin} />
            <circle cx={52.4} cy={40} r={1.3} fill={TOKENS.paper} />
            <circle cx={70.4} cy={40} r={1.3} fill={TOKENS.paper} />
          </g>
          {/* the muzzle: a nose and a smiling mouth of LED segments */}
          <rect x={50} y={50} width={20} height={11} rx={5} fill={tint(shell, 38)} {...thin} />
          <ellipse cx={60} cy={53.4} rx={4.4} ry={2.8} fill={INK} />
          <path d="M 54 58 Q 60 62 66 58" fill="none" stroke={INK} strokeWidth={1.2} strokeLinecap="round" />
        </g>
      </g>
    </g>
  )
}

// ---------------------------------------------------------------- items

const dec = (x: number, lo: number, hi: number, a: number, b: number) => a + ((Math.log10(x) - Math.log10(lo)) / (Math.log10(hi) - Math.log10(lo))) * (b - a)

/** דיאגרמת Bode (left wall): the magnitude (dB) and phase (°) of the open loop L(s) = 3 / (s(1 + s/10)), on a log frequency axis; the gain crossover and the phase margin are marked. A cursor sweeps the frequency. */
const BodePlot: FC<ArtProps> = ({ palette }) => {
  const paper = TOKENS.paper
  const x0 = 22, x1 = 102
  const my0 = 21, my1 = 50, py0 = 58, py1 = 84
  const K = 3, wp = 10
  const mag = (w: number) => 20 * Math.log10(K / (w * Math.sqrt(1 + (w / wp) ** 2)))
  const ph = (w: number) => -90 - (Math.atan(w / wp) * 180) / Math.PI
  const dbY = (db: number) => my1 - ((db + 52) / 84) * (my1 - my0)
  const phY = (p: number) => py1 - ((p + 190) / 110) * (py1 - py0)
  const ws = Array.from({ length: 41 }, (_, i) => Math.pow(10, -1 + (i * 3) / 40))
  const curve = (f: (w: number) => number, y: (v: number) => number) => ws.map((w, i) => `${i ? 'L' : 'M'} ${dec(w, 0.1, 100, x0, x1).toFixed(1)} ${y(f(w)).toFixed(1)}`).join(' ')
  let wc = 1
  for (let i = 0; i < 60; i++) wc = (wc + K / Math.sqrt(1 + (wc / wp) ** 2)) / 2 // solves |L| = 1 by fixed point
  const xc = dec(wc, 0.1, 100, x0, x1)
  const ink = shade(palette.primary, 25)
  const grid = (y0: number, y1: number) => (
    <g stroke={tint(ink, 55)} strokeWidth={0.4}>
      {[0.1, 1, 10, 100].map(d => <line key={d} x1={dec(d, 0.1, 100, x0, x1)} y1={y0} x2={dec(d, 0.1, 100, x0, x1)} y2={y1} strokeWidth={0.7} />)}
      {[0.1, 1, 10].flatMap(d => [2, 3, 4, 5, 6, 7, 8, 9].map(k => <line key={`${d}${k}`} x1={dec(d * k, 0.1, 100, x0, x1)} y1={y0} x2={dec(d * k, 0.1, 100, x0, x1)} y2={y1} />))}
      <line x1={x0} y1={y0} x2={x0} y2={y1} stroke={ink} strokeWidth={0.8} /><line x1={x0} y1={y1} x2={x1} y2={y1} stroke={ink} strokeWidth={0.8} />
    </g>
  )
  return (
    <g className="rpg-control-bode">
      <rect x={6} y={10} width={108} height={86} rx={3} fill={palette.secondary} {...line} />
      <rect x={11} y={15} width={98} height={76} rx={1.5} fill={shade(paper, 4)} {...line} />
      {grid(my0, my1)}{grid(py0, py1)}
      {/* the 0 dB and −180° lines */}
      <line x1={x0} y1={dbY(0)} x2={x1} y2={dbY(0)} stroke={palette.accent} strokeWidth={0.9} strokeDasharray="2.4 1.6" />
      <line x1={x0} y1={phY(-180)} x2={x1} y2={phY(-180)} stroke={palette.accent} strokeWidth={0.9} strokeDasharray="2.4 1.6" />
      <path d={curve(mag, dbY)} fill="none" stroke={shade(palette.primary, 10)} strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round" />
      <path d={curve(ph, phY)} fill="none" stroke={shade(palette.primary, 10)} strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round" />
      {/* the gain crossover (|L| = 0 dB) and the phase margin */}
      <line x1={xc} y1={my0} x2={xc} y2={py1} stroke={ink} strokeWidth={0.6} strokeDasharray="1.6 1.4" />
      <circle cx={xc} cy={dbY(0)} r={2.2} fill={palette.accent} {...thin} />
      <circle cx={xc} cy={phY(ph(wc))} r={2.2} fill={palette.accent} {...thin} />
      <path d={`M ${xc + 3.6} ${phY(ph(wc))} L ${xc + 3.6} ${phY(-180)}`} stroke={ink} strokeWidth={1} />
      <path d={`M ${xc + 3.6} ${phY(-180)} l -1.6 -2.8 l 3.2 0 Z`} fill={ink} />
      <g fill={ink} fontSize={4.6}>
        <text x={xc + 6.4} y={(phY(ph(wc)) + phY(-180)) / 2 + 1.6}>PM</text>
        <text x={13} y={my0 + 5}>dB</text>
        <text x={13} y={py0 + 5}>∠°</text>
        <text x={x1 - 9} y={py1 + 5.2}>log ω</text>
        <text x={xc - 5} y={my0 - 1.4}>ωc</text>
      </g>
      {/* the sweep cursor */}
      <g className="rpg-control-sweep">
        <line x1={x0} y1={my0 - 1} x2={x0} y2={py1} stroke={palette.glow} strokeWidth={1.3} />
        <path d={`M ${x0 - 2.4} ${my0 - 1} L ${x0 + 2.4} ${my0 - 1} L ${x0} ${my0 + 3} Z`} fill={palette.glow} {...thin} />
      </g>
      <rect x={4} y={94} width={112} height={5} rx={1} fill={shade(palette.secondary, 25)} {...line} />
    </g>
  )
}

/** לוח דיאגרמת בלוקים (right wall): a whiteboard with a closed loop: reference r, summing junction, controller C(s), plant G(s), output y, and the feedback path. A signal packet runs round the loop. */
const BlockDiagram: FC<ArtProps> = ({ palette }) => {
  const board = tint(TOKENS.paper, 35)
  const pen = shade(palette.primary, 35)
  const loop = 'M 35 44 H 98 V 68 H 30 V 49'
  const arrow = (x: number, y: number, dir: 'r' | 'u') => <path d={dir === 'r' ? `M ${x} ${y} l -3.4 -2 v 4 Z` : `M ${x} ${y} l -2 3.4 h 4 Z`} fill={pen} />
  return (
    <g className="rpg-control-blocks">
      <rect x={5} y={9} width={110} height={82} rx={3} fill={TOKENS.metal} {...line} />
      <rect x={10} y={14} width={100} height={72} rx={1.5} fill={board} {...line} />
      <g fill="none" stroke={pen} strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round">
        <path d="M 16 44 H 24.4" /><path d="M 35.4 44 H 42" /><path d="M 60 44 H 70" /><path d="M 90 44 H 106" />
        <path d="M 98 44 V 68 H 30 V 49.6" />
        <circle cx={30} cy={44} r={5.4} />
        <path d="M 26.6 40.6 L 33.4 47.4 M 26.6 47.4 L 33.4 40.6" strokeWidth={0.7} />
        <rect x={42} y={35} width={18} height={18} rx={1.4} />
        <rect x={70} y={35} width={20} height={18} rx={1.4} />
        <circle cx={98} cy={44} r={1.7} fill={pen} />
      </g>
      {arrow(24.8, 44, 'r')}{arrow(42.4, 44, 'r')}{arrow(70.4, 44, 'r')}{arrow(106.4, 44, 'r')}{arrow(30, 49.4, 'u')}
      <g fill={pen} fontSize={6.6} fontWeight={700}>
        <text x={16.4} y={41}>r</text>
        <text x={34.4} y={41} fontSize={5.2}>e</text>
        <text x={46.4} y={47}>C</text>
        <text x={75} y={47}>G</text>
        <text x={63} y={41} fontSize={5.2}>u</text>
        <text x={100} y={41}>y</text>
        <text x={22.6} y={41.6} fontSize={6}>+</text>
        <text x={32.4} y={56.6} fontSize={7}>−</text>
        <text x={56} y={64.4} fontSize={5}>feedback</text>
      </g>
      <path className="rpg-control-packet" d={loop} fill="none" stroke={palette.accent} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" pathLength={100} />
      {/* the tray, a marker and an eraser */}
      <rect x={8} y={86} width={104} height={5} rx={1} fill={shade(TOKENS.metal, 22)} {...line} />
      <rect x={20} y={83} width={13} height={3.6} rx={1.6} fill={palette.accent} {...thin} />
      <rect x={82} y={82.4} width={16} height={4.4} rx={1} fill={palette.secondary} {...thin} />
    </g>
  )
}

/** זרוע רובוטית (floor): a three-joint arm on a turret holding a workpiece: shoulder, elbow, wrist and a two-finger gripper. Shoulder and elbow swing the workpiece down and back while the wrist keeps the gripper pointing down. */
const RobotArm: FC<ArtProps> = ({ palette }) => {
  const arm = palette.secondary
  const sh = { x: 58, y: 62 }
  const el = { x: sh.x + 28 * Math.cos((-60 * Math.PI) / 180), y: sh.y + 28 * Math.sin((-60 * Math.PI) / 180) }
  const wr = { x: el.x + 24 * Math.cos((25 * Math.PI) / 180), y: el.y + 24 * Math.sin((25 * Math.PI) / 180) }
  const joint = (p: { x: number; y: number }, r = 5) => (
    <g><circle cx={p.x} cy={p.y} r={r} fill={tint(arm, 20)} {...line} /><circle cx={p.x} cy={p.y} r={r * 0.4} fill={palette.accent} {...thin} /></g>
  )
  const o = (p: { x: number; y: number }) => ({ transformOrigin: `${p.x}px ${p.y}px` })
  return (
    <g className="rpg-control-arm">
      <FloorShadow r={1.1} />
      <IsoCylinder gx={0} gy={0} r={0.85} h={0.3} fill={palette.primary} top={tint(palette.primary, 12)} />
      <IsoCylinder gx={0} gy={0} z={0.3} r={0.55} h={0.35} fill={shade(arm, 10)} top={tint(arm, 10)} />
      <rect x={sh.x - 7} y={sh.y - 2} width={14} height={P(0, 0, 0.65).y - sh.y + 2} fill={shade(arm, 10)} {...line} />
      <g className="rpg-control-shoulder" style={o(sh)}>
        <Link a={sh} b={el} w={7} fill={arm} />
        <rect x={sh.x - 3} y={sh.y - 22} width={14} height={4} fill="none" />
        <g className="rpg-control-elbow" style={o(el)}>
          <Link a={el} b={wr} w={6} fill={tint(arm, 12)} />
          <g className="rpg-control-wrist" style={o(wr)}>
            <rect x={wr.x - 4} y={wr.y} width={8} height={5} rx={1} fill={shade(arm, 25)} {...line} />
            {/* the gripper: two fingers on either side of the workpiece */}
            <path d={`M ${wr.x - 6.4} ${wr.y + 4} v 11 h 3 v -4 h 1`} fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
            <path d={`M ${wr.x + 6.4} ${wr.y + 4} v 11 h -3 v -4 h -1`} fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
            <path d={`M ${wr.x - 6.4} ${wr.y + 4} v 11 h 3 v -4 h 1`} fill="none" stroke={TOKENS.metal} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
            <path d={`M ${wr.x + 6.4} ${wr.y + 4} v 11 h -3 v -4 h -1`} fill="none" stroke={TOKENS.metal} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
            <rect x={wr.x - 3.6} y={wr.y + 9} width={7.2} height={7.2} rx={1} fill={palette.accent} {...thin} />
          </g>
          {joint(wr, 4.4)}
        </g>
        {joint(el, 5)}
      </g>
      {joint(sh, 6)}
    </g>
  )
}

/** מטוטלת הפוכה (floor): a cart on a rail balancing an upright pole. The cart drives back and forth and the pole leans toward the cart's acceleration, as a balancing controller keeps it. */
const Pendulum: FC<ArtProps> = ({ palette }) => {
  const metal = TOKENS.metal
  const cz = 0.34 // top of the cart
  const piv = P(0, 0, cz + 0.05)
  const top = { x: piv.x, y: piv.y - 46 }
  return (
    <g className="rpg-control-pendulum">
      <FloorShadow r={1.4} />
      {/* the rail: two end stops and a slotted bar on legs */}
      {[-1.25, 1.1].map(x => <IsoBox key={x} x={x} y={-0.35} w={0.15} d={0.7} h={0.5} fill={shade(palette.primary, 20)} />)}
      <IsoBox x={-1.3} y={-0.25} w={2.7} d={0.5} h={0.18} fill={palette.primary} top={tint(palette.primary, 14)} />
      {(() => {
        const a = P(-1.1, 0, 0.19), b = P(1.2, 0, 0.19)
        return <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={shade(palette.primary, 55)} strokeWidth={1.4} strokeLinecap="round" />
      })()}
      <g className="rpg-control-cart">
        <IsoBox x={-0.45} y={-0.32} z={0.17} w={0.9} d={0.64} h={cz - 0.17} fill={palette.secondary} top={tint(palette.secondary, 12)} />
        {/* the wheels on the front side */}
        {[-0.28, 0.28].map(x => { const w = P(x, 0.32, 0.2); return <circle key={x} cx={w.x} cy={w.y} r={3.2} fill={shade(palette.primary, 40)} {...thin} /> })}
        {/* the pivot with its encoder, the pole and the bob */}
        <g className="rpg-control-pole" style={{ transformOrigin: `${piv.x}px ${piv.y}px` }}>
          <line x1={piv.x} y1={piv.y} x2={top.x} y2={top.y} stroke={INK} strokeWidth={4.6} strokeLinecap="round" />
          <line x1={piv.x} y1={piv.y} x2={top.x} y2={top.y} stroke={metal} strokeWidth={2.2} strokeLinecap="round" />
          <circle cx={top.x} cy={top.y} r={6.4} fill={palette.accent} {...line} />
          <circle cx={top.x - 1.8} cy={top.y - 1.8} r={1.6} fill={tint(palette.accent, 50)} />
        </g>
        <circle cx={piv.x} cy={piv.y} r={4} fill={shade(palette.primary, 25)} {...line} />
        <circle cx={piv.x} cy={piv.y} r={1.4} fill={palette.glow} />
      </g>
    </g>
  )
}

/** רחפן (floor): a quadcopter hovering over its landing pad: a body with a camera gimbal and battery, four arms with motors, LEDs and propellers. The propellers spin in the horizontal plane. */
const Drone: FC<ArtProps> = ({ palette }) => {
  const zb = 1.15
  const arms: [number, number, boolean][] = [[0, -0.95, false], [0.95, 0, true], [0, 0.95, true], [-0.95, 0, false]]
  const pad = isoEllipse(0, 0, 0.08, 1.35)
  const order = [...arms].sort((a, b) => a[0] + a[1] - (b[0] + b[1]))
  const prop = (gx: number, gy: number, i: number) => {
    const c = P(gx, gy, zb + 0.22)
    return (
      <g key={i} transform={`translate(${c.x} ${c.y}) scale(1 0.5)`}>
        <circle r={14} fill={mix(TOKENS.glass, 'transparent', 78)} stroke={mix(palette.glow, 'transparent', 45)} strokeWidth={0.8} />
        <g className="rpg-control-prop" style={{ animationDelay: `${-i * 0.13}s` }}>
          <path d="M -14 0 L 0 -1.6 L 14 0 L 0 1.6 Z" fill={INK} stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
          <path d="M -12.4 0 L 0 -0.8 L 12.4 0 L 0 0.8 Z" fill={tint(TOKENS.metal, 20)} />
        </g>
        <circle r={2.3} fill={palette.accent} stroke={INK} strokeWidth={1} />
      </g>
    )
  }
  const bd = P(0, 0, zb)
  return (
    <g className="rpg-control-drone">
      <FloorShadow r={1.3} />
      {/* the landing pad with its H */}
      <IsoCylinder r={1.35} h={0.08} fill={shade(palette.primary, 25)} top={shade(palette.primary, 12)} />
      <ellipse {...pad} rx={pad.rx * 0.82} ry={pad.ry * 0.82} fill="none" stroke={palette.accent} strokeWidth={1.4} strokeDasharray="5 3" />
      <polygon points={pts(P(-0.35, -0.38, 0.09), P(-0.2, -0.38, 0.09), P(-0.2, -0.05, 0.09), P(0.2, -0.05, 0.09), P(0.2, -0.38, 0.09), P(0.35, -0.38, 0.09), P(0.35, 0.38, 0.09), P(0.2, 0.38, 0.09), P(0.2, 0.05, 0.09), P(-0.2, 0.05, 0.09), P(-0.2, 0.38, 0.09), P(-0.35, 0.38, 0.09))} fill={mix(palette.primary, TOKENS.paper, 55)} stroke="none" />
      {/* skids */}
      {[[-0.3, -0.3], [0.3, -0.3], [0.3, 0.3], [-0.3, 0.3]].map(([x, y], i) => {
        const a = P(x, y, zb - 0.1), b = P(x * 1.7, y * 1.7, 0.1)
        return <g key={i}><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={INK} strokeWidth={3} strokeLinecap="round" /><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={TOKENS.metal} strokeWidth={1.2} strokeLinecap="round" /></g>
      })}
      {/* the arms and motors, back to front; the propellers sit above their motors */}
      {order.map(([gx, gy, front], i) => {
        const a = P(0, 0, zb), b = P(gx, gy, zb)
        return (
          <g key={i}>
            {gx + gy > 0 && i === 2 && <IsoBox x={-0.32} y={-0.32} z={zb - 0.12} w={0.64} d={0.64} h={0.3} fill={palette.secondary} top={tint(palette.secondary, 12)} />}
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={INK} strokeWidth={5} strokeLinecap="round" />
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={shade(palette.primary, 5)} strokeWidth={2.6} strokeLinecap="round" />
            <IsoCylinder gx={gx} gy={gy} z={zb} r={0.2} h={0.22} fill={shade(palette.primary, 35)} top={tint(palette.primary, 10)} />
            <circle cx={P(gx, gy, zb + 0.02).x} cy={P(gx, gy, zb).y + 3} r={1.5} fill={front ? palette.glow : palette.accent} />
            {prop(gx, gy, i)}
          </g>
        )
      })}
      {/* the camera gimbal under the nose and the battery on top */}
      <circle cx={P(0.3, 0.3, zb - 0.3).x} cy={P(0.3, 0.3, zb - 0.3).y} r={4.2} fill={TOKENS.night} {...line} />
      <circle cx={P(0.3, 0.3, zb - 0.3).x + 1} cy={P(0.3, 0.3, zb - 0.3).y - 1} r={1.2} fill={palette.glow} />
      <IsoBox x={-0.2} y={-0.2} z={zb + 0.18} w={0.4} d={0.4} h={0.1} fill={palette.accent} />
      <circle cx={bd.x} cy={bd.y - 0.5} r={0.01} fill="none" />
    </g>
  )
}

/** מסוע (floor): a belt conveyor on legs with end rollers, side rails and a photo-eye across the belt; crates ride along the belt, passing the sensor. */
const Conveyor: FC<ArtProps> = ({ palette }) => {
  const gx = -1.5, w = 3.0, gy = -0.45, d = 0.9, zb = 0.5
  const belt = shade(palette.primary, 40)
  const crate = (x: number, k: number) => (
    <g key={k} className="rpg-control-crate" style={{ animationDelay: `${-k * 2.6}s` }}>
      <IsoBox x={x} y={-0.28} z={zb + 0.2} w={0.56} d={0.56} h={0.5} fill={k % 2 ? tint(palette.secondary, 8) : palette.secondary} />
      <polygon points={pts(P(x + 0.28, -0.28, zb + 0.7), P(x + 0.28, 0.28, zb + 0.7), P(x + 0.28, 0.28, zb + 0.55), P(x + 0.28, -0.28, zb + 0.55))} fill="none" />
      <line x1={P(x, -0.28, zb + 0.7).x} y1={P(x, -0.28, zb + 0.7).y} x2={P(x + 0.56, 0.28, zb + 0.7).x} y2={P(x + 0.56, 0.28, zb + 0.7).y} stroke={palette.accent} strokeWidth={1.6} strokeLinecap="round" />
    </g>
  )
  const eye = (side: 1 | -1) => {
    const base = P(0.1, side * 0.62, 0.2), top = P(0.1, side * 0.62, 1.4)
    return (
      <g>
        <IsoCylinder gx={0.1} gy={side * 0.62} z={0.2} r={0.09} h={1.2} fill={shade(TOKENS.metal, 8)} />
        <circle cx={top.x} cy={top.y} r={3} fill={side > 0 ? palette.glow : palette.accent} {...thin} />
        <circle cx={base.x} cy={base.y} r={0} />
      </g>
    )
  }
  const a = P(0.1, -0.62, 1.4), b = P(0.1, 0.62, 1.4)
  return (
    <g className="rpg-control-conveyor">
      <FloorShadow r={1.7} />
      {[[gx + 0.2, gy + 0.1], [gx + w - 0.4, gy + 0.1], [gx + 0.2, gy + d - 0.3], [gx + w - 0.4, gy + d - 0.3]].map(([x, y], i) => <IsoBox key={i} x={x} y={y} w={0.2} d={0.2} h={zb - 0.05} fill={shade(palette.secondary, 25)} />)}
      {eye(-1)}
      <IsoBox x={gx} y={gy} z={zb - 0.05} w={w} d={d} h={0.3} fill={palette.secondary} top={belt} />
      {/* the belt's cleats */}
      {Array.from({ length: 11 }, (_, i) => {
        const x = gx + 0.15 + i * 0.27, p0 = P(x, gy + 0.05, zb + 0.25), p1 = P(x, gy + d - 0.05, zb + 0.25)
        return <line key={i} x1={p0.x} y1={p0.y} x2={p1.x} y2={p1.y} stroke={tint(belt, 12)} strokeWidth={0.9} />
      })}
      <IsoLyingCylinder axis="gy" gx={gx + w} gy={gy + d} z={zb + 0.1} r={0.2} len={d} fill={TOKENS.metal} />
      {/* side rails */}
      <IsoBox x={gx} y={gy + d} z={zb + 0.25} w={w} d={0.08} h={0.2} fill={palette.accent} />
      {[-0.95, 0.35].map((x, k) => crate(x, k))}
      {eye(1)}
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={palette.glow} strokeWidth={1.1} strokeDasharray="2 2.4" strokeLinecap="round" />
    </g>
  )
}

const art: ClassArt = {
  Background,
  Companion,
  items: {
    'control.bode-plot': BodePlot,
    'control.block-diagram': BlockDiagram,
    'control.robot-arm': RobotArm,
    'control.pendulum': Pendulum,
    'control.drone': Drone,
    'control.conveyor': Conveyor,
  },
}
export default art
