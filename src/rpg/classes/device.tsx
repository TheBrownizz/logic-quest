import type { FC } from 'react'
import { FloorShadow, IsoBox, IsoCylinder, IsoLyingCylinder, OnWall, line } from '../art/kit'
import { INK, ROOM_TILES, STROKE, TOKENS, WALL_H, WALL_W, isoLyingCylinder, mix, project, pts, roomPt, shade, tint, useSvgId } from '../art/iso'
import type { ArtProps, ClassArt, CompanionProps } from '../types'
import './device.css'

/**
 * מהנדס התקני מוליכים למחצה (Device Engineer): a device lab. Tiled walls with a fume hood, a diamond-cubic silicon
 * cell and the group III-IV-V corner of the periodic table; a conduit along the ceiling where charge drifts; a
 * checkered lab floor. The companion is a bouncing electron.
 */

const P = (gx: number, gy: number, gz = 0) => project(gx, gy, gz)
const thin = { stroke: INK, strokeWidth: STROKE / 2, strokeLinejoin: 'round', strokeLinecap: 'round' } as const
const see = (c: string, pctClear: number) => mix(c, 'transparent', pctClear)
const faceL = (y: number, x0: number, x1: number, z0: number, z1: number) => pts(P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1))
const N = ROOM_TILES

/** The ring of a circle across the gx axis (in the gy, gz plane), as `points`. */
const ringX = (gx: number, gy: number, gz: number, r: number, n = 28) =>
  pts(...Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI; return P(gx, gy + r * Math.cos(a), gz + r * Math.sin(a)) }))

// ---------------------------------------------------------------- background

const Background: FC<ArtProps> = ({ palette }) => {
  const check = useSvgId('device-floor')
  const grout = shade(palette.primary, 26)
  const tiles = (
    <g stroke={grout} strokeWidth={STROKE / 2} opacity={0.55} strokeLinecap="round">
      {Array.from({ length: 11 }, (_, i) => <line key={`v${i}`} x1={(i + 1) * 16} y1={22} x2={(i + 1) * 16} y2={WALL_H - 10} />)}
      {Array.from({ length: 7 }, (_, i) => <line key={`h${i}`} x1={0} y1={30 + i * 16} x2={WALL_W} y2={30 + i * 16} />)}
    </g>
  )
  /** The conduit under the ceiling: charge carriers drift along it, as spaced dots. */
  const conduit = (
    <g>
      <rect x={0} y={8} width={WALL_W} height={14} fill={shade(palette.primary, 36)} {...line} />
      <line className="rpg-device-drift" x1={0} y1={15} x2={WALL_W} y2={15} stroke={palette.glow} strokeWidth={3} strokeLinecap="round" strokeDasharray="0.1 15" />
      {[24, 72, 120, 168].map(x => <rect key={x} x={x - 2} y={6} width={4} height={18} fill={TOKENS.metal} {...thin} />)}
    </g>
  )
  const cell = (u: number, v: number, w: number) => ({ x: 14 + 20 * u + 7 * w, y: 54 - 20 * v - 7 * w })
  const corners: [number, number, number][] = [0, 1].flatMap(u => [0, 1].flatMap(v => [0, 1].map(w => [u, v, w] as [number, number, number])))
  const faces: [number, number, number][] = [[0.5, 0.5, 0], [0.5, 0.5, 1], [0.5, 0, 0.5], [0.5, 1, 0.5], [0, 0.5, 0.5], [1, 0.5, 0.5]]
  const inner: [number, number, number][] = [[0.25, 0.25, 0.25], [0.75, 0.75, 0.25], [0.75, 0.25, 0.75], [0.25, 0.75, 0.75]]
  /** The four tetrahedral bonds of each interior atom of a diamond-cubic cell. */
  const bonds: [number, number, number][][] = [
    [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]],
    [[1, 1, 0], [0.5, 0.5, 0], [1, 0.5, 0.5], [0.5, 1, 0.5]],
    [[1, 0, 1], [0.5, 0, 0.5], [1, 0.5, 0.5], [0.5, 0.5, 1]],
    [[0, 1, 1], [0, 0.5, 0.5], [0.5, 1, 0.5], [0.5, 0.5, 1]],
  ]
  const edge = (a: [number, number, number], b: [number, number, number], k: string) => { const p = cell(...a), q = cell(...b); return <line key={k} x1={p.x} y1={p.y} x2={q.x} y2={q.y} /> }
  const cubeEdges: [[number, number, number], [number, number, number]][] = []
  for (const a of corners) for (const b of corners) if (a < b && a.filter((v, i) => v !== b[i]).length === 1) cubeEdges.push([a, b])
  const groups = [['B', 'C', 'N'], ['Al', 'Si', 'P'], ['Ga', 'Ge', 'As']]
  const sky = mix(TOKENS.night, palette.secondary, 25)
  return (
    <g className="rpg-device-bg">
      <defs>
        <pattern id={check} width={2} height={2} patternUnits="userSpaceOnUse" patternTransform="matrix(16 8 -16 8 208 184)">
          <rect width={2} height={2} fill={shade(palette.secondary, 6)} />
          <rect width={1} height={1} fill={tint(palette.secondary, 12)} /><rect x={1} y={1} width={1} height={1} fill={tint(palette.secondary, 12)} />
        </pattern>
      </defs>
      <polygon points={pts(roomPt(0, 0), roomPt(N, 0), roomPt(N, N), roomPt(0, N))} fill={`url(#${check})`} {...line} />
      <OnWall side="left">
        {tiles}{conduit}
        {/* the fume hood: a glass sash over a bench, with flasks */}
        <rect x={10} y={38} width={58} height={WALL_H - 38 - 8} fill={shade(palette.primary, 34)} {...line} />
        <rect x={15} y={52} width={48} height={72} fill={sky} {...line} />
        <g {...thin}>
          <path d="M 24 112 L 34 112 L 31 98 L 31 88 L 27 88 L 27 98 Z" fill={see(palette.accent, 25)} />
          <circle cx={48} cy={106} r={8} fill={see(palette.glow, 25)} />
          <rect x={46} y={88} width={4} height={10} fill={see(TOKENS.glass, 40)} />
        </g>
        <rect x={15} y={52} width={48} height={72} fill={see(TOKENS.glass, 82)} {...thin} />
        <path d="M 20 56 L 30 56 L 18 76" fill="none" stroke={TOKENS.paper} strokeWidth={1.4} opacity={0.6} strokeLinecap="round" />
        <rect x={10} y={124} width={58} height={7} fill={tint(palette.primary, 12)} {...line} />
        <rect x={20} y={20} width={38} height={12} rx={2} fill={palette.accent} {...line} />
        <text x={39} y={29.2} textAnchor="middle" fontSize={7.4} fontWeight={700} fill={TOKENS.ink}>HOOD</text>
        {/* a thermo-hygrometer */}
        <rect x={168} y={52} width={20} height={28} rx={3} fill={palette.secondary} {...line} />
        <rect x={172} y={56} width={12} height={8} rx={1} fill={TOKENS.night} {...thin} />
        <rect x={173.5} y={60} width={6} height={2} fill={palette.glow} />
        <circle cx={178} cy={72} r={4} fill={TOKENS.paper} {...thin} />
        <line x1={178} y1={72} x2={180.4} y2={69} stroke={palette.accent} strokeWidth={1.2} strokeLinecap="round" />
      </OnWall>
      <OnWall side="right">
        {tiles}{conduit}
        {/* silicon's diamond-cubic unit cell: the lattice a device engineer designs around */}
        <rect x={8} y={26} width={42} height={52} rx={3} fill={TOKENS.night} {...line} />
        <g stroke={tint(TOKENS.night, 55)} strokeWidth={0.9}>{cubeEdges.map(([a, b], i) => edge(a, b, `e${i}`))}</g>
        <g stroke={palette.accent} strokeWidth={1.4} strokeLinecap="round">
          {inner.map((a, i) => bonds[i].map((b, k) => edge(a, b, `${i}-${k}`)))}
        </g>
        {[...corners, ...faces].map((c, i) => { const p = cell(...c); return <circle key={i} cx={p.x} cy={p.y} r={i < 8 ? 2.4 : 2.1} fill={palette.glow} stroke={INK} strokeWidth={0.5} /> })}
        {inner.map((c, i) => { const p = cell(...c); return <circle key={i} cx={p.x} cy={p.y} r={2.4} fill={palette.accent} stroke={INK} strokeWidth={0.5} /> })}
        <text x={29} y={73} textAnchor="middle" fontSize={6} fill={TOKENS.paper}>Si  5.43 Å</text>
        {/* the group III-IV-V corner of the periodic table, silicon marked */}
        <rect x={150} y={30} width={38} height={62} rx={3} fill={TOKENS.paper} {...line} />
        <g fontSize={5.4} fill={TOKENS.ink} textAnchor="middle">
          {['III', 'IV', 'V'].map((g, c) => <text key={g} x={158.8 + c * 11.5} y={39}>{g}</text>)}
        </g>
        {groups.map((row, r) => row.map((el, c) => (
          <g key={el}>
            <rect x={153 + c * 11.5} y={43 + r * 14.6} width={11} height={13.4} fill={el === 'Si' ? palette.accent : tint(palette.secondary, 55)} {...thin} />
            <text x={158.5 + c * 11.5} y={52.2 + r * 14.6} textAnchor="middle" fontSize={6.4} fontWeight={700} fill={TOKENS.ink}>{el}</text>
          </g>
        )))}
      </OnWall>
    </g>
  )
}

// ---------------------------------------------------------------- companion

/** אלקטרון מקפץ: a glowing electron with a face and a minus badge, inside its orbit; it bounces, squashing on landing. */
const Companion: FC<CompanionProps> = ({ palette, mood }) => {
  const id = useSvgId('electron')
  const ball = palette.glow
  return (
    <g className={`rpg-device-e is-${mood}`}>
      <FloorShadow r={0.7} />
      <defs>
        <radialGradient id={id} cx={0.35} cy={0.3} r={0.8}>
          <stop offset="0" style={{ stopColor: tint(ball, 55) }} /><stop offset="0.55" style={{ stopColor: ball }} /><stop offset="1" style={{ stopColor: shade(palette.accent, 8) }} />
        </radialGradient>
      </defs>
      <g className="rpg-device-e-hop">
        <g className="rpg-device-e-sparks" fill={palette.accent}>
          {[[20, 36], [100, 30], [14, 74], [106, 68]].map(([x, y], i) => <path key={i} d={`M ${x} ${y - 6} L ${x + 1.6} ${y - 1.6} L ${x + 6} ${y} L ${x + 1.6} ${y + 1.6} L ${x} ${y + 6} L ${x - 1.6} ${y + 1.6} L ${x - 6} ${y} L ${x - 1.6} ${y - 1.6} Z`} />)}
        </g>
        <g className="rpg-device-e-orbit">
          <ellipse cx={60} cy={62} rx={42} ry={13} fill="none" stroke={palette.accent} strokeWidth={1.4} strokeDasharray="4 3" transform="rotate(-18 60 62)" />
          <circle cx={19} cy={73} r={3} fill={palette.accent} {...thin} transform="rotate(-18 60 62)" />
        </g>
        {/* feet and arms */}
        <g fill={palette.accent} {...line}>
          <ellipse cx={50} cy={94} rx={7} ry={3.6} /><ellipse cx={70} cy={94} rx={7} ry={3.6} />
        </g>
        <g className="rpg-device-e-arms" fill={ball} {...line}>
          <ellipse cx={34} cy={70} rx={4.4} ry={6.4} transform="rotate(25 34 70)" /><ellipse cx={86} cy={70} rx={4.4} ry={6.4} transform="rotate(-25 86 70)" />
        </g>
        <g className="rpg-device-e-body">
          <circle cx={60} cy={64} r={27} fill={`url(#${id})`} {...line} />
          <path d="M 42 50 A 20 20 0 0 1 56 40" fill="none" stroke={TOKENS.paper} strokeWidth={2.4} strokeLinecap="round" opacity={0.75} />
          {/* a small face */}
          <circle cx={51} cy={62} r={5.2} fill={TOKENS.paper} {...thin} /><circle cx={69} cy={62} r={5.2} fill={TOKENS.paper} {...thin} />
          <circle cx={52} cy={63} r={2.6} fill={INK} /><circle cx={70} cy={63} r={2.6} fill={INK} />
          <g className="rpg-device-e-lids" fill={ball}><ellipse cx={51} cy={62} rx={5.6} ry={5.6} /><ellipse cx={69} cy={62} rx={5.6} ry={5.6} /></g>
          <path d="M 52 73 Q 60 80 68 73" fill="none" stroke={INK} strokeWidth={1.6} strokeLinecap="round" />
          <circle cx={46} cy={71} r={2.6} fill={palette.accent} opacity={0.5} /><circle cx={74} cy={71} r={2.6} fill={palette.accent} opacity={0.5} />
          {/* the charge badge: a minus sign */}
          <circle cx={82} cy={44} r={7.6} fill={palette.accent} {...line} />
          <line x1={78} y1={44} x2={86} y2={44} stroke={TOKENS.paper} strokeWidth={2.4} strokeLinecap="round" />
        </g>
      </g>
    </g>
  )
}

// ---------------------------------------------------------------- items

/** דיאגרמת פסי אנרגיה (left wall): the band diagram of a p–n junction in equilibrium: Ec and Ev bend, EF is flat; an electron slides down the conduction-band slope. */
const BandDiagram: FC<ArtProps> = ({ palette }) => {
  const ec = 'M 22 23 H 48 C 57 23 59 35 68 35 H 94'
  const ev = 'M 22 45 H 48 C 57 45 59 57 68 57 H 94'
  return (
    <g className="rpg-device-bands">
      <rect x={8} y={6} width={104} height={90} rx={2} fill={TOKENS.paper} {...line} />
      <rect x={13} y={11} width={94} height={80} fill={see(tint(palette.secondary, 55), 40)} {...thin} />
      <text x={68} y={19} textAnchor="middle" fontSize={7.4} fontWeight={700} fill={TOKENS.ink}>p–n junction</text>
      {/* depletion region */}
      <rect x={50} y={26} width={18} height={50} fill={see(palette.glow, 55)} />
      <g fontSize={7} fontWeight={700} textAnchor="middle" fill={TOKENS.ink}>
        <text x={54} y={70}>−</text><text x={64} y={70}>+</text>
        <text x={32} y={78} fontSize={8}>p</text><text x={82} y={78} fontSize={8}>n</text>
      </g>
      <g fill="none" strokeWidth={2.2} strokeLinecap="round">
        <path d={ec} stroke={palette.accent} /><path d={ev} stroke={shade(palette.secondary, 10)} />
      </g>
      <path d="M 22 40 H 94" stroke={TOKENS.ink} strokeWidth={1} strokeDasharray="3 2.4" fill="none" />
      <g fontSize={5.6} fill={TOKENS.ink}>
        <text x={95.5} y={37.4}>Ec</text><text x={95.5} y={59.4}>Ev</text><text x={14} y={42}>E</text><text x={18.6} y={43.2} fontSize={4}>F</text>
      </g>
      <path d="M 22 82 V 24 M 22 82 H 96" stroke={TOKENS.ink} strokeWidth={0.9} fill="none" />
      <circle className="rpg-device-carrier" cx={26} cy={20.5} r={2.6} fill={palette.glow} stroke={INK} strokeWidth={0.8} />
    </g>
  )
}

/** צג עקומות I–V (right wall): a curve tracer showing the output characteristics of a MOSFET (I_D against V_DS for rising V_GS), with the saturation boundary; a spot sweeps along the top curve. */
const IvCurve: FC<ArtProps> = ({ palette }) => {
  const ox = 24, oy = 70, c = 0.019
  const curve = (xs: number) => {
    const I = c * xs * xs, pt: string[] = []
    for (let x = 0; x <= xs; x += xs / 12) pt.push(`${(ox + x).toFixed(1)} ${(oy - I * (2 * (x / xs) - (x / xs) ** 2)).toFixed(1)}`)
    const end = 76
    return `M ${pt.join(' L ')} L ${(ox + end).toFixed(1)} ${(oy - I - 0.02 * (end - xs) * I / 8).toFixed(1)}`
  }
  const sats = [14, 26, 38, 50]
  const locus = Array.from({ length: 17 }, (_, i) => { const x = i * 3.1; return `${(ox + x).toFixed(1)} ${(oy - c * x * x).toFixed(1)}` })
  const top = curve(50)
  return (
    <g className="rpg-device-iv">
      <rect x={6} y={6} width={108} height={86} rx={8} fill={palette.secondary} {...line} />
      <rect x={12} y={12} width={96} height={74} rx={4} fill={TOKENS.night} {...line} />
      <g stroke={tint(TOKENS.night, 14)} strokeWidth={0.5}>
        {Array.from({ length: 6 }, (_, i) => <g key={i}><line x1={ox + i * 14} y1={16} x2={ox + i * 14} y2={oy} /><line x1={ox} y1={oy - i * 10} x2={100} y2={oy - i * 10} /></g>)}
      </g>
      <path d={`M ${ox} 16 V ${oy} H 102`} fill="none" stroke={TOKENS.paper} strokeWidth={1.1} />
      <path d={`M ${locus.join(' L ')}`} fill="none" stroke={palette.glow} strokeWidth={1} strokeDasharray="3 2.4" />
      {sats.map((xs, i) => <path key={xs} d={curve(xs)} fill="none" stroke={palette.accent} strokeWidth={1.6} strokeLinecap="round" opacity={0.55 + i * 0.15} />)}
      <g fontSize={5.6} fill={TOKENS.paper}>
        <text x={ox + 52} y={80}>V</text><text x={ox + 55} y={81.4} fontSize={4}>DS</text>
        <text x={14} y={22}>I</text><text x={16.6} y={23.4} fontSize={4}>D</text>
        <text x={ox + 1} y={24} fill={palette.accent}>V</text><text x={ox + 3.6} y={25.2} fontSize={4} fill={palette.accent}>GS ↑</text>
      </g>
      <circle className="rpg-device-trace" cx={0} cy={0} r={2.6} fill={palette.glow} stroke={INK} strokeWidth={0.6} style={{ offsetPath: `path('${top}')` }} />
      <path d="M 48 86 L 44 94 L 76 94 L 72 86 Z" fill={shade(palette.secondary, 22)} {...line} />
    </g>
  )
}

/** תנור דיפוזיה (floor): a horizontal diffusion furnace: the heater coils glow around a quartz tube that holds the wafer boat; the cabinet shows 1000 °C. */
const Furnace: FC<ArtProps> = ({ palette }) => {
  const e = P(-0.95, 0.85, 0.66)
  return (
    <g className="rpg-device-furnace">
      <FloorShadow r={1.5} />
      <IsoBox x={-1.05} y={-0.85} w={2.1} d={1.7} h={1.0} fill={palette.primary} />
      <polygon points={faceL(0.85, -0.97, 0.72, 0.28, 0.78)} fill={TOKENS.night} {...line} />
      <g transform={`matrix(1 0.5 0 1 ${e.x + 2} ${e.y})`}>
        <text x={0} y={0} fontSize={6.4} fontWeight={700} fill={palette.glow}>1000°C</text>
      </g>
      <circle cx={P(0.88, 0.85, 0.54).x} cy={P(0.88, 0.85, 0.54).y} r={1.8} fill={palette.accent} {...thin} />
      {/* the barrel, back to front: insulated sections between the glowing heater coils */}
      {([[-0.3, 0.7, 0], [0.0, 0.35, 1], [0.3, 0.3, 0], [0.55, 0.25, 1], [0.7, 0.15, 0]] as [number, number, number][]).map(([g, len, coil]) => (
        <g key={g} className={coil ? 'rpg-device-coils' : undefined}>
          <IsoLyingCylinder axis="gx" gx={g} gy={0} z={1.7} r={0.68} len={len} fill={coil ? palette.accent : shade(palette.primary, 6)} cap={coil ? tint(palette.accent, 22) : tint(palette.primary, 14)} />
        </g>
      ))}
      {/* the quartz tube with the wafer boat, seen end-on */}
      <IsoLyingCylinder axis="gx" gx={1.2} gy={0} z={1.7} r={0.36} len={0.7} fill={TOKENS.glass} cap={see(TOKENS.glass, 20)} />
      <polygon points={ringX(1.2, 0, 1.7, 0.28)} fill={TOKENS.night} {...thin} />
      <polygon points={ringX(1.2, 0, 1.7, 0.2)} fill={mix(TOKENS.metal, palette.glow, 25)} {...thin} />
      <path d={`M ${P(1.2, -0.12, 1.56).x} ${P(1.2, -0.12, 1.56).y} L ${P(1.2, 0.12, 1.56).x} ${P(1.2, 0.12, 1.56).y}`} stroke={TOKENS.paper} strokeWidth={1.2} strokeLinecap="round" opacity={0.7} />
    </g>
  )
}

/** מיקרוסקופ אלקטרונים (SEM) (floor): a vacuum chamber under an electron column (gun, two lenses); its screen builds the image by raster scan, line by line. */
const Sem: FC<ArtProps> = ({ palette }) => {
  const clip = useSvgId('sem')
  const body = palette.primary
  const o = P(-0.88, 0.8, 0.3)
  const dots: [number, number, number][] = [[4, 5, 1.6], [11, 12, 2.2], [19, 6, 1.4], [8, 16, 1.2], [22, 12, 1.8], [16, 3, 1]]
  const col = (z: number, h: number, r: number, f: string) => <IsoCylinder gx={0} gy={-0.1} z={z} r={r} h={h} fill={f} />
  return (
    <g className="rpg-device-sem">
      <FloorShadow r={1.5} />
      <IsoBox x={-1.0} y={-0.8} w={2.0} d={1.6} h={1.5} fill={body} />
      {/* the screen on the chamber's front face */}
      <g transform={`matrix(1 0.5 0 1 ${o.x} ${o.y})`}>
        <rect x={0} y={-22} width={30} height={22} rx={1.5} fill={TOKENS.night} {...line} />
        <defs><clipPath id={clip}><rect x={2} y={-20} width={26} height={18} /></clipPath></defs>
        <g clipPath={`url(#${clip})`}>
          <rect x={2} y={-20} width={26} height={18} fill={mix(TOKENS.night, palette.glow, 25)} />
          {dots.map(([x, y, r], i) => <circle key={i} cx={2 + x} cy={-20 + y} r={r} fill={tint(palette.glow, 45)} />)}
          <path d="M 2 -6 L 10 -9 L 18 -7 L 28 -12" fill="none" stroke={palette.accent} strokeWidth={1.4} />
          <rect className="rpg-device-unscanned" x={2} y={-20} width={26} height={18} fill={TOKENS.night} />
          <rect className="rpg-device-scanline" x={2} y={-20} width={26} height={1.4} fill={palette.glow} />
        </g>
      </g>
      <circle cx={P(0.7, 0.8, 1.15).x} cy={P(0.7, 0.8, 1.15).y} r={2} fill={palette.accent} {...thin} />
      {/* the detector on the side */}
      <IsoLyingCylinder axis="gx" gx={1.25} gy={-0.1} z={0.85} r={0.17} len={0.25} fill={TOKENS.metal} cap={TOKENS.night} />
      {/* the column: lenses and a gun, with an HV cable */}
      {col(1.5, 0.75, 0.42, shade(TOKENS.metal, 8))}
      {col(2.25, 0.1, 0.48, palette.accent)}
      {col(2.35, 0.75, 0.42, shade(TOKENS.metal, 8))}
      {col(3.1, 0.1, 0.48, palette.accent)}
      {col(3.2, 0.55, 0.32, TOKENS.metal)}
      <path d={`M ${P(0, -0.1, 3.75).x} ${P(0, -0.1, 3.75).y - 2} q 9 -12 16 -2 q 6 10 -2 20`} fill="none" stroke={INK} strokeWidth={3.8} strokeLinecap="round" />
      <path d={`M ${P(0, -0.1, 3.75).x} ${P(0, -0.1, 3.75).y - 2} q 9 -12 16 -2 q 6 10 -2 20`} fill="none" stroke={palette.accent} strokeWidth={1.6} strokeLinecap="round" />
    </g>
  )
}

/** גביש סיליקון (Ingot) (floor): a single-crystal silicon boule on two cradles: shoulder and seed end at the back, the orientation flat along its side; a glint travels along it. */
const Ingot: FC<ArtProps> = ({ palette }) => {
  const clip = useSvgId('ingot')
  const z0 = 0.74, r = 0.36
  const body = isoLyingCylinder('gx', 0.95, 0, z0, r, 1.6)
  const at = (gx: number, th: number) => P(gx, r * Math.cos(th), z0 + r * Math.sin(th))
  const flat = pts(at(0.9, 0.3), at(-0.6, 0.3), at(-0.6, 0.78), at(0.9, 0.78))
  const glint = pts(at(0.95, 1.0), at(0.7, 1.0), at(0.4, 0.1), at(0.65, 0.1))
  /** A cone along gx between two rings (radii r0 at gx g0 and r1 at g1): the hull of both rings. */
  const cone = (g0: number, r0: number, g1: number, r1: number, fill: string) => {
    const ring = (g: number, rr: number) => Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * 2 * Math.PI; return P(g, rr * Math.cos(a), z0 + rr * Math.sin(a)) })
    const all = [...ring(g0, r0), ...ring(g1, r1)].sort((p, q) => p.x - q.x || p.y - q.y)
    const cross = (o: typeof all[0], a: typeof all[0], b: typeof all[0]) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x)
    const half = (list: typeof all) => { const h: typeof all = []; for (const q of list) { while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q) } h.pop(); return h }
    const hull = [...half(all), ...half([...all].reverse())]
    return <g><polygon points={pts(...hull)} fill={fill} {...line} /><polygon points={pts(...ring(g0, r0))} fill={tint(fill, 22)} {...thin} /></g>
  }
  return (
    <g className="rpg-device-ingot">
      <FloorShadow r={1.5} />
      {[0.45, -0.4].map(x => <IsoBox key={x} x={x} y={-0.55} w={0.28} d={1.1} h={0.36} fill={palette.secondary} />)}
      {/* the seed end: a thin neck, then the conical shoulder widening to the body */}
      <IsoLyingCylinder axis="gx" gx={-1.05} gy={0} z={z0} r={0.09} len={0.2} fill={shade(TOKENS.metal, 15)} />
      {cone(-1.05, 0.1, -0.65, r, shade(TOKENS.metal, 8))}
      <IsoLyingCylinder axis="gx" gx={0.95} gy={0} z={z0} r={r} len={1.6} fill={TOKENS.metal} cap={tint(TOKENS.metal, 25)} />
      <polygon points={flat} fill={tint(TOKENS.metal, 38)} {...thin} />
      <defs><clipPath id={clip}><polygon points={body.body} /></clipPath></defs>
      <g clipPath={`url(#${clip})`}>
        <polygon className="rpg-device-glint" points={glint} fill={tint(palette.glow, 62)} opacity={0.85} />
      </g>
      {/* the tapered tail: the body narrows to a blunt point */}
      {cone(1.25, 0.1, 0.95, r, TOKENS.metal)}
    </g>
  )
}

/** קריוסטט (floor): a cylindrical cryostat on legs: the cold head on top, a window port, frost on the lower shell; boil-off vapour curls out of the vent. */
const Cryostat: FC<ArtProps> = ({ palette }) => {
  const shell = TOKENS.metal
  const g = P(0.57, 0.57, 1.0)
  const vent = P(0.55, -0.25, 3.45)
  const legs = [P(-0.7, 0.4, 0.5), P(0.7, 0.5, 0.5), P(0, -0.75, 0.5)]
  const feet = [P(-0.85, 0.5, 0), P(0.85, 0.6, 0), P(0, -0.95, 0)]
  const frost = [[-0.4, 0.68, 0.75], [0.1, 0.8, 0.62], [0.45, 0.66, 0.85], [-0.7, 0.4, 0.95], [0.75, 0.3, 0.7]] as const
  return (
    <g className="rpg-device-cryo">
      <FloorShadow r={1.3} />
      {legs.map((l, i) => <g key={i}><line x1={l.x} y1={l.y} x2={feet[i].x} y2={feet[i].y} stroke={INK} strokeWidth={4.6} strokeLinecap="round" /><line x1={l.x} y1={l.y} x2={feet[i].x} y2={feet[i].y} stroke={palette.secondary} strokeWidth={2.4} strokeLinecap="round" /></g>)}
      <IsoCylinder r={0.88} z={0.5} h={0.12} fill={palette.secondary} />
      <IsoCylinder r={0.8} z={0.62} h={2.0} fill={shell} top={tint(shell, 8)} />
      <IsoCylinder r={0.88} z={1.55} h={0.1} fill={palette.secondary} />
      <IsoCylinder r={0.88} z={2.62} h={0.14} fill={palette.secondary} top={tint(palette.secondary, 10)} />
      {frost.map(([x, y, z], i) => { const p = P(x, y, z); return <ellipse key={i} cx={p.x} cy={p.y} rx={3.2 - (i % 2)} ry={1.8} fill={TOKENS.paper} opacity={0.7} /> })}
      {/* the window port and a pressure gauge */}
      <IsoLyingCylinder axis="gy" gx={-0.25} gy={1.15} z={1.95} r={0.27} len={0.4} fill={shade(shell, 10)} cap={TOKENS.glass} />
      <circle cx={g.x} cy={g.y} r={4.2} fill={TOKENS.paper} {...line} />
      <line x1={g.x} y1={g.y} x2={g.x + 2.6} y2={g.y - 2.2} stroke={palette.accent} strokeWidth={1.2} strokeLinecap="round" />
      {/* the cold head on top and the vent */}
      <IsoCylinder r={0.32} z={2.76} h={0.7} fill={palette.primary} top={tint(palette.primary, 10)} />
      <IsoCylinder r={0.2} z={3.46} h={0.35} fill={shade(palette.primary, 14)} />
      <IsoCylinder gx={0.55} gy={-0.25} r={0.1} z={2.76} h={0.7} fill={TOKENS.metal} />
      <g className="rpg-device-mist" fill={TOKENS.paper}>
        {[0, 1, 2].map(i => <circle key={i} cx={vent.x + (i - 1) * 2.4} cy={vent.y - 1} r={3 + i * 0.5} style={{ animationDelay: `${-i * 1.1}s` }} />)}
      </g>
    </g>
  )
}

const art: ClassArt = {
  Background,
  Companion,
  items: {
    'device.band-diagram': BandDiagram,
    'device.iv-curve': IvCurve,
    'device.furnace': Furnace,
    'device.sem': Sem,
    'device.ingot': Ingot,
    'device.cryostat': Cryostat,
  },
}
export default art
