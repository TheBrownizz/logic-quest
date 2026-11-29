import type { FC, ReactNode } from 'react'
import { FloorShadow, IsoBox, IsoCylinder, OnWall, line } from '../art/kit'
import { INK, ROOM_ORIGIN, STROKE, TOKENS, WALL_H, WALL_UNITS, WALL_W, isoEllipse, mix, project, pts, roomPt, shade, tint, useSvgId } from '../art/iso'
import type { ArtProps, ClassArt, CompanionProps } from '../types'
import './rf.css'

/**
 * מהנדס תקשורת ו-RF (RF Engineer): an antenna tower room. Steel-blue panelled walls, a window onto a lattice
 * mast, a mast with a blinking aviation beacon on the roof corner, and concentric wavefronts inlaid in the floor.
 * Follows the grid, stroke and token conventions of the theorist (src/rpg/art/STYLE.md).
 */

const P = (gx: number, gy: number, gz = 0) => project(gx, gy, gz)
const thin = { stroke: INK, strokeWidth: STROKE / 2, strokeLinejoin: 'round', strokeLinecap: 'round' } as const
const sparkle = (x: number, y: number, r = 6) => `M ${x} ${y - r} L ${x + r * 0.27} ${y - r * 0.27} L ${x + r} ${y} L ${x + r * 0.27} ${y + r * 0.27} L ${x} ${y + r} L ${x - r * 0.27} ${y + r * 0.27} L ${x - r} ${y} L ${x - r * 0.27} ${y - r * 0.27} Z`

/** A lattice mast in flat (wall) coordinates: two rails and zig-zag braces, from y = bottom up to y = top, centred on cx. */
function Lattice({ cx, top, bottom, w, stone, steps }: { cx: number; top: number; bottom: number; w: number; stone: string; steps: number }) {
  const h = (bottom - top) / steps
  return (
    <g stroke={stone} strokeWidth={1.4} strokeLinecap="round" fill="none">
      <line x1={cx - w / 2} y1={top} x2={cx - w / 2} y2={bottom} />
      <line x1={cx + w / 2} y1={top} x2={cx + w / 2} y2={bottom} />
      {Array.from({ length: steps }, (_, i) => {
        const y0 = top + i * h, y1 = y0 + h
        return <path key={i} d={`M ${cx - w / 2} ${i % 2 ? y1 : y0} L ${cx + w / 2} ${i % 2 ? y0 : y1}`} strokeWidth={1} />
      })}
      {Array.from({ length: steps + 1 }, (_, i) => <line key={i} x1={cx - w / 2} y1={top + i * h} x2={cx + w / 2} y2={top + i * h} strokeWidth={1} />)}
    </g>
  )
}

// ---------------------------------------------------------------- background

/** Steel panels with rivets, a window onto a lattice mast, a cable tray, an RF-hazard sign, wavefronts in the floor and a roof mast whose beacon blinks. */
const Background: FC<ArtProps> = ({ palette }) => {
  const steel = palette.primary
  const seam = shade(steel, 30)
  const sky = mix(TOKENS.night, steel, 20)
  const panels = (side: 'left' | 'right') => {
    const cols = 6, w = WALL_W / cols
    return (
      <g stroke={seam} strokeWidth={STROKE / 2} strokeLinecap="round">
        {Array.from({ length: cols - 1 }, (_, i) => <line key={i} x1={(i + 1) * w} y1={0} x2={(i + 1) * w} y2={WALL_H} />)}
        <line x1={0} y1={WALL_H - 24} x2={WALL_W} y2={WALL_H - 24} />
        {Array.from({ length: cols }, (_, i) => [i * w + 4, (i + 1) * w - 4].map(x => [5, WALL_H - 29].map(y => (
          <circle key={`${i}-${x}-${y}`} cx={x + (side === 'left' ? 0 : 0)} cy={y} r={0.9} fill={tint(steel, 20)} stroke="none" />
        ))))}
      </g>
    )
  }
  const ring = (k: number) => isoEllipse(7, 7, 0, k, ROOM_ORIGIN)
  // the roof mast, at the back corner above the walls
  const m = (z: number) => roomPt(-0.22, -0.22, z)
  const z0 = WALL_UNITS + 0.05, z1 = WALL_UNITS + 0.9
  return (
    <g className="rpg-rf-bg">
      {/* floor: wavefronts spreading from the middle of the room */}
      <g fill="none" stroke={palette.glow} strokeOpacity={0.55}>
        {[1.1, 1.9, 2.7, 3.5].map((r, i) => <ellipse key={r} {...ring(r)} strokeWidth={i === 0 ? STROKE : STROKE / 2} strokeDasharray={i === 0 ? undefined : '6 4'} />)}
      </g>
      <OnWall side="left">
        {panels('left')}
        {/* a cable tray along the top with cables dropping to the corner */}
        <rect x={0} y={8} width={WALL_W} height={5} fill={shade(steel, 22)} {...thin} />
        <path d="M 150 13 q 0 12 10 14 M 158 13 q 0 18 14 22" fill="none" stroke={palette.accent} strokeWidth={1.6} strokeLinecap="round" />
        {/* the window, toward the front corner: a lattice mast against the night sky */}
        <rect x={10} y={32} width={56} height={84} rx={2} fill={tint(steel, 20)} {...line} />
        <rect x={16} y={38} width={44} height={72} fill={sky} {...line} />
        <Lattice cx={42} top={44} bottom={110} w={9} stone={tint(steel, 30)} steps={7} />
        <path d="M 30 56 L 54 56 M 33 74 L 51 74" stroke={tint(steel, 30)} strokeWidth={1.6} strokeLinecap="round" />
        <path d="M 22 50 q 6 -8 14 -8 M 62 50" fill="none" stroke={palette.glow} strokeWidth={1.1} strokeLinecap="round" opacity={0.7} />
        <path d="M 48 44 q 6 -4 12 0 M 51 38 q 9 -6 18 0" fill="none" stroke={palette.glow} strokeWidth={1.1} strokeLinecap="round" opacity={0.7} transform="translate(-4 4)" />
        <circle cx={42} cy={43} r={1.9} fill={palette.accent} />
        <rect x={6} y={114} width={64} height={5} fill={tint(steel, 8)} {...line} />
        {/* a vertical conduit by the corner */}
        <rect x={176} y={14} width={6} height={WALL_H - 14} fill={shade(steel, 20)} {...thin} />
      </OnWall>
      <OnWall side="right">
        {panels('right')}
        <rect x={0} y={8} width={WALL_W} height={5} fill={shade(steel, 22)} {...thin} />
        {/* an RF-hazard sign: a triangle with radiating arcs */}
        <path d="M 22 16 L 40 48 L 4 48 Z" transform="translate(2 4)" fill={palette.accent} {...line} />
        <g transform="translate(2 4)" fill="none" stroke={INK} strokeWidth={1.6} strokeLinecap="round">
          <circle cx={22} cy={38} r={1.6} fill={INK} stroke="none" />
          <path d="M 22 38 L 22 29" />
          <path d="M 16.5 30 a 8 8 0 0 1 11 0 M 13.5 26.5 a 12 12 0 0 1 17 0" strokeWidth={1.3} />
        </g>
        {/* a distant mast in a small window, toward the far end */}
        <rect x={156} y={30} width={32} height={50} rx={2} fill={tint(steel, 20)} {...line} />
        <rect x={160} y={34} width={24} height={42} fill={sky} {...line} />
        <Lattice cx={172} top={40} bottom={76} w={5} stone={tint(steel, 30)} steps={5} />
        <circle cx={172} cy={39} r={1.5} fill={palette.accent} />
        <path d="M 4 98 h 40 M 4 108 h 40" stroke={seam} strokeWidth={2} strokeLinecap="round" />
      </OnWall>
      {/* the roof mast: two rails, braces, a crossarm and the beacon */}
      <g className="rpg-rf-mast">
        <g stroke={INK} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <line x1={m(z0).x - 3} y1={m(z0).y} x2={m(z1).x - 1.5} y2={m(z1).y} />
          <line x1={m(z0).x + 3} y1={m(z0).y} x2={m(z1).x + 1.5} y2={m(z1).y} />
        </g>
        <g stroke={tint(steel, 40)} strokeWidth={1} strokeLinecap="round">
          <line x1={m(z0).x - 3} y1={m(z0).y} x2={m(z1).x - 1.5} y2={m(z1).y} />
          <line x1={m(z0).x + 3} y1={m(z0).y} x2={m(z1).x + 1.5} y2={m(z1).y} />
          <path d={`M ${m(z0).x - 3} ${m(z0).y} L ${m(z0 + 0.4).x + 2.2} ${m(z0 + 0.4).y} L ${m(z0 + 0.8).x - 1.8} ${m(z0 + 0.8).y}`} fill="none" />
        </g>
        <line x1={m(z0 + 0.5).x - 8} y1={m(z0 + 0.5).y} x2={m(z0 + 0.5).x + 8} y2={m(z0 + 0.5).y} stroke={INK} strokeWidth={3.4} strokeLinecap="round" />
        <line x1={m(z0 + 0.5).x - 8} y1={m(z0 + 0.5).y} x2={m(z0 + 0.5).x + 8} y2={m(z0 + 0.5).y} stroke={palette.accent} strokeWidth={1.6} strokeLinecap="round" />
        <circle className="rpg-rf-beacon-halo" cx={m(z1).x} cy={m(z1).y - 1} r={7} fill={mix(palette.accent, 'transparent', 70)} />
        <circle className="rpg-rf-beacon" cx={m(z1).x} cy={m(z1).y - 1} r={2.8} fill={palette.accent} {...thin} />
      </g>
    </g>
  )
}

// ---------------------------------------------------------------- companion

/** עטלף משדר: a bat with a little transmit antenna on its head. Its wings flutter and signal arcs pulse; it tilts when clicked; flaps wide and hops when celebrating. */
const Companion: FC<CompanionProps> = ({ palette, mood }) => {
  const fur = shade(palette.primary, 10)
  const furLight = tint(fur, 22)
  const wing = mix(palette.primary, palette.secondary, 55)
  const wingDark = shade(wing, 24)
  const eye = palette.glow
  return (
    <g className={`rpg-rf-bat is-${mood}`}>
      <FloorShadow r={0.75} />
      <g className="rpg-rf-bat-hop">
        <g className="rpg-rf-bat-sparks" fill={palette.glow}>
          {[[18, 30], [102, 26], [12, 64], [108, 60]].map(([x, y], i) => <path key={i} d={sparkle(x, y)} />)}
        </g>
        {/* wings: a membrane stretched between finger bones, scalloped below */}
        <g className="rpg-rf-bat-wing-l">
          <path d="M 44 66 C 30 52 16 50 6 56 C 12 60 11 66 14 70 C 17 66 22 70 24 76 C 29 72 34 78 38 84 Z" fill={wing} {...line} />
          <path d="M 44 66 L 8 57 M 44 68 L 14 70 M 44 70 L 25 77" stroke={wingDark} strokeWidth={1.2} fill="none" strokeLinecap="round" />
          <circle cx={7} cy={56} r={1.7} fill={furLight} {...thin} />
        </g>
        <g className="rpg-rf-bat-wing-r">
          <path d="M 76 66 C 90 52 104 50 114 56 C 108 60 109 66 106 70 C 103 66 98 70 96 76 C 91 72 86 78 82 84 Z" fill={wing} {...line} />
          <path d="M 76 66 L 112 57 M 76 68 L 106 70 M 76 70 L 95 77" stroke={wingDark} strokeWidth={1.2} fill="none" strokeLinecap="round" />
          <circle cx={113} cy={56} r={1.7} fill={furLight} {...thin} />
        </g>
        {/* feet */}
        <g stroke={palette.accent} strokeWidth={2.2} strokeLinecap="round">
          <path d="M 52 97 l -3 4 M 52 97 l 0 5 M 52 97 l 3 4" />
          <path d="M 68 97 l -3 4 M 68 97 l 0 5 M 68 97 l 3 4" />
        </g>
        <ellipse cx={60} cy={78} rx={19} ry={21} fill={fur} {...line} />
        <ellipse cx={60} cy={83} rx={12} ry={14} fill={furLight} {...thin} />
        <g fill="none" stroke={shade(furLight, 30)} strokeWidth={1.1} strokeLinecap="round">
          {[[56, 78], [64, 78], [60, 85], [55, 91], [65, 91]].map(([x, y], i) => <path key={i} d={`M ${x - 2.4} ${y} q 2.4 2.8 4.8 0`} />)}
        </g>
        {/* a small badge: a transmitter on the chest */}
        <circle cx={60} cy={73} r={2.2} fill={palette.accent} {...thin} />
        <g className="rpg-rf-bat-head">
          {/* the antenna, with signal arcs */}
          <g transform="translate(0 4)">
          <line x1={60} y1={30} x2={60} y2={14} stroke={INK} strokeWidth={3.2} strokeLinecap="round" />
          <line x1={60} y1={30} x2={60} y2={14} stroke={tint(palette.secondary, 25)} strokeWidth={1.4} strokeLinecap="round" />
          <circle cx={60} cy={12.5} r={3} fill={palette.accent} {...thin} />
          <g className="rpg-rf-bat-arcs" fill="none" stroke={palette.glow} strokeWidth={1.6} strokeLinecap="round">
            <path d="M 54 6 a 8 8 0 0 1 0 13" /><path d="M 66 6 a 8 8 0 0 0 0 13" />
            <path d="M 50 3 a 13 13 0 0 1 0 19" /><path d="M 70 3 a 13 13 0 0 0 0 19" />
          </g>
          </g>
          {/* ears, with an inner accent */}
          <path d="M 44 46 L 36 18 L 53 36 Z" fill={fur} {...line} />
          <path d="M 76 46 L 84 18 L 67 36 Z" fill={fur} {...line} />
          <path d="M 44 42 L 40 26 L 50 37 Z" fill={palette.accent} {...thin} />
          <path d="M 76 42 L 80 26 L 70 37 Z" fill={palette.accent} {...thin} />
          <ellipse cx={60} cy={50} rx={19} ry={17} fill={fur} {...line} />
          <ellipse cx={60} cy={56} rx={10} ry={7.5} fill={furLight} {...thin} />
          <circle cx={52} cy={47} r={5.3} fill={eye} {...thin} />
          <circle cx={68} cy={47} r={5.3} fill={eye} {...thin} />
          <circle cx={52.6} cy={47.6} r={2.6} fill={INK} />
          <circle cx={68.6} cy={47.6} r={2.6} fill={INK} />
          <circle cx={53.6} cy={46.2} r={0.9} fill={TOKENS.paper} />
          <circle cx={69.6} cy={46.2} r={0.9} fill={TOKENS.paper} />
          <path d="M 58 54 L 62 54 L 60 56.5 Z" fill={INK} />
          <path d="M 55 59 L 57 63 L 59 59 M 61 59 L 63 63 L 65 59" fill={TOKENS.paper} {...thin} />
        </g>
      </g>
    </g>
  )
}

// ---------------------------------------------------------------- items

/** דיאגרמת סמית' (left wall): a Smith chart poster with constant-R circles and constant-X arcs; a marker circles the |Γ| = 1/3 (VSWR 2) circle, clockwise (toward the generator). */
const SmithChart: FC<ArtProps> = ({ palette }) => {
  const id = useSvgId('smith')
  const paper = TOKENS.paper
  const cx = 38, cy = 53, R = 30
  const rs = [0.2, 0.5, 1, 2, 5]
  const xs = [0.2, 0.5, 1, 2, 5]
  const ink = shade(palette.primary, 20)
  const g = 1 / 3
  return (
    <g className="rpg-rf-smith">
      <rect x={6} y={10} width={108} height={86} rx={3} fill={palette.secondary} {...line} />
      <rect x={11} y={15} width={98} height={76} rx={1.5} fill={shade(paper, 4)} {...line} />
      <defs><clipPath id={id}><circle cx={cx} cy={cy} r={R} /></clipPath></defs>
      <circle cx={cx} cy={cy} r={R} fill={tint(paper, 40)} />
      <g clipPath={`url(#${id})`} fill="none" strokeWidth={0.8}>
        {rs.map(r => <circle key={r} cx={cx + (R * r) / (1 + r)} cy={cy} r={R / (1 + r)} stroke={ink} />)}
        {xs.flatMap(x => [1, -1].map(s => <circle key={`${x}${s}`} cx={cx + R} cy={cy - (s * R) / x} r={R / x} stroke={palette.accent} />))}
        <line x1={cx - R} y1={cy} x2={cx + R} y2={cy} stroke={ink} />
      </g>
      <circle cx={cx} cy={cy} r={R} fill="none" stroke={INK} strokeWidth={STROKE} />
      {/* the VSWR circle and the marker */}
      <circle cx={cx} cy={cy} r={R * g} fill="none" stroke={shade(palette.glow, 35)} strokeWidth={1.1} strokeDasharray="3 2" />
      <g className="rpg-rf-smith-orbit">
        <circle cx={cx} cy={cy} r={R * g + 2.6} fill="none" stroke="none" />
        <circle cx={cx + R * g} cy={cy} r={2.4} fill={palette.accent} {...thin} />
      </g>
      <circle cx={cx} cy={cy} r={1.2} fill={ink} />
      {/* labels */}
      <g fill={ink} fontSize={5.2} fontWeight={700}>
        <text x={cx + R - 7} y={cy + 8} fontSize={4.6}>∞</text>
      </g>
      <g fill={ink}>
        <text x={76} y={30} fontSize={9} fontWeight={700}>Γ</text>
        <text x={76} y={42} fontSize={5.4}>Z=R+jX</text>
        <text x={76} y={52} fontSize={5.4}>VSWR 2</text>
        <text x={76} y={62} fontSize={5}>Z₀=50Ω</text>
      </g>
      <path d="M 77 74 a 8 8 0 1 1 6 7" fill="none" stroke={palette.accent} strokeWidth={1.3} strokeLinecap="round" />
      <path d="M 83 81 l -3.6 -0.6 l 1.4 3.4 Z" fill={palette.accent} />
      <rect x={4} y={94} width={112} height={5} rx={1} fill={shade(palette.secondary, 25)} {...line} />
    </g>
  )
}

/** The spectrum analyzer's trace: a noise floor with a carrier, its AM sidebands, and a weaker second signal. Deterministic. */
function traceD(x0: number, x1: number, yBase: number, yTop: number): string {
  const n = 92
  const bump = (u: number, c: number, a: number, s: number) => a * Math.exp(-((u - c) * (u - c)) / (2 * s * s))
  let d = ''
  for (let i = 0; i <= n; i++) {
    const u = i / n
    const noise = 0.035 * Math.sin(i * 12.9898) * Math.cos(i * 4.1414) + 0.025 * Math.sin(i * 78.233)
    const v = Math.max(0, 0.06 + noise + bump(u, 0.36, 0.82, 0.011) + bump(u, 0.25, 0.28, 0.01) + bump(u, 0.47, 0.28, 0.01) + bump(u, 0.74, 0.34, 0.011) + bump(u, 0.36, 0.1, 0.06))
    const x = x0 + u * (x1 - x0), y = yBase - v * (yBase - yTop)
    d += `${i ? 'L' : 'M'} ${x.toFixed(1)} ${y.toFixed(1)} `
  }
  return d
}

/** מנתח ספקטרום (right wall): a bench analyzer whose trace is swept left to right, showing a carrier with sidebands, a weaker signal and the noise floor. */
const SpectrumAnalyzer: FC<ArtProps> = ({ palette }) => {
  const body = palette.secondary
  const sx = 14, sy = 22, sw = 70, sh = 52
  const d = traceD(sx + 1, sx + sw - 1, sy + sh - 3, sy + 5)
  const mk = sx + 1 + 0.36 * (sw - 2)
  return (
    <g className="rpg-rf-spectrum">
      <rect x={5} y={12} width={110} height={84} rx={4} fill={body} {...line} />
      <rect x={5} y={12} width={110} height={7} rx={3} fill={shade(body, 22)} {...thin} />
      <rect x={10} y={21} width={80} height={58} rx={2} fill={shade(body, 45)} {...line} />
      <rect x={sx} y={sy} width={sw} height={sh} fill={mix(TOKENS.night, palette.primary, 12)} {...thin} />
      {/* graticule: 10 divisions across, 8 down */}
      <g stroke={mix(palette.glow, 'transparent', 74)} strokeWidth={0.5}>
        {Array.from({ length: 9 }, (_, i) => <line key={`v${i}`} x1={sx + ((i + 1) * sw) / 10} y1={sy} x2={sx + ((i + 1) * sw) / 10} y2={sy + sh} />)}
        {Array.from({ length: 7 }, (_, i) => <line key={`h${i}`} x1={sx} y1={sy + ((i + 1) * sh) / 8} x2={sx + sw} y2={sy + ((i + 1) * sh) / 8} />)}
      </g>
      <path d={d} fill="none" stroke={mix(palette.glow, 'transparent', 62)} strokeWidth={1.2} strokeLinejoin="round" />
      <path className="rpg-rf-trace" d={d} fill="none" stroke={palette.glow} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" pathLength={100} />
      {/* the marker on the carrier and its readout */}
      <path d={`M ${mk - 2.6} ${sy + 8} L ${mk + 2.6} ${sy + 8} L ${mk} ${sy + 12.4} Z`} fill={palette.accent} {...thin} />
      <g fill={palette.glow} fontSize={4.6}>
        <text x={sx + 3} y={sy + 6.5}>REF −10 dBm</text>
      </g>
      <g fill={TOKENS.paper} fontSize={4.4} opacity={0.9}>
        <text x={sx + 41} y={sy + 6.5}>MKR 100 MHz</text>
      </g>
      {/* softkeys, a knob and a port */}
      {[0, 1, 2, 3, 4].map(i => <rect key={i} x={95} y={22 + i * 8.4} width={14} height={6} rx={1.2} fill={tint(body, 22)} {...thin} />)}
      <circle cx={100} cy={72} r={6.2} fill={shade(body, 30)} {...line} />
      <line x1={100} y1={72} x2={100} y2={67.4} {...thin} stroke={palette.accent} strokeWidth={1.4} />
      <circle cx={20} cy={88} r={3.4} fill={tint(palette.primary, 10)} {...line} />
      <circle cx={20} cy={88} r={1.2} fill={INK} />
      <g fill={TOKENS.paper} fontSize={5} opacity={0.85}><text x={30} y={90}>SPECTRUM ANALYZER</text></g>
      <path d="M 12 96 l -4 4 M 108 96 l 4 4" stroke={INK} strokeWidth={STROKE} strokeLinecap="round" />
    </g>
  )
}

/** צלחת לוויין (floor): a parabolic reflector on a pedestal with its feed horn held out on two struts; the dish tracks slowly across the sky. */
const Dish: FC<ArtProps> = ({ palette }) => {
  const metal = TOKENS.metal
  const c = { x: 58, y: 42 }
  const th = -38, a = (th * Math.PI) / 180
  const n = { x: Math.cos(a), y: Math.sin(a) }
  const u = { x: -n.y, y: n.x } // along the rim's long axis
  const A = 27, B = 9, depth = 10
  const at = (px: number, py: number, k: number, j: number) => ({ x: px + n.x * k + u.x * j, y: py + n.y * k + u.y * j })
  const back = { x: c.x - n.x * depth, y: c.y - n.y * depth }
  const focus = at(c.x, c.y, 26, 0)
  const rimL = at(c.x, c.y, 0, -A), rimR = at(c.x, c.y, 0, A)
  const bL = at(back.x, back.y, 0, -A * 0.86), bR = at(back.x, back.y, 0, A * 0.86)
  return (
    <g className="rpg-rf-dish">
      <FloorShadow r={1} />
      <IsoCylinder r={0.7} h={0.28} fill={palette.secondary} top={tint(palette.secondary, 12)} />
      <IsoCylinder r={0.2} z={0.28} h={1.05} fill={shade(metal, 6)} />
      <rect x={52} y={P(0, 0, 1.45).y - 2} width={16} height={8} rx={2} fill={palette.secondary} {...line} />
      <g className="rpg-rf-dish-aim">
        <circle cx={c.x} cy={c.y} r={40} fill="none" stroke="none" />
        {/* the back of the bowl and its mount */}
        <polygon points={pts(rimL, rimR, bR, bL)} fill={shade(metal, 30)} {...line} />
        <ellipse cx={back.x} cy={back.y} rx={B * 0.8} ry={A * 0.86} transform={`rotate(${th} ${back.x} ${back.y})`} fill={shade(metal, 36)} {...line} />
        <rect x={back.x - 4} y={back.y - 3} width={8} height={8} rx={1.5} fill={palette.secondary} {...line} />
        {/* the dish face: a rim, then the concave inside shaded darker toward the vertex */}
        <ellipse cx={c.x} cy={c.y} rx={B} ry={A} transform={`rotate(${th} ${c.x} ${c.y})`} fill={tint(metal, 18)} {...line} />
        <ellipse cx={c.x - n.x * 2.2} cy={c.y - n.y * 2.2} rx={B * 0.72} ry={A * 0.74} transform={`rotate(${th} ${c.x - n.x * 2.2} ${c.y - n.y * 2.2})`} fill={shade(metal, 12)} {...thin} />
        <ellipse cx={c.x - n.x * 4} cy={c.y - n.y * 4} rx={B * 0.34} ry={A * 0.36} transform={`rotate(${th} ${c.x - n.x * 4} ${c.y - n.y * 4})`} fill={shade(metal, 30)} {...thin} />
        {/* the feed: two struts to the horn at the focus */}
        {[rimL, rimR].map((r, i) => (
          <g key={i}>
            <line x1={r.x} y1={r.y} x2={focus.x} y2={focus.y} stroke={INK} strokeWidth={3} strokeLinecap="round" />
            <line x1={r.x} y1={r.y} x2={focus.x} y2={focus.y} stroke={metal} strokeWidth={1.2} strokeLinecap="round" />
          </g>
        ))}
        <g transform={`translate(${focus.x} ${focus.y}) rotate(${th})`}>
          <path d="M -3 -2.4 L 4 -4.6 L 4 4.6 L -3 2.4 Z" fill={palette.accent} {...line} />
          <rect x={-8} y={-1.8} width={5} height={3.6} fill={shade(palette.secondary, 10)} {...thin} />
        </g>
      </g>
    </g>
  )
}

/** אנטנת Yagi (floor): a reflector, a driven element and four shorter directors along a boom, on a mast; the translucent lobe in front is its radiation pattern, pulsing outward in the boom's direction. */
const Yagi: FC<ArtProps> = ({ palette }) => {
  const metal = TOKENS.metal
  const zb = 1.85
  // elements along gy, at positions along the boom: longest at the back (the reflector), shorter toward the front
  const els: [number, number][] = [[-1.0, 0.82], [-0.62, 0.72], [-0.2, 0.6], [0.24, 0.54], [0.66, 0.5], [1.06, 0.45]]
  const lobe = (() => {
    const o = { x: 0, y: 0 }
    const out: { x: number; y: number }[] = []
    for (let i = 0; i < 48; i++) {
      const f = (i / 48) * 2 * Math.PI
      const c = Math.cos(f)
      const r = 0.14 + (c > 0 ? 2.3 * Math.pow(c, 3) : 0.24 * Math.pow(-c, 2))
      out.push(project(r * Math.cos(f), r * Math.sin(f), 0, o))
    }
    return pts(...out)
  })()
  const o = P(-0.1, 0, zb)
  return (
    <g className="rpg-rf-yagi">
      <FloorShadow r={1.1} />
      {/* the radiation pattern in the plane of the elements' boom, drawn behind the antenna */}
      <g transform={`translate(${o.x} ${o.y})`}>
        <g className="rpg-rf-lobe">
          <polygon points={lobe} fill={mix(palette.glow, 'transparent', 74)} stroke={palette.glow} strokeWidth={1.1} strokeLinejoin="round" />
        </g>
      </g>
      <IsoBox x={-0.55} y={-0.55} w={1.1} d={1.1} h={0.22} fill={palette.secondary} />
      <IsoCylinder gx={0} gy={0} z={0.22} r={0.1} h={zb - 0.22 + 0.05} fill={shade(metal, 8)} />
      {/* the boom */}
      <g>
        {(() => {
          const a = P(-1.15, 0, zb), b = P(1.25, 0, zb)
          return (
            <>
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={INK} strokeWidth={5.4} strokeLinecap="round" />
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={tint(palette.secondary, 25)} strokeWidth={3} strokeLinecap="round" />
            </>
          )
        })()}
        {els.map(([gx, h], i) => {
          const a = P(gx, -h, zb), b = P(gx, h, zb)
          const driven = i === 1
          return (
            <g key={i}>
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={INK} strokeWidth={3.6} strokeLinecap="round" />
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={driven ? palette.accent : metal} strokeWidth={1.9} strokeLinecap="round" />
              {driven && <rect x={P(gx, 0, zb).x - 2.6} y={P(gx, 0, zb).y - 3} width={5.2} height={6} rx={1} fill={shade(palette.accent, 25)} {...thin} />}
            </g>
          )
        })}
        {/* the coax down from the driven element */}
        <path d={`M ${P(-0.62, 0, zb).x} ${P(-0.62, 0, zb).y + 3} q -4 10 -1 20`} fill="none" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
      </g>
    </g>
  )
}

/** The flat part of an IsoBox's left face (the face toward the viewer's left, spanning gx): a group in face pixels, u across and v down from its top-left corner. */
function LeftFace({ x, y, z, w, d, h, children }: { x: number; y: number; z: number; w: number; d: number; h: number; children: ReactNode }) {
  const o = P(x, y + d, z + h)
  return <g transform={`matrix(1 0.5 0 1 ${o.x} ${o.y})`} data-w={w * 16} data-h={h * 20}>{children}</g>
}

/** מקלט רדיו (floor): a tabletop radio with a speaker grille, a tuning dial whose needle sweeps across the band, two knobs and a telescopic antenna. */
const Radio: FC<ArtProps> = ({ palette }) => {
  const body = palette.secondary
  const gx = -1.25, gy = -0.5, w = 2.5, d = 1.0, h = 1.35
  const W = w * 16, H = h * 20
  const top = P(gx + w * 0.82, gy + 0.15, h)
  return (
    <g className="rpg-rf-radio">
      <FloorShadow r={1.3} />
      {/* the telescopic antenna, folded out from the back corner */}
      <g strokeLinecap="round" fill="none">
        {[[0, 3.4], [1, 2.4], [2, 1.6]].map(([i, sw]) => {
          const a = { x: top.x + i * 7.5, y: top.y - i * 14 }, b = { x: top.x + (i + 1) * 7.5, y: top.y - (i + 1) * 14 }
          return <g key={i}><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={INK} strokeWidth={sw + 1.4} /><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={TOKENS.metal} strokeWidth={sw * 0.6} /></g>
        })}
      </g>
      <circle cx={top.x + 22.5} cy={top.y - 42} r={1.8} fill={palette.accent} {...thin} />
      <IsoBox x={gx} y={gy} w={w} d={d} h={h} fill={body} top={tint(body, 10)} />
      <LeftFace x={gx} y={gy} z={0} w={w} d={d} h={h}>
        {/* the grille */}
        <rect x={3} y={4} width={W * 0.36} height={H - 8} rx={2} fill={shade(body, 45)} {...thin} />
        {Array.from({ length: 6 }, (_, i) => <line key={i} x1={5} y1={7 + i * 3.4} x2={W * 0.36 + 1} y2={7 + i * 3.4} stroke={tint(body, 20)} strokeWidth={1} strokeLinecap="round" />)}
        {/* the dial window, its scale and the needle */}
        <rect x={W * 0.44} y={4} width={W * 0.5} height={10} rx={1.5} fill={mix(TOKENS.paper, palette.accent, 12)} {...thin} />
        <g stroke={INK} strokeWidth={0.6}>
          {Array.from({ length: 11 }, (_, i) => <line key={i} x1={W * 0.46 + (i * W * 0.46) / 10} y1={11.4} x2={W * 0.46 + (i * W * 0.46) / 10} y2={i % 5 === 0 ? 8.2 : 9.6} />)}
        </g>
        <g className="rpg-rf-needle">
          <line x1={W * 0.68} y1={5} x2={W * 0.68} y2={13} stroke={palette.accent} strokeWidth={1.4} strokeLinecap="round" />
        </g>
        {/* knobs */}
        {[0.56, 0.8].map(k => (
          <g key={k}>
            <circle cx={W * k} cy={H - 7.2} r={3.8} fill={tint(body, 25)} {...thin} />
            <line x1={W * k} y1={H - 7.2} x2={W * k + 1.8} y2={H - 10} stroke={INK} strokeWidth={0.9} strokeLinecap="round" />
          </g>
        ))}
        <rect x={W * 0.9} y={H - 9.2} width={4} height={4} rx={0.8} fill={palette.glow} {...thin} />
      </LeftFace>
      {/* feet */}
      {[[gx + 0.15, gy + d - 0.15], [gx + w - 0.3, gy + d - 0.15]].map(([x, y], i) => <IsoBox key={i} x={x} y={y} z={-0.08} w={0.15} d={0.15} h={0.08} fill={shade(body, 40)} />)}
    </g>
  )
}

/** אנטנת צופר (floor): a pyramidal horn on a pedestal, fed by a waveguide with a flange; wavefronts leave the aperture and fade as they spread. */
const Horn: FC<ArtProps> = ({ palette }) => {
  const metal = TOKENS.metal
  const zc = 1.55
  const rect = (gx: number, hy: number, hz: number) => [P(gx, -hy, zc + hz), P(gx, hy, zc + hz), P(gx, hy, zc - hz), P(gx, -hy, zc - hz)]
  const back = rect(-1.05, 0.2, 0.15)
  const front = rect(0.75, 0.72, 0.52)
  const [bTL, bTR, bBR, bBL] = back, [fTL, fTR, fBR, fBL] = front
  const wave = (k: number) => {
    const out: { x: number; y: number }[] = []
    for (let i = 0; i < 28; i++) {
      const f = (i / 28) * 2 * Math.PI
      out.push(P(0.75, 0.72 * Math.cos(f) * (0.85 + k * 0.1), zc + 0.52 * Math.sin(f) * (0.85 + k * 0.1)))
    }
    return pts(...out)
  }
  return (
    <g className="rpg-rf-horn">
      <FloorShadow r={1.2} />
      <IsoBox x={-0.6} y={-0.6} w={1.2} d={1.2} h={0.2} fill={palette.secondary} />
      <IsoCylinder r={0.17} z={0.2} h={zc - 0.2 - 0.52} fill={shade(metal, 8)} />
      <IsoBox x={-0.32} y={-0.26} z={zc - 0.62} w={0.64} d={0.52} h={0.14} fill={palette.secondary} />
      {/* the waveguide, with its flange and a coax connector */}
      <polygon points={pts(P(-1.3, 0.2, zc + 0.15), P(-1.05, 0.2, zc + 0.15), P(-1.05, 0.2, zc - 0.15), P(-1.3, 0.2, zc - 0.15))} fill={shade(metal, 18)} {...line} />
      <polygon points={pts(P(-1.3, -0.2, zc + 0.15), P(-1.3, 0.2, zc + 0.15), P(-1.05, 0.2, zc + 0.15), P(-1.05, -0.2, zc + 0.15))} fill={metal} {...line} />
      <polygon points={pts(P(-1.3, -0.3, zc + 0.25), P(-1.3, 0.3, zc + 0.25), P(-1.3, 0.3, zc - 0.25), P(-1.3, -0.3, zc - 0.25))} fill={tint(metal, 10)} {...line} />
      <circle cx={P(-1.3, 0, zc).x} cy={P(-1.3, 0, zc).y} r={2.3} fill={palette.accent} {...thin} />
      {/* the flare: the left side, the top, then the aperture with its dark throat */}
      <polygon points={pts(bBL, bBR, fBR, fBL)} fill={shade(metal, 30)} {...line} />
      <polygon points={pts(bBL, fBL, fTL, bTL)} fill={shade(metal, 12)} {...line} />
      <polygon points={pts(bTL, bTR, fTR, fTL)} fill={tint(metal, 14)} {...line} />
      <polygon points={pts(...front)} fill={shade(metal, 36)} {...line} />
      <polygon points={pts(P(0.75, -0.6, zc + 0.42), P(0.75, 0.6, zc + 0.42), P(0.75, 0.6, zc - 0.42), P(0.75, -0.6, zc - 0.42))} fill={mix(TOKENS.night, palette.primary, 30)} {...thin} />
      {/* wavefronts, going out along +gx from the aperture */}
      {[0, 1, 2].map(k => (
        <g key={k} className="rpg-rf-wave" style={{ animationDelay: `${-k * 1.1}s`, transform: `translate(${k * 9}px, ${k * 4.5}px)`, opacity: 0.85 - k * 0.3 }}>
          <polygon points={wave(k)} fill="none" stroke={palette.glow} strokeWidth={1.5} strokeLinejoin="round" />
        </g>
      ))}
    </g>
  )
}

const art: ClassArt = {
  Background,
  Companion,
  items: {
    'rf.smith-chart': SmithChart,
    'rf.spectrum-analyzer': SpectrumAnalyzer,
    'rf.dish': Dish,
    'rf.yagi': Yagi,
    'rf.radio': Radio,
    'rf.horn': Horn,
  },
}
export default art
