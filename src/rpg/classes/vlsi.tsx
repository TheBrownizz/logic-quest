import type { FC } from 'react'
import { FloorShadow, IsoBox, IsoCylinder, IsoLyingCylinder, OnWall, line } from '../art/kit'
import { INK, ROOM_TILES, STROKE, TOKENS, WALL_H, WALL_W, isoEllipse, mix, project, pts, roomPt, shade, tint, useSvgId } from '../art/iso'
import type { ArtProps, ClassArt, CompanionProps } from '../types'
import './vlsi.css'

/**
 * מתכנן שבבים (VLSI Architect): a clean room. White modular wall panels under a ceiling of filter-fan units whose
 * laminar air streams down, a perforated raised floor, an air-lock door to the yellow-lit lithography bay. The
 * companion is a robot built like an IC (a chip body with pins) with a MOSFET on its chest.
 */

const P = (gx: number, gy: number, gz = 0) => project(gx, gy, gz)
const thin = { stroke: INK, strokeWidth: STROKE / 2, strokeLinejoin: 'round', strokeLinecap: 'round' } as const
const see = (c: string, pctClear: number) => mix(c, 'transparent', pctClear)
/** A quad on the plane gy = y (a left-facing face), from gx x0..x1 and gz z0..z1. */
const faceL = (y: number, x0: number, x1: number, z0: number, z1: number) => pts(P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1))
/** A quad on the plane gx = x (a right-facing face). */
const faceR = (x: number, y0: number, y1: number, z0: number, z1: number) => pts(P(x, y0, z0), P(x, y1, z0), P(x, y1, z1), P(x, y0, z1))
const N = ROOM_TILES

// ---------------------------------------------------------------- background

/** The clean room: wall panels, ceiling filter units with laminar air, an air-lock door, a gauge, a floor of perforated tiles. */
const Background: FC<ArtProps> = ({ palette }) => {
  const grate = useSvgId('vlsi-grate')
  const seam = shade(palette.primary, 30)
  const panelsFor = (side: 'left' | 'right') => (
    <g fill="none" stroke={seam} strokeWidth={STROKE / 2} strokeLinecap="round">
      {Array.from({ length: 8 }, (_, k) => <rect key={k} x={k * 24 + 1.5} y={17.5} width={21} height={WALL_H - 17.5 - 12} rx={1} opacity={side === 'left' ? 0.8 : 0.7} />)}
    </g>
  )
  const units = (
    <g>
      <rect x={0} y={0} width={WALL_W} height={16} fill={shade(palette.primary, 38)} {...line} />
      {Array.from({ length: 4 }, (_, k) => (
        <g key={k}>
          <rect x={6 + k * 46} y={3} width={38} height={10} rx={1.5} fill={tint(palette.glow, 55)} {...thin} />
          {[0, 1, 2].map(i => <line key={i} x1={6 + k * 46 + 9.5 * (i + 1)} y1={3} x2={6 + k * 46 + 9.5 * (i + 1)} y2={13} {...thin} stroke={shade(palette.glow, 35)} />)}
        </g>
      ))}
    </g>
  )
  const streaks = (xs: number[]) => (
    <g className="rpg-vlsi-flow" stroke={palette.glow} strokeWidth={1.1} strokeLinecap="round" opacity={0.35}>
      {xs.map((x, i) => <line key={x} x1={x} y1={20} x2={x} y2={30 + (i % 3) * 6} style={{ animationDelay: `${-i * 0.9}s` }} />)}
    </g>
  )
  const night = TOKENS.night
  const bay = mix(TOKENS.paper, night, 38)
  const floorEdge = [roomPt(0.5, N - 0.4), roomPt(0.5, 0.5), roomPt(N - 0.4, 0.5)]
  return (
    <g className="rpg-vlsi-bg">
      <defs>
        <pattern id={grate} width={1} height={1} patternUnits="userSpaceOnUse" patternTransform="matrix(16 8 -16 8 208 184)">
          <rect width={1} height={1} fill={shade(palette.secondary, 10)} />
          <rect width={1} height={1} fill="none" stroke={shade(palette.secondary, 38)} strokeWidth={0.05} />
          <circle cx={0.5} cy={0.5} r={0.17} fill={shade(palette.secondary, 52)} />
          <circle cx={0.5} cy={0.5} r={0.17} fill="none" stroke={tint(palette.secondary, 22)} strokeWidth={0.03} />
        </pattern>
      </defs>
      {/* the perforated raised floor, with a safety line along the two walls */}
      <polygon points={pts(roomPt(0, 0), roomPt(N, 0), roomPt(N, N), roomPt(0, N))} fill={`url(#${grate})`} {...line} />
      <polyline points={pts(...floorEdge)} fill="none" stroke={palette.accent} strokeWidth={STROKE} strokeDasharray="7 4" strokeLinecap="round" />

      <OnWall side="left">
        {panelsFor('left')}
        {units}
        {streaks([76, 98, 120, 142, 160, 112])}
        {/* the air-lock door to the yellow-lit bay: a window, a push bar and a sign */}
        <rect x={12} y={50} width={52} height={WALL_H - 50 - 10} fill={shade(palette.primary, 34)} {...line} />
        <rect x={16} y={54} width={44} height={WALL_H - 54 - 10} fill={tint(palette.primary, 10)} {...thin} />
        <rect x={22} y={62} width={32} height={44} rx={2} fill={bay} {...line} />
        <g fill={night} opacity={0.75}>
          <rect x={25} y={92} width={11} height={14} /><rect x={39} y={84} width={13} height={22} />
          <circle cx={31} cy={84} r={4} />
        </g>
        <line x1={24} y1={66} x2={30} y2={61} stroke={TOKENS.paper} strokeWidth={1.2} strokeLinecap="round" opacity={0.7} />
        <rect x={26} y={118} width={24} height={4} rx={2} fill={TOKENS.metal} {...thin} />
        <rect x={14} y={30} width={48} height={15} rx={2} fill={palette.secondary} {...line} />
        <text x={38} y={41} textAnchor="middle" fontSize={9} fontWeight={700} fill={palette.glow}>ISO 5</text>
        {/* a conduit with a differential-pressure gauge (the room is kept at positive pressure) */}
        <rect x={174} y={16} width={6} height={WALL_H - 16 - 8} fill={TOKENS.metal} {...thin} />
        <circle cx={177} cy={86} r={9} fill={TOKENS.paper} {...line} />
        <path d="M 170 90 A 8 8 0 0 1 184 90" fill="none" stroke={shade(TOKENS.paper, 35)} strokeWidth={1.2} />
        <line className="rpg-vlsi-needle" x1={177} y1={86} x2={181} y2={80} stroke={palette.accent} strokeWidth={1.4} strokeLinecap="round" />
        <circle cx={177} cy={86} r={1.6} fill={INK} />
      </OnWall>

      <OnWall side="right">
        {panelsFor('right')}
        {units}
        {streaks([18, 40, 72, 100, 128, 152])}
        {/* the gowning sign: a person in a bunny suit */}
        <rect x={12} y={28} width={34} height={36} rx={3} fill={palette.secondary} {...line} />
        <circle cx={29} cy={39} r={5.5} fill={TOKENS.paper} {...thin} />
        <path d="M 29 45 C 21 46 20 54 20 60 L 38 60 C 38 54 37 46 29 45 Z" fill={TOKENS.paper} {...thin} />
        <rect x={24} y={37} width={10} height={3.6} rx={1.8} fill={palette.glow} />
        {/* the pass-through hatch: a glass door and two interlock lights */}
        <rect x={152} y={58} width={34} height={56} fill={shade(palette.primary, 34)} {...line} />
        <rect x={156} y={64} width={26} height={30} rx={1.5} fill={bay} {...line} />
        <line x1={158} y1={68} x2={164} y2={64} stroke={TOKENS.paper} strokeWidth={1.2} opacity={0.7} strokeLinecap="round" />
        <circle cx={163} cy={104} r={2.6} fill={palette.accent} {...thin} />
        <circle cx={175} cy={104} r={2.6} fill={palette.glow} {...thin} />
      </OnWall>
    </g>
  )
}

// ---------------------------------------------------------------- companion

/** רובוט־טרנזיסטור: a robot whose body is an IC package (pins on both sides) with an n-MOSFET on its chest. */
const Companion: FC<CompanionProps> = ({ palette, mood }) => {
  const shell = palette.primary
  const chip = shade(palette.secondary, 25)
  return (
    <g className={`rpg-vlsi-bot is-${mood}`}>
      <FloorShadow r={0.75} />
      <g className="rpg-vlsi-bot-hop">
        <g className="rpg-vlsi-bot-sparks" fill={palette.glow}>
          {[[20, 36], [100, 30], [14, 72], [106, 66]].map(([x, y], i) => <path key={i} d={`M ${x} ${y - 6} L ${x + 1.6} ${y - 1.6} L ${x + 6} ${y} L ${x + 1.6} ${y + 1.6} L ${x} ${y + 6} L ${x - 1.6} ${y + 1.6} L ${x - 6} ${y} L ${x - 1.6} ${y - 1.6} Z`} />)}
        </g>
        {/* legs and feet */}
        {[50, 70].map(x => (
          <g key={x}>
            <rect x={x - 4} y={88} width={8} height={9} fill={TOKENS.metal} {...line} />
            <rect x={x - 7} y={95} width={14} height={5.5} rx={2.5} fill={shade(shell, 18)} {...line} />
          </g>
        ))}
        {/* arms: a shoulder joint, an upper arm and a round hand */}
        <g className="rpg-vlsi-bot-arm-l">
          <rect x={27} y={61} width={7} height={22} rx={3.5} fill={shade(shell, 10)} {...line} />
          <circle cx={30.5} cy={85} r={4.6} fill={palette.accent} {...line} />
        </g>
        <g className="rpg-vlsi-bot-arm-r">
          <rect x={86} y={61} width={7} height={22} rx={3.5} fill={shade(shell, 10)} {...line} />
          <circle cx={89.5} cy={85} r={4.6} fill={palette.accent} {...line} />
        </g>
        {/* the IC body: pins on both sides, pin-1 dot, an n-MOSFET symbol */}
        {[64, 70, 76, 82].map(y => (
          <g key={y}>
            <rect x={34} y={y - 1.7} width={7} height={3.4} rx={0.8} fill={TOKENS.metal} {...thin} />
            <rect x={79} y={y - 1.7} width={7} height={3.4} rx={0.8} fill={TOKENS.metal} {...thin} />
          </g>
        ))}
        <rect x={39} y={58} width={42} height={33} rx={3.5} fill={chip} {...line} />
        <path d="M 42 61 L 78 61" stroke={tint(chip, 25)} strokeWidth={1.2} strokeLinecap="round" />
        <circle cx={44.5} cy={64.5} r={1.6} fill={TOKENS.metal} {...thin} />
        <g className="rpg-vlsi-bot-chest" fill="none" stroke={palette.glow} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          {/* gate plate with its lead to the left, an insulating gap, the three channel segments, drain on top, source below; the source arrow points out of the channel (n-channel, 3-terminal symbol) */}
          <path d="M 53.5 68 L 53.5 82 M 53.5 75 L 46.5 75" />
          <path d="M 56 68 L 56 71.5 M 56 73.5 L 56 76.5 M 56 78.5 L 56 82" />
          <path d="M 56 70 L 68 70 L 68 66 M 56 80 L 68 80 L 68 84" />
          <path d="M 60.5 80 L 57.2 78.2 M 60.5 80 L 57.2 81.8" strokeWidth={1.4} />
        </g>
        <text x={72} y={77} fontSize={5.5} fill={tint(chip, 55)}>n</text>
        {/* the head: a die with a visor and glowing eyes, an antenna with a bulb */}
        <g className="rpg-vlsi-bot-head">
          <line x1={60} y1={31} x2={60} y2={21} stroke={INK} strokeWidth={STROKE} strokeLinecap="round" />
          <circle className="rpg-vlsi-bot-bulb" cx={60} cy={19} r={3.6} fill={palette.accent} {...line} />
          <rect x={46} y={46} width={28} height={6} fill={TOKENS.metal} {...line} />
          <rect x={40} y={29} width={40} height={28} rx={6} fill={shell} {...line} />
          <path d="M 44 32 L 66 32" stroke={tint(shell, 35)} strokeWidth={1.6} strokeLinecap="round" />
          <rect x={45} y={36} width={30} height={15} rx={4.5} fill={TOKENS.night} {...line} />
          {[53, 67].map(x => <rect key={x} x={x - 3.6} y={39} width={7.2} height={8} rx={3} fill={palette.glow} />)}
          <g className="rpg-vlsi-bot-lids" fill={TOKENS.night}>
            {[53, 67].map(x => <rect key={x} x={x - 3.8} y={38.6} width={7.6} height={8.8} />)}
          </g>
          <circle cx={41.5} cy={43} r={2} fill={palette.accent} {...thin} />
          <circle cx={78.5} cy={43} r={2} fill={palette.accent} {...thin} />
        </g>
      </g>
    </g>
  )
}

// ---------------------------------------------------------------- items

/** מסך Layout (left wall): the layout of a CMOS inverter, every layer in the right place; its output net is selected and pulses. */
const LayoutScreen: FC<ArtProps> = ({ palette }) => {
  const nwell = mix(TOKENS.night, TOKENS.glass, 28)
  const active = mix(palette.primary, TOKENS.paper, 25)
  const poly = TOKENS.paper
  const m1 = palette.glow
  const cut = (x: number, y: number) => <rect key={`${x}-${y}`} x={x} y={y} width={4.2} height={4.2} fill={TOKENS.paper} stroke={INK} strokeWidth={0.8} />
  return (
    <g className="rpg-vlsi-layout">
      <rect x={6} y={6} width={108} height={76} rx={5} fill={palette.secondary} {...line} />
      <rect x={11} y={11} width={98} height={66} rx={2} fill={TOKENS.night} {...line} />
      <path d="M 52 82 L 50 90 L 70 90 L 68 82 Z" fill={shade(palette.secondary, 22)} {...line} />
      <rect x={38} y={90} width={44} height={7} rx={2} fill={palette.secondary} {...line} />
      {/* layer palette */}
      <g {...thin}>
        {[nwell, active, poly, m1, TOKENS.metal].map((c, i) => <rect key={i} x={14} y={15 + i * 11} width={9} height={8} rx={1} fill={c} />)}
      </g>
      <g stroke={tint(TOKENS.night, 10)} strokeWidth={0.5} opacity={0.5}>
        {Array.from({ length: 6 }, (_, i) => <line key={i} x1={28} y1={17 + i * 11} x2={106} y2={17 + i * 11} />)}
      </g>
      {/* the cell: n-well above, p-well below; both active regions are crossed by one poly gate */}
      <rect x={28} y={14} width={78} height={31} fill={nwell} stroke={palette.glow} strokeWidth={0.7} strokeDasharray="3 2" />
      <rect x={42} y={25} width={52} height={10} fill={active} {...thin} />
      <rect x={42} y={50} width={52} height={10} fill={active} {...thin} />
      <rect x={66} y={21} width={5} height={44} fill={poly} {...thin} />
      <rect x={36} y={41} width={32} height={4.6} fill={poly} {...thin} />
      {/* metal 1: the supply rails, the input pad, the output wire */}
      <g fill={see(m1, 18)} stroke={INK} strokeWidth={0.8}>
        <rect x={28} y={14} width={78} height={5} />
        <rect x={28} y={66} width={78} height={5} />
        <rect x={47} y={17} width={6} height={19} />
        <rect x={47} y={50} width={6} height={19} />
        <rect x={33} y={39} width={9} height={9} />
        <rect x={82} y={28} width={6} height={30} />
        <rect x={88} y={41} width={18} height={5.5} />
      </g>
      {[cut(48.4, 29), cut(83.4, 29), cut(48.4, 53), cut(83.4, 53), cut(35.4, 41.4)]}
      <path d="M 106 43.7 m -3 0 h 6" stroke={INK} strokeWidth={0.8} />
      <text x={29} y={12.4} fontSize={4.6} fill={tint(TOKENS.night, 70)}>INV_X1</text>
      {/* the selected net: its outline pulses */}
      <path className="rpg-vlsi-net" d="M 82 28 H 88 V 41 H 106 V 46.5 H 88 V 58 H 82 Z" fill="none" stroke={palette.accent} strokeWidth={1.8} strokeLinejoin="round" />
    </g>
  )
}

/** תצלום Die ממוסגר (right wall): a framed microscope photo of a die: pad ring, SRAM arrays, standard-cell rows, a coloured sheen; an imaging scan line passes over it. */
const DieShot: FC<ArtProps> = ({ palette }) => {
  const clip = useSvgId('die'), sheen = useSvgId('sheen')
  const x0 = 28, y0 = 18, S = 64
  const pad = (i: number, side: 'n' | 's' | 'w' | 'e') => {
    const t = x0 + 5 + i * 6.8
    const [x, y] = side === 'n' ? [t, y0 + 1.6] : side === 's' ? [t, y0 + S - 5.4] : side === 'w' ? [x0 + 1.6, y0 + 5 + i * 6.8] : [x0 + S - 5.4, y0 + 5 + i * 6.8]
    return <rect key={`${side}${i}`} x={x} y={y} width={3.8} height={3.8} fill={palette.accent} stroke={INK} strokeWidth={0.4} />
  }
  const rows = Array.from({ length: 8 }, (_, i) => i)
  return (
    <g className="rpg-vlsi-die">
      <defs>
        <clipPath id={clip}><rect x={x0} y={y0} width={S} height={S} /></clipPath>
        <linearGradient id={sheen} x1={0} y1={0} x2={1} y2={1}>
          <stop offset="0" style={{ stopColor: palette.accent }} /><stop offset="0.45" style={{ stopColor: palette.glow }} /><stop offset="1" style={{ stopColor: palette.primary }} />
        </linearGradient>
      </defs>
      <rect x={8} y={5} width={104} height={92} rx={3} fill={palette.secondary} {...line} />
      <rect x={14} y={11} width={92} height={80} fill={TOKENS.paper} {...thin} />
      <rect x={20} y={14} width={80} height={74} fill={TOKENS.night} {...thin} />
      <rect x={x0} y={y0 + 3} width={S} height={S} fill={shade(palette.primary, 55)} opacity={0.6} />
      <rect x={x0} y={y0} width={S} height={S} fill={`url(#${sheen})`} stroke={INK} strokeWidth={1} />
      {/* the core */}
      <g clipPath={`url(#${clip})`}>
        <rect x={x0 + 10} y={y0 + 10} width={S - 20} height={S - 20} fill={shade(palette.primary, 45)} {...thin} />
        {[[16, 14], [16, 28]].map(([dx, dy], i) => (
          <g key={i}>
            <rect x={x0 + dx} y={y0 + dy} width={17} height={12} fill={mix(palette.glow, TOKENS.night, 55)} {...thin} />
            {Array.from({ length: 6 }, (_, k) => <line key={k} x1={x0 + dx} y1={y0 + dy + 2 + k * 1.8} x2={x0 + dx + 17} y2={y0 + dy + 2 + k * 1.8} stroke={tint(palette.glow, 40)} strokeWidth={0.45} />)}
          </g>
        ))}
        <rect x={x0 + 36} y={y0 + 14} width={14} height={26} fill={mix(palette.accent, TOKENS.night, 50)} {...thin} />
        {rows.map(r => <rect key={r} x={x0 + 36} y={y0 + 15.2 + r * 3.1} width={14} height={1.7} fill={r % 2 ? tint(palette.accent, 25) : tint(palette.glow, 25)} opacity={0.85} />)}
        <rect x={x0 + 16} y={y0 + 43} width={34} height={6} fill={mix(palette.primary, TOKENS.paper, 35)} {...thin} />
        {Array.from({ length: 8 }, (_, k) => <line key={k} x1={x0 + 20 + k * 4} y1={y0 + 43} x2={x0 + 20 + k * 4} y2={y0 + 49} stroke={shade(palette.primary, 40)} strokeWidth={0.5} />)}
        <rect className="rpg-vlsi-scan" x={x0} y={y0} width={S} height={4} fill={tint(palette.glow, 55)} opacity={0.7} />
      </g>
      {[0, 1, 2, 3, 4, 5, 6, 7].map(i => [pad(i, 'n'), pad(i, 's'), pad(i, 'w'), pad(i, 'e')])}
    </g>
  )
}

/** מתקן וייפרים (floor): an open cassette holding a stack of wafers; the handler draws one wafer out through the open side and puts it back. */
const WaferRack: FC<ArtProps> = ({ palette }) => {
  const lo = -0.95, hi = 0.95
  const levels = Array.from({ length: 7 }, (_, i) => 0.3 + i * 0.36)
  const glassC = mix(TOKENS.night, TOKENS.glass, 30)
  const wafer = (z: number, k: number) => (
    <g key={k}>
      <IsoCylinder r={0.8} z={z} h={0.035} fill={TOKENS.metal} top={mix(TOKENS.metal, palette.glow, 22)} />
    </g>
  )
  const out = 4
  return (
    <g className="rpg-vlsi-rack">
      <FloorShadow r={1.4} />
      <IsoBox x={lo - 0.1} y={lo - 0.1} z={0} w={1.9 + 0.2} d={1.9 + 0.2} h={0.16} fill={palette.secondary} />
      {/* the back walls of the cassette, with the slot ribs */}
      <polygon points={faceL(lo, lo, hi, 0.16, 2.8)} fill={glassC} {...line} />
      <polygon points={faceR(lo, lo, hi, 0.16, 2.8)} fill={shade(glassC, 14)} {...line} />
      <g stroke={tint(glassC, 28)} strokeWidth={0.6}>
        {levels.map((z, i) => <g key={i}><line x1={P(lo, lo, z + 0.02).x} y1={P(lo, lo, z + 0.02).y} x2={P(hi, lo, z + 0.02).x} y2={P(hi, lo, z + 0.02).y} /><line x1={P(lo, lo, z + 0.02).x} y1={P(lo, lo, z + 0.02).y} x2={P(lo, hi, z + 0.02).x} y2={P(lo, hi, z + 0.02).y} /></g>)}
      </g>
      {levels.map((z, i) => i === out ? null : wafer(z, i))}
      <g className="rpg-vlsi-wafer-out">{wafer(levels[out], out)}</g>
      {levels.slice(out + 1).map((z, i) => wafer(z, 100 + i))}
      {/* the near wall is clear plastic: the wafers show through; the open end has only posts and a handle bar */}
      <polygon points={faceL(hi, lo, hi, 0.16, 2.8)} fill={see(TOKENS.glass, 82)} {...line} />
      <g stroke={see(TOKENS.paper, 55)} strokeWidth={0.7}>
        {levels.map((z, i) => <line key={i} x1={P(lo, hi, z).x} y1={P(lo, hi, z).y} x2={P(hi, hi, z).x} y2={P(hi, hi, z).y} />)}
      </g>
      <IsoBox x={hi - 0.1} y={lo} z={0.16} w={0.1} d={0.12} h={2.64} fill={palette.secondary} />
      <IsoBox x={hi - 0.1} y={hi - 0.12} z={0.16} w={0.1} d={0.12} h={2.64} fill={palette.secondary} />
      <IsoBox x={lo} y={lo} z={2.8} w={hi - lo} d={0.14} h={0.1} fill={palette.secondary} />
      <IsoBox x={lo} y={hi - 0.14} z={2.8} w={hi - lo} d={0.14} h={0.1} fill={palette.secondary} />
      <IsoBox x={hi - 0.1} y={lo} z={2.8} w={0.1} d={hi - lo} h={0.1} fill={palette.accent} />
    </g>
  )
}

/** מכונת ליתוגרפיה / Stepper (floor): the wafer stage steps from field to field under the projection lens; at each stop the UV beam flashes through the lens and the reticle. */
const Stepper: FC<ArtProps> = ({ palette }) => {
  const clip = useSvgId('wafer')
  const body = palette.primary
  const post = (x: number, y: number) => <IsoBox x={x} y={y} z={1.18} w={0.13} d={0.13} h={1.84} fill={TOKENS.metal} />
  const spot = isoEllipse(0, 0, 1.45, 0.16)
  const top = P(0, 0, 2.0), foot = P(0, 0, 1.45)
  const wafer = isoEllipse(0, 0, 1.4, 0.5)
  return (
    <g className="rpg-vlsi-stepper">
      <FloorShadow r={1.55} />
      <IsoBox x={-1.1} y={-1.1} w={2.2} d={2.2} h={1.1} fill={body} />
      {/* the cabinet: a service door with a handle and a status light, vents on the other side */}
      <polygon points={faceL(1.1, -0.85, 0.55, 0.22, 0.88)} fill={shade(body, 34)} {...line} />
      <line x1={P(0.3, 1.1, 0.55).x} y1={P(0.3, 1.1, 0.55).y} x2={P(0.3, 1.1, 0.75).x} y2={P(0.3, 1.1, 0.75).y} stroke={TOKENS.metal} strokeWidth={2} strokeLinecap="round" />
      <circle cx={P(0.78, 1.1, 0.8).x} cy={P(0.78, 1.1, 0.8).y} r={1.8} fill={palette.accent} {...thin} />
      {[0.35, 0.5, 0.65, 0.8].map(z => <line key={z} x1={P(1.1, -0.6, z).x} y1={P(1.1, -0.6, z).y} x2={P(1.1, 0.7, z).x} y2={P(1.1, 0.7, z).y} stroke={shade(body, 52)} strokeWidth={1} />)}
      <IsoBox x={-0.95} y={-0.95} z={1.1} w={1.9} d={1.9} h={0.08} fill={TOKENS.metal} />
      {post(-0.9, -0.9)}{post(0.78, -0.9)}{post(-0.9, 0.78)}
      {/* the wafer stage: a chuck and a wafer that step in x and y */}
      <g className="rpg-vlsi-stage">
        <IsoCylinder r={0.62} z={1.18} h={0.18} fill={TOKENS.metal} />
        <defs><clipPath id={clip}><ellipse {...wafer} /></clipPath></defs>
        <ellipse {...wafer} fill={mix(TOKENS.metal, palette.glow, 30)} {...line} />
        <g clipPath={`url(#${clip})`} stroke={shade(TOKENS.metal, 45)} strokeWidth={0.6}>
          {[-0.3, -0.1, 0.1, 0.3].map(g => <g key={g}>
            <line x1={P(g, -0.6, 1.4).x} y1={P(g, -0.6, 1.4).y} x2={P(g, 0.6, 1.4).x} y2={P(g, 0.6, 1.4).y} />
            <line x1={P(-0.6, g, 1.4).x} y1={P(-0.6, g, 1.4).y} x2={P(0.6, g, 1.4).x} y2={P(0.6, g, 1.4).y} />
          </g>)}
        </g>
      </g>
      {/* the projection lens (the beam is reduced 4:1: wide at the lens, narrow on the wafer) and the UV beam */}
      <polygon className="rpg-vlsi-beam" points={pts({ x: top.x - 5.5, y: top.y }, { x: top.x + 5.5, y: top.y }, { x: foot.x + 1.5, y: foot.y }, { x: foot.x - 1.5, y: foot.y })} fill={tint(palette.glow, 35)} />
      <ellipse className="rpg-vlsi-beam" {...spot} rx={spot.rx * 0.8} ry={spot.ry * 0.8} fill={palette.glow} />
      <IsoCylinder r={0.2} z={2.0} h={0.22} fill={shade(TOKENS.metal, 12)} />
      <IsoCylinder r={0.38} z={2.2} h={0.4} fill={TOKENS.metal} top={tint(TOKENS.metal, 10)} />
      {/* the reticle: a glass plate in its holder above the lens */}
      <IsoBox x={-0.62} y={-0.62} z={2.62} w={1.24} d={1.24} h={0.1} fill={shade(TOKENS.metal, 20)} />
      <polygon points={pts(P(-0.34, -0.34, 2.72), P(0.34, -0.34, 2.72), P(0.34, 0.34, 2.72), P(-0.34, 0.34, 2.72))} fill={TOKENS.glass} {...thin} />
      <g stroke={INK} strokeWidth={0.7}>
        <path d={`M ${P(-0.2, -0.1, 2.72).x} ${P(-0.2, -0.1, 2.72).y} L ${P(0.1, -0.1, 2.72).x} ${P(0.1, -0.1, 2.72).y} L ${P(0.1, 0.2, 2.72).x} ${P(0.1, 0.2, 2.72).y} L ${P(-0.2, 0.2, 2.72).x} ${P(-0.2, 0.2, 2.72).y}`} fill="none" />
      </g>
      {post(0.78, 0.78)}
      {/* the illuminator: a housing with an accent band and a lamp on top */}
      <IsoBox x={-0.98} y={-0.98} z={3.0} w={1.96} d={1.96} h={0.55} fill={body} />
      <polygon points={faceL(0.98, -0.98, 0.98, 3.17, 3.33)} fill={palette.accent} {...thin} />
      <polygon points={faceR(0.98, -0.98, 0.98, 3.17, 3.33)} fill={shade(palette.accent, 25)} {...thin} />
      <IsoCylinder r={0.4} z={3.55} h={0.22} fill={shade(body, 10)} top={palette.glow} />
    </g>
  )
}

/** תחנת Probe (floor): a probe station: a microscope over a wafer on a chuck; two micro-manipulators bring needles down on the pads of one die, hold, and lift. */
const ProbeStation: FC<ArtProps> = ({ palette }) => {
  const clip = useSvgId('probe')
  const wafer = isoEllipse(0, 0, 0.7, 0.58)
  const needle = (from: { x: number; y: number }, tip: { x: number; y: number }) => (
    <g>
      <line x1={from.x} y1={from.y} x2={tip.x} y2={tip.y} stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <line x1={from.x} y1={from.y} x2={tip.x} y2={tip.y} stroke={TOKENS.metal} strokeWidth={1.4} strokeLinecap="round" />
    </g>
  )
  const tipA = P(-0.14, 0.02, 0.72), tipB = P(0.16, -0.1, 0.72)
  const armA = P(-0.7, 0.45, 1.15), armB = P(0.62, -0.55, 1.15)
  return (
    <g className="rpg-vlsi-probe-st">
      <FloorShadow r={1.5} />
      <IsoBox x={-1.15} y={-0.95} w={2.3} d={1.9} h={0.45} fill={palette.primary} top={tint(palette.primary, 12)} />
      <IsoCylinder r={0.68} z={0.45} h={0.22} fill={TOKENS.metal} />
      <defs><clipPath id={clip}><ellipse {...wafer} /></clipPath></defs>
      <ellipse {...wafer} fill={mix(TOKENS.metal, palette.glow, 30)} {...line} />
      <g clipPath={`url(#${clip})`} stroke={shade(TOKENS.metal, 45)} strokeWidth={0.5}>
        {Array.from({ length: 9 }, (_, i) => -0.64 + i * 0.16).map(g => <g key={g}>
          <line x1={P(g, -0.7, 0.7).x} y1={P(g, -0.7, 0.7).y} x2={P(g, 0.7, 0.7).x} y2={P(g, 0.7, 0.7).y} />
          <line x1={P(-0.7, g, 0.7).x} y1={P(-0.7, g, 0.7).y} x2={P(0.7, g, 0.7).x} y2={P(0.7, g, 0.7).y} />
        </g>)}
      </g>
      <polygon points={pts(P(-0.16, -0.16, 0.71), P(0.16, -0.16, 0.71), P(0.16, 0.16, 0.71), P(-0.16, 0.16, 0.71))} fill={palette.accent} stroke={INK} strokeWidth={0.8} />
      {/* the microscope: column, arm, tube, objective, and a camera head */}
      <IsoCylinder gx={0} gy={-0.82} r={0.13} h={2.9} fill={TOKENS.metal} />
      <IsoBox x={-0.1} y={-0.92} z={2.35} w={0.2} d={0.98} h={0.3} fill={palette.primary} />
      <IsoCylinder r={0.2} z={1.5} h={0.2} fill={shade(TOKENS.metal, 25)} />
      <IsoCylinder r={0.27} z={1.7} h={1.45} fill={palette.primary} top={tint(palette.primary, 12)} />
      <IsoCylinder r={0.27} z={2.0} h={0.1} fill={palette.accent} />
      <IsoLyingCylinder axis="gy" gx={0} gy={0.75} z={3.0} r={0.12} len={0.5} fill={shade(TOKENS.metal, 18)} cap={TOKENS.night} />
      {/* manipulators and needles */}
      <IsoBox x={-1.0} y={0.2} z={0.45} w={0.45} d={0.5} h={0.4} fill={palette.secondary} />
      <IsoBox x={0.55} y={-0.82} z={0.45} w={0.5} d={0.4} h={0.4} fill={palette.secondary} />
      <g className="rpg-vlsi-needles">
        <line x1={P(-0.78, 0.45, 0.85).x} y1={P(-0.78, 0.45, 0.85).y} x2={armA.x} y2={armA.y} stroke={INK} strokeWidth={3.4} strokeLinecap="round" />
        <line x1={P(-0.78, 0.45, 0.85).x} y1={P(-0.78, 0.45, 0.85).y} x2={armA.x} y2={armA.y} stroke={palette.accent} strokeWidth={1.6} strokeLinecap="round" />
        <line x1={P(0.78, -0.62, 0.85).x} y1={P(0.78, -0.62, 0.85).y} x2={armB.x} y2={armB.y} stroke={INK} strokeWidth={3.4} strokeLinecap="round" />
        <line x1={P(0.78, -0.62, 0.85).x} y1={P(0.78, -0.62, 0.85).y} x2={armB.x} y2={armB.y} stroke={palette.accent} strokeWidth={1.6} strokeLinecap="round" />
        {needle(armA, tipA)}{needle(armB, tipB)}
        <circle className="rpg-vlsi-contact" cx={tipA.x} cy={tipA.y} r={2.4} fill={palette.glow} />
        <circle className="rpg-vlsi-contact" cx={tipB.x} cy={tipB.y} r={2.4} fill={palette.glow} />
      </g>
    </g>
  )
}

/** שרת EDA (floor): a server rack of 1U units, vents and drive bays, fans on top; the activity lights blink as place-and-route runs. */
const EdaServer: FC<ArtProps> = ({ palette }) => {
  const rack = mix(palette.primary, TOKENS.night, 45)
  const x0 = -0.8, x1 = 0.8, y1 = 0.55
  const units = Array.from({ length: 8 }, (_, k) => 0.3 + k * 0.42)
  const fan = (gx: number) => isoEllipse(gx, 0, 3.92, 0.24)
  return (
    <g className="rpg-vlsi-eda">
      <FloorShadow r={1.2} />
      <IsoBox x={x0 - 0.06} y={-0.61} w={x1 - x0 + 0.12} d={1.22} h={0.18} fill={shade(rack, 20)} />
      <IsoBox x={x0} y={-0.55} z={0.18} w={x1 - x0} d={1.1} h={3.72} fill={rack} top={shade(rack, 8)} />
      {/* fans on the top */}
      {[-0.4, 0.4].map(g => (
        <g key={g}>
          <ellipse {...fan(g)} fill={TOKENS.night} {...line} />
          <ellipse {...fan(g)} rx={fan(g).rx * 0.7} ry={fan(g).ry * 0.7} fill="none" {...thin} />
          <ellipse {...fan(g)} rx={fan(g).rx * 0.2} ry={fan(g).ry * 0.2} fill={TOKENS.metal} {...thin} />
        </g>
      ))}
      {/* the 1U units on the front (left) face */}
      {units.map((z, k) => {
        const zz = z + 0.2
        const drive = (i: number) => faceL(y1, x0 + 0.62 + i * 0.2, x0 + 0.78 + i * 0.2, zz + 0.06, zz + 0.26)
        return (
          <g key={k}>
            <polygon points={faceL(y1, x0 + 0.07, x1 - 0.07, zz, zz + 0.34)} fill={shade(rack, k % 3 === 1 ? 4 : -2 + 12)} {...line} />
            {[0, 1, 2, 3].map(i => <line key={i} x1={P(x0 + 0.16 + i * 0.1, y1, zz + 0.07).x} y1={P(x0 + 0.16 + i * 0.1, y1, zz + 0.07).y} x2={P(x0 + 0.16 + i * 0.1, y1, zz + 0.27).x} y2={P(x0 + 0.16 + i * 0.1, y1, zz + 0.27).y} stroke={tint(rack, 30)} strokeWidth={0.8} />)}
            {k % 2 === 0 && [0, 1, 2].map(i => <polygon key={i} points={drive(i)} fill={shade(TOKENS.metal, 30)} {...thin} />)}
            <circle className="rpg-vlsi-led" cx={P(x1 - 0.2, y1, zz + 0.17).x} cy={P(x1 - 0.2, y1, zz + 0.17).y} r={1.5} fill={k % 3 === 0 ? palette.glow : palette.accent} style={{ animationDelay: `${-((k * 7) % 5) * 0.37}s` }} />
            <circle className="rpg-vlsi-led" cx={P(x1 - 0.3, y1, zz + 0.17).x} cy={P(x1 - 0.3, y1, zz + 0.17).y} r={1.2} fill={palette.accent} style={{ animationDelay: `${-((k * 3) % 4) * 0.5 - 0.2}s` }} />
          </g>
        )
      })}
      {/* the side (right) face: slatted vents */}
      {Array.from({ length: 13 }, (_, i) => 0.45 + i * 0.26).map(z => <line key={z} x1={P(x1, -0.4, z).x} y1={P(x1, -0.4, z).y} x2={P(x1, 0.4, z).x} y2={P(x1, 0.4, z).y} stroke={shade(rack, 50)} strokeWidth={1} />)}
      {/* a cable bundle off the top */}
      <path d={`M ${P(0.1, -0.3, 3.92).x} ${P(0.1, -0.3, 3.92).y} q 6 -9 14 -6`} fill="none" stroke={INK} strokeWidth={3.6} strokeLinecap="round" />
      <path d={`M ${P(0.1, -0.3, 3.92).x} ${P(0.1, -0.3, 3.92).y} q 6 -9 14 -6`} fill="none" stroke={palette.accent} strokeWidth={1.6} strokeLinecap="round" />
    </g>
  )
}

const art: ClassArt = {
  Background,
  Companion,
  items: {
    'vlsi.layout-screen': LayoutScreen,
    'vlsi.die-shot': DieShot,
    'vlsi.wafer-rack': WaferRack,
    'vlsi.stepper': Stepper,
    'vlsi.probe-station': ProbeStation,
    'vlsi.eda-server': EdaServer,
  },
}
export default art
