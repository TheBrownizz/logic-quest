import type { FC } from 'react'
import { FloorShadow, IsoBox, IsoCylinder, IsoLyingCylinder, OnWall, line } from '../art/kit'
import { INK, ROOM_TILES, STROKE, TOKENS, WALL_H, WALL_W, isoEllipse, mix, project, pts, roomPt, shade, tint, useSvgId } from '../art/iso'
import type { ArtProps, ClassArt, CompanionProps } from '../types'
import './power.css'

/**
 * מהנדס מערכות הספק (Power Engineer): a power station hall. Corrugated steel walls under a girder, a window on a
 * cooling tower with its plume, another on a pylon and its line, a high-voltage sign, a steam valve with a gauge,
 * a diamond-plate floor with hazard stripes. The companion is a riveted metal golem with a lightning bolt on its chest.
 */

const P = (gx: number, gy: number, gz = 0) => project(gx, gy, gz)
const thin = { stroke: INK, strokeWidth: STROKE / 2, strokeLinejoin: 'round', strokeLinecap: 'round' } as const
const see = (c: string, pctClear: number) => mix(c, 'transparent', pctClear)
/** Outlines of shapes drawn in a plane group (scaled by a matrix): a constant width on screen. */
const plane = { stroke: INK, strokeWidth: STROKE / 2, vectorEffect: 'non-scaling-stroke', strokeLinejoin: 'round' } as const
const N = ROOM_TILES
const R = roomPt

/** The points of a jagged lightning path from (x0, y0) to (x1, y1), with a fixed pattern of kinks. */
const jag = (x0: number, y0: number, x1: number, y1: number, kinks: number[]) => {
  const n = kinks.length + 1
  const pt = [[x0, y0], ...kinks.map((k, i) => [x0 + ((x1 - x0) * (i + 1)) / n + k, y0 + ((y1 - y0) * (i + 1)) / n + (i % 2 ? -k / 2 : k / 2)]), [x1, y1]]
  return `M ${pt.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L ')}`
}

// ---------------------------------------------------------------- background

const Background: FC<ArtProps> = ({ palette }) => {
  const plate = useSvgId('power-plate'), win = useSvgId('power-win'), win2 = useSvgId('power-win2')
  const dusk = mix(TOKENS.night, palette.glow, 16)
  const ribs = (
    <g stroke={shade(palette.primary, 30)} strokeWidth={0.8} opacity={0.55}>
      {Array.from({ length: 31 }, (_, i) => <line key={i} x1={6 + i * 6} y1={30} x2={6 + i * 6} y2={WALL_H - 12} />)}
    </g>
  )
  const girder = (
    <g>
      <rect x={0} y={10} width={WALL_W} height={18} fill={shade(palette.primary, 36)} {...line} />
      <g {...thin} fill="none" stroke={tint(palette.primary, 6)}>
        {Array.from({ length: 16 }, (_, i) => <path key={i} d={`M ${i * 12} 28 L ${i * 12 + 6} 10 L ${i * 12 + 12} 28`} />)}
      </g>
      <rect x={0} y={WALL_H - 12} width={WALL_W} height={12} fill={shade(palette.primary, 30)} {...line} />
    </g>
  )
  const stripe = (base: 'x' | 'y', k: number) => {
    const a = k * 0.8, b = a + 0.4, s = 0.4
    const q = base === 'x' ? [R(a, 0), R(b, 0), R(b + s, 0.55), R(a + s, 0.55)] : [R(0, a), R(0, b), R(0.55, b + s), R(0.55, a + s)]
    return <polygon key={`${base}${k}`} points={pts(...q)} fill={palette.accent} stroke={INK} strokeWidth={STROKE / 2} strokeLinejoin="round" />
  }
  return (
    <g className="rpg-power-bg">
      <defs>
        <pattern id={plate} width={1} height={1} patternUnits="userSpaceOnUse" patternTransform="matrix(16 8 -16 8 208 184)">
          <rect width={1} height={1} fill={shade(palette.primary, 24)} />
          <path d="M 0.15 0.15 L 0.4 0.4 M 0.6 0.6 L 0.85 0.85" stroke={tint(palette.primary, 14)} strokeWidth={0.07} strokeLinecap="round" />
          <rect width={1} height={1} fill="none" stroke={shade(palette.primary, 44)} strokeWidth={0.04} />
        </pattern>
        <clipPath id={win}><rect x={14} y={42} width={50} height={86} /></clipPath>
        <clipPath id={win2}><rect x={152} y={44} width={34} height={72} /></clipPath>
      </defs>
      <polygon points={pts(R(0, 0), R(N, 0), R(N, N), R(0, N))} fill={`url(#${plate})`} {...line} />
      {Array.from({ length: 15 }, (_, k) => stripe('x', k))}
      {Array.from({ length: 15 }, (_, k) => stripe('y', k))}

      <OnWall side="left">
        {ribs}{girder}
        {/* a window on a cooling tower; its plume rises and is carried off */}
        <rect x={10} y={38} width={58} height={94} fill={shade(palette.primary, 34)} {...line} />
        <rect x={14} y={42} width={50} height={86} fill={dusk} />
        <g clipPath={`url(#${win})`}>
          <path d="M 20 128 Q 28 104 28 92 Q 28 82 25 74 L 53 74 Q 50 82 50 92 Q 50 104 58 128 Z" fill={tint(palette.primary, 30)} {...thin} />
          <g stroke={shade(palette.primary, 20)} strokeWidth={0.7}>{[82, 92, 102, 112, 122].map(y => <line key={y} x1={24} y1={y} x2={54} y2={y} />)}</g>
          <g className="rpg-power-plume" fill={TOKENS.paper} opacity={0.9}>
            {[0, 1, 2, 3].map(i => <circle key={i} cx={39 + (i % 2 ? 4 : -3)} cy={72} r={7 + (i % 3)} style={{ animationDelay: `${-i * 1.5}s` }} />)}
          </g>
        </g>
        <rect x={14} y={42} width={50} height={86} fill="none" {...line} />
        <line x1={39} y1={42} x2={39} y2={128} {...thin} />
        {/* a steam line with a hand wheel and a gauge */}
        <rect x={172} y={28} width={9} height={WALL_H - 40} fill={TOKENS.metal} {...line} />
        <circle cx={176.5} cy={62} r={8.5} fill={TOKENS.paper} {...line} />
        <path d="M 170.5 66 A 6.5 6.5 0 0 1 182.5 66" fill="none" stroke={shade(TOKENS.paper, 35)} strokeWidth={1.2} />
        <line x1={176.5} y1={62} x2={180} y2={57} stroke={palette.accent} strokeWidth={1.4} strokeLinecap="round" />
        <circle cx={176.5} cy={62} r={1.6} fill={INK} />
        <g transform="translate(176.5 108)">
          <circle r={9} fill="none" stroke={palette.accent} strokeWidth={2.6} /><circle r={9} fill="none" {...thin} />
          <path d="M -9 0 H 9 M 0 -9 V 9" stroke={palette.accent} strokeWidth={1.8} />
          <circle r={2.2} fill={palette.accent} {...thin} />
        </g>
      </OnWall>

      <OnWall side="right">
        {ribs}{girder}
        {/* a high-voltage warning sign */}
        <path d="M 28 30 L 44 58 L 12 58 Z" fill={palette.accent} stroke={INK} strokeWidth={STROKE} strokeLinejoin="round" />
        <path d="M 30 36 L 25 47 L 29 47 L 26.5 54 L 34 43 L 30 43 Z" fill={INK} />
        {/* a window on a pylon and its line */}
        <rect x={148} y={40} width={42} height={80} fill={shade(palette.primary, 34)} {...line} />
        <rect x={152} y={44} width={34} height={72} fill={dusk} />
        <g clipPath={`url(#${win2})`} fill="none" stroke={shade(palette.primary, 55)} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round">
          <path d="M 169 50 L 160 116 M 169 50 L 178 116 M 163 92 L 175 92 M 165 76 L 173 76 M 163 92 L 173 76 M 175 92 L 165 76 M 161 106 L 177 106 M 159 118 L 177 94" />
          <path d="M 158 60 H 180 M 162 70 H 176" strokeWidth={2} />
          <path d="M 152 62 Q 158 68 158 60 M 180 60 Q 183 70 186 66 M 152 74 Q 160 82 162 70 M 176 70 Q 181 82 186 78" stroke={shade(palette.primary, 40)} strokeWidth={0.9} />
        </g>
        <rect x={152} y={44} width={34} height={72} fill="none" {...line} />
        <g fill={TOKENS.paper} {...thin}>{[158, 180, 162, 176].map((x, i) => <rect key={i} x={x - 1} y={i < 2 ? 61 : 71} width={2} height={4} />)}</g>
      </OnWall>
    </g>
  )
}

// ---------------------------------------------------------------- companion

/** גולם מתכת: a golem of riveted steel plates with glowing eyes and a lightning bolt on the chest; its eyes breathe, its fists swing. */
const Companion: FC<CompanionProps> = ({ palette, mood }) => {
  const steel = palette.primary
  const trim = palette.secondary
  return (
    <g className={`rpg-power-golem is-${mood}`}>
      <FloorShadow r={0.85} />
      <g className="rpg-power-golem-hop">
        <g className="rpg-power-golem-sparks" fill="none" stroke={palette.glow} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <path d="M 14 36 l 5 -5 l -2 7 l 6 -4" /><path d="M 106 32 l -5 -5 l 2 7 l -6 -4" /><path d="M 12 72 l 6 -3 l -3 6 l 5 -1" /><path d="M 108 66 l -6 -3 l 3 6 l -5 -1" />
        </g>
        {/* legs */}
        {[48, 72].map(x => (
          <g key={x}>
            <rect x={x - 8} y={86} width={16} height={11} fill={shade(steel, 22)} {...line} />
            <rect x={x - 10} y={95} width={20} height={6} rx={1.5} fill={trim} {...line} />
          </g>
        ))}
        {/* arms: pauldron, forearm, a square fist */}
        <g className="rpg-power-golem-arm-l">
          <rect x={20} y={56} width={14} height={28} rx={3} fill={shade(steel, 14)} {...line} />
          <rect x={17} y={80} width={20} height={14} rx={3} fill={trim} {...line} />
          <circle cx={24} cy={87} r={1.3} fill={palette.accent} /><circle cx={30} cy={87} r={1.3} fill={palette.accent} />
        </g>
        <g className="rpg-power-golem-arm-r">
          <rect x={86} y={56} width={14} height={28} rx={3} fill={shade(steel, 14)} {...line} />
          <rect x={83} y={80} width={20} height={14} rx={3} fill={trim} {...line} />
          <circle cx={90} cy={87} r={1.3} fill={palette.accent} /><circle cx={96} cy={87} r={1.3} fill={palette.accent} />
        </g>
        {/* the torso: a block with a chest hatch */}
        <path d="M 32 54 L 88 54 L 84 90 L 36 90 Z" fill={steel} {...line} />
        <path d="M 35 57 H 85" stroke={tint(steel, 30)} strokeWidth={1.6} strokeLinecap="round" />
        <rect x={34} y={52} width={52} height={7} rx={2} fill={trim} {...line} />
        <circle cx={60} cy={73} r={11.5} fill={TOKENS.night} {...line} />
        <g className="rpg-power-golem-chest">
          <circle cx={60} cy={73} r={9} fill={see(palette.glow, 55)} />
          <path d="M 62 64 L 54 75 L 59 75 L 57 83 L 66 71 L 61 71 Z" fill={palette.accent} stroke={INK} strokeWidth={0.8} strokeLinejoin="round" />
        </g>
        {[[40, 63], [80, 63], [40, 83], [80, 83]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={1.6} fill={palette.accent} {...thin} />)}
        {/* the head: a heavy brow, a visor, glowing eyes; a lightning rod */}
        <g className="rpg-power-golem-head">
          <line x1={60} y1={30} x2={60} y2={20} stroke={INK} strokeWidth={STROKE} strokeLinecap="round" />
          <circle className="rpg-power-golem-tip" cx={60} cy={18} r={3} fill={palette.glow} {...line} />
          <rect x={53} y={48} width={14} height={8} fill={shade(steel, 28)} {...line} />
          <rect x={44} y={28} width={32} height={25} rx={3.5} fill={steel} {...line} />
          <rect x={42} y={28} width={36} height={7} rx={2.5} fill={trim} {...line} />
          <rect x={48} y={38} width={24} height={9} rx={2} fill={TOKENS.night} {...line} />
          <g className="rpg-power-golem-eyes" fill={palette.glow}>
            <rect x={51} y={40.5} width={7.4} height={4.2} rx={1.4} /><rect x={61.6} y={40.5} width={7.4} height={4.2} rx={1.4} />
          </g>
          <g className="rpg-power-golem-lids" fill={TOKENS.night}>
            <rect x={50.6} y={40} width={8.2} height={5.2} /><rect x={61.2} y={40} width={8.2} height={5.2} />
          </g>
          <circle cx={46.5} cy={50} r={1.4} fill={palette.accent} {...thin} /><circle cx={73.5} cy={50} r={1.4} fill={palette.accent} {...thin} />
        </g>
      </g>
    </g>
  )
}

// ---------------------------------------------------------------- items

/** לוח בקרת רשת (left wall): a mimic panel of the grid: generator, step-up transformer, breaker, a long transmission line to a bus with three feeders; power flows along the line. */
const GridPanel: FC<ArtProps> = ({ palette }) => {
  const wire = tint(TOKENS.night, 55)
  const main = 'M 28 30 H 33 M 50 30 H 57 M 63 30 H 90 M 90 34 H 99 M 90 50 H 99 M 90 66 H 99'
  return (
    <g className="rpg-power-grid">
      <rect x={4} y={6} width={112} height={90} rx={4} fill={palette.secondary} {...line} />
      <rect x={10} y={12} width={100} height={78} rx={2} fill={TOKENS.night} {...line} />
      <g stroke={tint(TOKENS.night, 10)} strokeWidth={0.5}>
        {Array.from({ length: 8 }, (_, i) => <line key={i} x1={14 + i * 12.5} y1={14} x2={14 + i * 12.5} y2={88} />)}
        {Array.from({ length: 6 }, (_, i) => <line key={i} x1={12} y1={20 + i * 12.5} x2={108} y2={20 + i * 12.5} />)}
      </g>
      {/* the single-line diagram */}
      <path d={main} fill="none" stroke={wire} strokeWidth={1.6} strokeLinecap="round" />
      <path d="M 90 22 V 78" stroke={palette.accent} strokeWidth={4.4} strokeLinecap="round" />
      <path className="rpg-power-flow" d={main} fill="none" stroke={palette.glow} strokeWidth={1.6} strokeLinecap="round" strokeDasharray="3 5" />
      <circle cx={20} cy={30} r={8.4} fill={TOKENS.night} stroke={palette.glow} strokeWidth={1.4} />
      <text x={20} y={33.4} textAnchor="middle" fontSize={9} fontWeight={700} fill={palette.glow}>G</text>
      <circle cx={38.5} cy={30} r={5.6} fill={TOKENS.night} stroke={palette.glow} strokeWidth={1.4} />
      <circle cx={44.5} cy={30} r={5.6} fill="none" stroke={palette.glow} strokeWidth={1.4} />
      <rect x={57} y={27} width={6} height={6} fill={palette.accent} {...thin} />
      {[71, 81].map(x => <path key={x} d={`M ${x - 4} 30 L ${x} 21 L ${x + 4} 30`} fill="none" stroke={wire} strokeWidth={1.2} strokeLinejoin="round" />)}
      {[34, 50, 66].map((y, i) => (
        <g key={y}>
          <rect x={92.5} y={y - 2.5} width={5} height={5} fill={TOKENS.night} stroke={palette.accent} strokeWidth={1} />
          <circle cx={103} cy={y} r={3.4} fill={i === 2 ? tint(TOKENS.night, 18) : i === 1 ? palette.glow : palette.accent} {...thin} />
        </g>
      ))}
      <g fill={palette.glow} fontSize={7.4} fontWeight={700}>
        <text x={14} y={58}>50.0 Hz</text><text x={14} y={69} fill={palette.accent}>400 kV</text>
      </g>
      <path d="M 14 79 q 3 -8 6 0 t 6 0 t 6 0 t 6 0 t 6 0" fill="none" stroke={palette.accent} strokeWidth={1.2} strokeLinejoin="round" />
    </g>
  )
}

/** לוח מפסקים (right wall): a distribution cabinet: two ammeters whose needles follow the load, and a row of breakers, most ON (handle up). */
const BreakerPanel: FC<ArtProps> = ({ palette }) => {
  const body = palette.primary
  const dial = (cx: number, delay: number) => {
    const cy = 36, r = 14
    return (
      <g key={cx}>
        <circle cx={cx} cy={cy} r={r + 2.5} fill={shade(body, 30)} {...line} />
        <circle cx={cx} cy={cy} r={r} fill={TOKENS.paper} {...thin} />
        <path d={`M ${cx - r + 3} ${cy + 3} A ${r - 3} ${r - 3} 0 0 1 ${cx + r - 3} ${cy + 3}`} fill="none" stroke={shade(TOKENS.paper, 35)} strokeWidth={1} />
        {[-60, -30, 0, 30, 60].map(a => <line key={a} x1={cx} y1={cy - r + 2} x2={cx} y2={cy - r + 5} stroke={INK} strokeWidth={0.9} transform={`rotate(${a} ${cx} ${cy})`} />)}
        <path d={`M ${cx + 4} ${cy - 9} A 11 11 0 0 1 ${cx + 9.6} ${cy - 4}`} fill="none" stroke={palette.accent} strokeWidth={2} />
        <g className="rpg-power-needle" style={{ animationDelay: `${delay}s` }}>
          <rect x={cx - 11} y={cy - 11} width={22} height={22} fill="none" />
          <line x1={cx} y1={cy} x2={cx} y2={cy - 10.5} stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
        </g>
        <circle cx={cx} cy={cy} r={2} fill={INK} />
        <text x={cx} y={cy + 9.5} textAnchor="middle" fontSize={5.2} fill={INK}>A</text>
      </g>
    )
  }
  const on = [1, 1, 0, 1, 1, 1, 0, 1]
  return (
    <g className="rpg-power-breakers">
      <rect x={12} y={4} width={96} height={94} rx={3} fill={body} {...line} />
      <rect x={17} y={9} width={86} height={84} rx={1.5} fill={shade(body, 12)} {...thin} />
      {dial(40, 0)}{dial(80, -1.7)}
      <rect x={24} y={56} width={72} height={30} rx={1.5} fill={TOKENS.night} {...thin} />
      {on.map((s, i) => {
        const x = 27 + i * 8.6
        return (
          <g key={i}>
            <rect x={x} y={59} width={7} height={24} rx={1} fill={TOKENS.paper} {...thin} />
            <rect x={x + 1.2} y={s ? 61 : 71} width={4.6} height={10} rx={0.8} fill={s ? palette.accent : shade(body, 40)} {...thin} />
            <line x1={x + 1} y1={s ? 74 : 62} x2={x + 6} y2={s ? 74 : 62} stroke={INK} strokeWidth={0.6} />
            <circle cx={x + 3.5} cy={80} r={0.9} fill={s ? palette.glow : shade(TOKENS.paper, 35)} />
          </g>
        )
      })}
      <circle cx={21} cy={13} r={1.4} fill={TOKENS.metal} {...thin} /><circle cx={99} cy={13} r={1.4} fill={TOKENS.metal} {...thin} />
      <circle cx={21} cy={89} r={1.4} fill={TOKENS.metal} {...thin} /><circle cx={99} cy={89} r={1.4} fill={TOKENS.metal} {...thin} />
    </g>
  )
}

/** שנאי (floor): a core-type transformer: a laminated iron core with a primary and a secondary coil on its legs; the magnetic flux circulates round the core. */
const Transformer: FC<ArtProps> = ({ palette }) => {
  const iron = mix(palette.primary, TOKENS.night, 12)
  const copper = [palette.accent, shade(palette.secondary, 5)]
  const gx = [-0.75, 0.75]
  const fy = 0.5
  const flux = [P(-0.75, fy + 0.01, 0.35), P(0.75, fy + 0.01, 0.35), P(0.75, fy + 0.01, 2.65), P(-0.75, fy + 0.01, 2.65)]
  const coil = (x: number, k: number) => {
    const rings = Array.from({ length: 7 }, (_, i) => 0.95 + i * 0.18)
    return (
      <g key={x}>
        <IsoCylinder gx={x} gy={0.25} z={0.85} r={0.44} h={1.35} fill={copper[k]} top={tint(copper[k], 10)} />
        {rings.map(z => { const e = isoEllipse(x, 0.25, z, 0.44); return <path key={z} d={`M ${e.cx - e.rx} ${e.cy} A ${e.rx} ${e.ry} 0 0 0 ${e.cx + e.rx} ${e.cy}`} fill="none" stroke={shade(copper[k], 40)} strokeWidth={0.8} /> })}
        <ellipse {...isoEllipse(x, 0.25, 2.2, 0.44)} fill="none" {...thin} />
      </g>
    )
  }
  const bushing = (x: number, k: number) => (
    <g key={x}>
      <IsoCylinder gx={x} gy={0.25} z={2.2} r={0.1} h={1.2} fill={TOKENS.paper} />
      {[0.75, 0.95, 1.15].map(h => <IsoCylinder key={h} gx={x} gy={0.25} z={2.2 + h - 0.5} r={0.2} h={0.07} fill={shade(TOKENS.paper, 8)} />)}
      <IsoCylinder gx={x} gy={0.25} z={3.4} r={0.11} h={0.12} fill={copper[k]} />
    </g>
  )
  return (
    <g className="rpg-power-trafo">
      <FloorShadow r={1.55} />
      <IsoBox x={-1.15} y={-0.5} w={2.3} d={1.5} h={0.2} fill={palette.secondary} />
      {/* the core: two legs and two yokes of laminated steel */}
      <IsoBox x={-1.05} y={0} z={0.2} w={2.1} d={0.5} h={0.3} fill={iron} />
      {gx.map(x => <IsoBox key={x} x={x - 0.2} y={0} z={0.5} w={0.4} d={0.5} h={2.0} fill={iron} />)}
      <IsoBox x={-1.05} y={0} z={2.5} w={2.1} d={0.5} h={0.3} fill={iron} />
      {[0.2, 2.5].map(z => [0.1, 0.2].map(dz => <line key={`${z}${dz}`} x1={P(-1.0, 0.5, z + dz).x} y1={P(-1.0, 0.5, z + dz).y} x2={P(1.0, 0.5, z + dz).x} y2={P(1.0, 0.5, z + dz).y} stroke={shade(iron, 35)} strokeWidth={0.6} />))}
      <path className="rpg-power-flux" d={`M ${pts(...flux).replace(/ /g, ' L ')} Z`} fill="none" stroke={palette.glow} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="0.1 9" />
      {coil(gx[0], 0)}{coil(gx[1], 1)}
      {bushing(gx[0], 0)}{bushing(gx[1], 1)}
    </g>
  )
}

/** סליל טסלה (floor): a Tesla coil: a flat primary spiral, the tall secondary wound with fine wire, a toroid on top; streamers flicker out of the toroid. */
const TeslaCoil: FC<ArtProps> = ({ palette }) => {
  const winding = Array.from({ length: 30 }, (_, i) => 0.55 + i * 0.085)
  const top = P(0, 0, 3.55)
  const tor = isoEllipse(0, 0, 3.55, 0.68)
  return (
    <g className="rpg-power-tesla">
      <FloorShadow r={1.4} />
      <IsoBox x={-1.1} y={-1.1} w={2.2} d={2.2} h={0.35} fill={palette.primary} top={palette.secondary} />
      {/* the primary: a flat spiral of heavy wire */}
      {[0.95, 0.78, 0.62, 0.46].map((r, i) => <ellipse key={r} {...isoEllipse(0, 0, 0.4, r)} fill="none" stroke={INK} strokeWidth={4.2 - i * 0.2} />)}
      {[0.95, 0.78, 0.62, 0.46].map(r => <ellipse key={r} {...isoEllipse(0, 0, 0.4, r)} fill="none" stroke={palette.accent} strokeWidth={2} />)}
      {/* the secondary: a tall coil wound in fine copper */}
      <IsoCylinder r={0.28} z={0.35} h={2.7} fill={palette.secondary} top={tint(palette.secondary, 10)} />
      {winding.map(z => { const e = isoEllipse(0, 0, z, 0.28); return <path key={z} d={`M ${e.cx - e.rx} ${e.cy} A ${e.rx} ${e.ry} 0 0 0 ${e.cx + e.rx} ${e.cy}`} fill="none" stroke={shade(palette.secondary, 38)} strokeWidth={0.7} /> })}
      <IsoCylinder r={0.4} z={3.05} h={0.1} fill={TOKENS.metal} />
      <IsoCylinder r={0.12} z={3.15} h={0.3} fill={TOKENS.metal} />
      {/* the toroid: a ring of tube, drawn as a thick stroked ellipse */}
      <ellipse {...tor} fill="none" stroke={INK} strokeWidth={10.6} />
      <ellipse {...tor} fill="none" stroke={TOKENS.metal} strokeWidth={8} />
      <ellipse {...tor} fill="none" stroke={tint(TOKENS.metal, 40)} strokeWidth={2} transform="translate(-1 -2)" />
      <g className="rpg-power-arcs" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {[
          jag(top.x + 8, top.y - 6, top.x + 34, top.y - 26, [5, -6, 5]),
          jag(top.x - 8, top.y - 6, top.x - 36, top.y - 18, [-5, 6, -4]),
          jag(top.x + 2, top.y - 8, top.x - 6, top.y - 38, [6, -6, 5, -4]),
          jag(top.x + 12, top.y + 2, top.x + 40, top.y + 10, [4, -5, 4]),
        ].map((d, i) => (
          <g key={i} className={`rpg-power-arc rpg-power-arc-${i}`}>
            <path d={d} stroke={palette.glow} strokeWidth={2.4} opacity={0.5} />
            <path d={d} stroke={TOKENS.paper} strokeWidth={0.9} />
          </g>
        ))}
      </g>
    </g>
  )
}

/** גנרטור (floor): a synchronous generator: a ribbed stator housing with a terminal box; the end is cut away to show a four-pole rotor turning inside the slotted stator. */
const Generator: FC<ArtProps> = ({ palette }) => {
  const z0 = 1.12
  const o = P(0.6, 0, z0)
  const housing = shade(palette.primary, 4)
  const slots = Array.from({ length: 16 }, (_, i) => i * 22.5)
  const segs: [number, number, number][] = [[-0.5, 0.35, 0.82], [-0.15, 0.1, 0.9], [-0.05, 0.3, 0.82], [0.25, 0.1, 0.9], [0.35, 0.25, 0.82]]
  return (
    <g className="rpg-power-gen">
      <FloorShadow r={1.5} />
      <IsoBox x={-1.1} y={-0.9} w={2.2} d={1.8} h={0.3} fill={palette.secondary} />
      <IsoLyingCylinder axis="gx" gx={-0.5} gy={0} z={z0} r={0.4} len={0.5} fill={TOKENS.metal} />
      {segs.map(([g, len, r], i) => <IsoLyingCylinder key={i} axis="gx" gx={g + len} gy={0} z={z0} r={r} len={len} fill={i % 2 ? shade(housing, 18) : housing} cap={i % 2 ? shade(housing, 8) : tint(housing, 10)} />)}
      <IsoBox x={-0.35} y={-0.3} z={1.92} w={0.6} d={0.6} h={0.34} fill={palette.secondary} top={tint(palette.secondary, 10)} />
      {[-0.15, 0.05].map(x => <IsoCylinder key={x} gx={x} gy={0} z={2.26} r={0.07} h={0.2} fill={palette.accent} />)}
      <IsoBox x={0.3} y={-0.72} z={0.3} w={0.14} d={1.44} h={0.1} fill={shade(palette.secondary, 20)} />
      {/* the cut-away end: a slotted stator and a rotor whose poles are alternately N and S; the rotor turns in the plane of the end face */}
      <g transform={`matrix(-16 8 0 -20 ${o.x} ${o.y}) scale(1.22)`}>
        <circle r={0.64} fill={TOKENS.night} {...plane} />
        <g stroke={tint(palette.primary, 30)} strokeWidth={1.1} vectorEffect="non-scaling-stroke" fill="none">
          {slots.map(a => <line key={a} x1={0.5} y1={0} x2={0.6} y2={0} transform={`rotate(${a})`} vectorEffect="non-scaling-stroke" />)}
        </g>
        <circle r={0.5} fill={shade(palette.primary, 30)} {...plane} />
        <g className="rpg-power-rotor">
          {[0, 90, 180, 270].map((a, i) => (
            <g key={a} transform={`rotate(${a})`}>
              <rect x={0.1} y={-0.14} width={0.34} height={0.28} rx={0.04} fill={i % 2 ? palette.glow : palette.accent} {...plane} />
              <path d="M 0.16 -0.1 V 0.1 M 0.24 -0.1 V 0.1 M 0.32 -0.1 V 0.1" stroke={INK} strokeWidth={0.8} vectorEffect="non-scaling-stroke" opacity={0.5} />
            </g>
          ))}
          <circle r={0.14} fill={TOKENS.metal} {...plane} />
          <rect x={-0.03} y={-0.1} width={0.14} height={0.06} fill={INK} />
        </g>
      </g>
    </g>
  )
}

/** דגם טורבינת רוח (floor): a model wind turbine on its tower, three tapered blades on a hub; the rotor turns steadily. */
const WindTurbine: FC<ArtProps> = ({ palette }) => {
  const hub = P(0.5, 0, 2.62)
  return (
    <g className="rpg-power-wind">
      <FloorShadow r={1.1} />
      <IsoCylinder r={0.6} h={0.14} fill={palette.secondary} top={tint(palette.secondary, 10)} />
      <IsoCylinder r={0.17} z={0.14} h={2.35} fill={TOKENS.paper} />
      <IsoBox x={-0.42} y={-0.2} z={2.45} w={0.85} d={0.4} h={0.34} fill={TOKENS.paper} top={tint(TOKENS.paper, 8)} />
      <IsoBox x={0.2} y={-0.1} z={2.78} w={0.2} d={0.2} h={0.04} fill={palette.accent} />
      <g transform={`matrix(-16 8 0 -20 ${hub.x} ${hub.y})`}>
        <g className="rpg-power-rotor-w">
          {[0, 120, 240].map(a => (
            <path key={a} transform={`rotate(${a})`} d="M 0.13 0.06 C 0.17 0.5 0.1 0.95 0.03 1.3 C -0.04 1.3 -0.1 0.6 -0.14 0.06 Z" fill={TOKENS.paper} {...plane} />
          ))}
          <circle r={0.16} fill={palette.accent} {...plane} />
        </g>
      </g>
    </g>
  )
}

const art: ClassArt = {
  Background,
  Companion,
  items: {
    'power.grid-panel': GridPanel,
    'power.breaker-panel': BreakerPanel,
    'power.transformer': Transformer,
    'power.tesla-coil': TeslaCoil,
    'power.generator': Generator,
    'power.wind-turbine': WindTurbine,
  },
}
export default art
