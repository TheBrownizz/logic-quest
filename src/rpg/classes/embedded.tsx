import type { FC } from 'react'
import { FloorShadow, IsoBox, IsoCylinder, OnWall, line } from '../art/kit'
import { INK, STROKE, TOKENS, WALL_H, WALL_W, isoEllipse, mix, project, pts, roomPt, shade, tint, useSvgId } from '../art/iso'
import type { ArtProps, ClassArt, CompanionProps } from '../types'
import './embedded.css'

/**
 * מערכות משובצות (Embedded): a hardware lab. The walls are a pegboard of tools and a PCB's routing; the floor is an
 * ESD mat. The companion is a cat whose body is a CPU package. Follows theorist.tsx for grid, stroke and tokens.
 */

const P = (gx: number, gy: number, gz = 0) => project(gx, gy, gz)
const thin = { stroke: INK, strokeWidth: STROKE / 2, strokeLinejoin: 'round', strokeLinecap: 'round' } as const
const f1 = (n: number) => Math.round(n * 10) / 10
/** Origin of flat art drawn on a box's left face (its horizontal axis runs along gx, 1 px per 0.5 px down): the top-left corner. */
const faceL = (gx: number, gy: number, gz: number) => { const p = P(gx, gy, gz); return `matrix(1 0.5 0 1 ${f1(p.x)} ${f1(p.y)})` }

// ---------------------------------------------------------------- background

/** A pegboard with hung tools (left wall), a wall of PCB routing with a signal pulse (right wall), and an ESD mat on the floor. */
const Background: FC<ArtProps> = ({ palette }) => {
  const board = shade(palette.primary, 14)
  const hole = shade(palette.primary, 52)
  const copper = tint(palette.primary, 26)
  const holes: [number, number][] = []
  for (let y = 12; y < WALL_H - 6; y += 12) for (let x = 8; x < WALL_W - 4; x += 12) holes.push([x, y])
  const mat = (a: number, b: number) => roomPt(a, b)
  const matPts = pts(mat(2.6, 2.8), mat(11.6, 2.8), mat(11.6, 11.6), mat(2.6, 11.6))
  const inner = pts(mat(2.9, 3.1), mat(11.3, 3.1), mat(11.3, 11.3), mat(2.9, 11.3))
  const trace = 'M 0 128 H 30 L 42 116 H 62 M 0 100 H 22 L 34 88 H 52 L 60 80 M 150 130 H 170 L 182 118 H 192 M 150 66 H 168 L 180 78 H 192 M 8 60 H 24 L 36 48 H 56 M 140 24 H 160 L 172 36 H 192 M 20 150 H 70 M 120 146 H 192'
  const pulse = 'M 0 128 H 30 L 42 116 H 62'
  const pads: [number, number][] = [[62, 116], [60, 80], [56, 48], [182, 118], [192, 78], [70, 150], [160, 24]]
  return (
    <g className="rpg-embedded-bg">
      {/* the ESD mat: dark rubber, a yellow edge, grounding snaps */}
      <polygon points={matPts} fill={shade(palette.secondary, 30)} {...line} />
      <polygon points={inner} fill="none" stroke={palette.accent} strokeWidth={STROKE / 2} strokeDasharray="5 3" />
      <g stroke={shade(palette.secondary, 46)} strokeWidth={STROKE / 2}>
        {Array.from({ length: 8 }, (_, k) => {
          const a = mat(3.1 + k * 1.05, 3.1), b = mat(3.1 + k * 1.05, 11.3), c = mat(3.1, 3.1 + k * 1.05), d = mat(11.3, 3.1 + k * 1.05)
          return <g key={k}><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} /><line x1={c.x} y1={c.y} x2={d.x} y2={d.y} /></g>
        })}
      </g>
      {[mat(11.3, 11.0), mat(3.0, 11.0)].map((q, i) => <g key={i}><ellipse cx={q.x} cy={q.y} rx={4.5} ry={2.4} fill={palette.accent} {...thin} /><ellipse cx={q.x} cy={q.y - 0.8} rx={2} ry={1} fill={tint(palette.accent, 40)} /></g>)}
      <OnWall side="left">
        <rect x={0} y={0} width={WALL_W} height={WALL_H} fill={board} />
        <g fill={hole}>{holes.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={1.1} />)}</g>
        {/* tools on hooks (outline silhouettes), in the free part of the wall near the front corner */}
        <g {...thin} strokeWidth={STROKE}>
          <g fill={palette.accent}>
            {/* flush cutters */}
            <path d="M 20 24 L 24 52 L 20 62 L 16 52 Z" />
            <path d="M 28 24 L 24 52 L 28 62 L 32 52 Z" />
          </g>
          <circle cx={24} cy={22} r={2} fill={TOKENS.metal} />
          {/* tweezers */}
          <path d="M 44 22 L 49 70 L 52 70 L 47 22 Z" fill={TOKENS.metal} />
          <path d="M 48 22 L 54 66 L 56 66 L 52 22 Z" fill={shade(TOKENS.metal, 20)} />
          {/* a screwdriver */}
          <rect x={60} y={24} width={7} height={22} rx={3} fill={palette.glow} />
          <rect x={62.5} y={46} width={2} height={20} fill={TOKENS.metal} />
        </g>
        {/* a shelf board on two brackets */}
        <rect x={4} y={92} width={66} height={5} fill={palette.secondary} {...line} />
        <g {...thin} fill={TOKENS.metal}>
          <rect x={7} y={97} width={4} height={8} /><rect x={62} y={97} width={4} height={8} />
        </g>
        {/* a spool of solder and a roll of tape on the shelf */}
        <g {...thin}>
          <rect x={14} y={78} width={12} height={14} rx={1.5} fill={tint(TOKENS.metal, 20)} />
          <rect x={12} y={78} width={2.5} height={14} fill={TOKENS.metal} /><rect x={25.5} y={78} width={2.5} height={14} fill={TOKENS.metal} />
          <rect x={40} y={80} width={14} height={12} rx={2} fill={palette.accent} />
          <ellipse cx={47} cy={86} rx={3.2} ry={3} fill={board} />
        </g>
      </OnWall>
      <OnWall side="right">
        <rect x={0} y={0} width={WALL_W} height={WALL_H} fill={shade(palette.primary, 4)} />
        {/* the routing of a board, enlarged onto the wall */}
        <g fill="none" stroke={copper} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" opacity={0.55}>
          <path d={trace} />
        </g>
        <g fill="none" stroke={shade(palette.primary, 40)} strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" opacity={0.7}>
          <path d={trace} />
        </g>
        {pads.map(([x, y]) => <g key={`${x}-${y}`}><circle cx={x} cy={y} r={4.2} fill={copper} opacity={0.7} /><circle cx={x} cy={y} r={1.6} fill={shade(palette.primary, 45)} /></g>)}
        <path className="rpg-embedded-pulse" d={pulse} pathLength={100} fill="none" stroke={palette.glow} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        <text x={16} y={16} fontSize={7} fontWeight={700} fill={tint(palette.primary, 40)} opacity={0.8}>GND</text>
        <text x={160} y={150} fontSize={7} fontWeight={700} fill={tint(palette.primary, 40)} opacity={0.8}>3V3</text>
      </OnWall>
    </g>
  )
}

// ---------------------------------------------------------------- companion

/** חתול־מעבד: a cat whose body is a CPU package (pins down its sides, a die window on its chest). Blinks and swishes its tail; ears and head react; hops with sparks when celebrating. */
const Companion: FC<CompanionProps> = ({ palette, mood }) => {
  const fur = palette.secondary
  const light = tint(fur, 30)
  const gold = palette.accent
  return (
    <g className={`rpg-embedded-cat is-${mood}`}>
      <FloorShadow r={0.75} />
      <g className="rpg-embedded-cat-hop">
        <g fill={palette.glow} className="rpg-embedded-cat-sparks">
          {[[20, 34], [100, 28], [14, 70], [106, 62]].map(([x, y], i) => <path key={i} d={`M ${x} ${y - 6} L ${x + 1.6} ${y - 1.6} L ${x + 6} ${y} L ${x + 1.6} ${y + 1.6} L ${x} ${y + 6} L ${x - 1.6} ${y + 1.6} L ${x - 6} ${y} L ${x - 1.6} ${y - 1.6} Z`} />)}
        </g>
        {/* the tail is a trace that ends in a via */}
        <g className="rpg-embedded-cat-tail">
          <path d="M 76 94 C 100 96 106 74 96 58" fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" />
          <path d="M 76 94 C 100 96 106 74 96 58" fill="none" stroke={fur} strokeWidth={5} strokeLinecap="round" />
          <circle cx={96} cy={57} r={3.6} fill={gold} {...thin} />
          <circle cx={96} cy={57} r={1.2} fill={INK} />
        </g>
        {/* QFP pins */}
        <g fill={gold} {...thin}>
          {Array.from({ length: 6 }, (_, k) => <g key={k}><rect x={34.5} y={64 + k * 5.6} width={5.5} height={3} rx={0.6} /><rect x={80} y={64 + k * 5.6} width={5.5} height={3} rx={0.6} /></g>)}
        </g>
        <rect x={40} y={58} width={40} height={40} rx={8} fill={fur} {...line} />
        <rect x={49} y={70} width={22} height={22} rx={3} fill={palette.primary} {...line} />
        <g fill="none" stroke={palette.glow} strokeWidth={1}>
          <path d="M 49 76 H 55 V 81 H 60 M 49 86 H 56 M 71 75 H 65 V 80 M 71 86 H 64 V 90" />
        </g>
        <rect x={56} y={77} width={8} height={8} rx={1} fill={tint(palette.primary, 35)} {...thin} />
        <circle cx={60} cy={81} r={1.4} fill={palette.glow} />
        <ellipse cx={49} cy={99} rx={7.5} ry={4} fill={light} {...line} />
        <ellipse cx={71} cy={99} rx={7.5} ry={4} fill={light} {...line} />
        <g className="rpg-embedded-cat-head">
          <path d="M 39 38 L 42 15 L 55 29 Z" fill={fur} {...line} />
          <path d="M 81 38 L 78 15 L 65 29 Z" fill={fur} {...line} />
          <path className="rpg-embedded-cat-ear" d="M 43 32 L 44.5 21 L 51 29 Z" fill={gold} />
          <path className="rpg-embedded-cat-ear" d="M 77 32 L 75.5 21 L 69 29 Z" fill={gold} />
          <ellipse cx={60} cy={44} rx={22.5} ry={17.5} fill={fur} {...line} />
          <rect x={55.5} y={29.5} width={9} height={6} rx={1.2} fill={palette.primary} {...thin} />
          <circle cx={60} cy={32.5} r={1.4} fill={palette.glow} />
          <ellipse cx={51} cy={44} rx={5.6} ry={6} fill={palette.glow} {...thin} />
          <ellipse cx={69} cy={44} rx={5.6} ry={6} fill={palette.glow} {...thin} />
          <rect x={50} y={39.5} width={2} height={9} rx={1} fill={INK} />
          <rect x={68} y={39.5} width={2} height={9} rx={1} fill={INK} />
          <circle cx={53} cy={41.5} r={1} fill={TOKENS.paper} /><circle cx={71} cy={41.5} r={1} fill={TOKENS.paper} />
          <g className="rpg-embedded-cat-lids" fill={fur}>
            <ellipse cx={51} cy={44} rx={6.4} ry={6.8} /><ellipse cx={69} cy={44} rx={6.4} ry={6.8} />
          </g>
          <path d="M 57.5 51 L 62.5 51 L 60 54 Z" fill={gold} {...thin} />
          <path d="M 60 54 q -2 3 -5 1.5 M 60 54 q 2 3 5 1.5" fill="none" {...thin} />
          {/* whiskers are traces that end in pads */}
          <g fill="none" stroke={gold} strokeWidth={1}>
            <path d="M 40 50 H 31 L 27 46 M 40 54 H 30 L 27 58" /><path d="M 80 50 H 89 L 93 46 M 80 54 H 90 L 93 58" />
          </g>
          <g fill={gold}>{[[27, 46], [27, 58], [93, 46], [93, 58]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={1.5} />)}</g>
        </g>
      </g>
    </g>
  )
}

// ---------------------------------------------------------------- items

/** פוסטר Pinout (left wall): the ATtiny85, 8-pin DIP, with its real pin names; a lit pad walks the pins in order 1 to 8 (counter-clockwise from the notch). */
const PinoutPoster: FC<ArtProps> = ({ palette }) => {
  const paper = TOKENS.paper
  const ys = [40, 53, 66, 79]
  const left = ['PB5/RST', 'PB3', 'PB4', 'GND']
  const right = ['VCC', 'PB2/SCK', 'PB1/MISO', 'PB0/MOSI']
  const stub = (name: string) => name === 'VCC' ? palette.accent : name === 'GND' ? TOKENS.night : TOKENS.metal
  const order: { x: number; y: number }[] = [...ys.map(y => ({ x: 36, y })), ...[...ys].reverse().map(y => ({ x: 78, y }))]
  return (
    <g className="rpg-embedded-pinout">
      <rect x={6} y={10} width={108} height={86} rx={2} fill={paper} {...line} />
      <rect x={6} y={10} width={108} height={14} fill={palette.primary} {...line} />
      <text x={60} y={20.5} textAnchor="middle" fontSize={9} fontWeight={700} fill={palette.glow}>ATtiny85</text>
      {left.map((n, i) => (
        <g key={n}>
          <rect x={36} y={ys[i] - 2.8} width={6} height={5.6} fill={stub(n)} {...thin} />
          <text x={33.5} y={ys[i] + 2} textAnchor="end" fontSize={5.6} fill={INK}>{n}</text>
          <text x={44.5} y={ys[i] + 1.8} fontSize={4.4} fill={TOKENS.paper}>{i + 1}</text>
        </g>
      ))}
      {right.map((n, i) => (
        <g key={n}>
          <rect x={78} y={ys[i] - 2.8} width={6} height={5.6} fill={stub(n)} {...thin} />
          <text x={86.5} y={ys[i] + 2} fontSize={5.6} fill={INK}>{n}</text>
          <text x={75.5} y={ys[i] + 1.8} textAnchor="end" fontSize={4.4} fill={TOKENS.paper}>{8 - i}</text>
        </g>
      ))}
      <rect x={42} y={30} width={36} height={58} rx={2} fill={TOKENS.night} {...line} />
      <path d="M 54 30 A 6 6 0 0 0 66 30" fill={shade(TOKENS.night, 30)} {...thin} />
      <circle cx={47} cy={35.5} r={1.5} fill={shade(TOKENS.metal, 10)} />
      <text x={61} y={62} textAnchor="middle" fontSize={6.4} fontWeight={700} fill={palette.glow} transform="rotate(-90 61 62)">ATTINY85</text>
      <g fill={palette.glow}>
        {order.map((o, i) => <rect key={i} className="rpg-embedded-pinlit" x={o.x - 1} y={o.y - 3.6} width={8} height={7.2} rx={1.2} opacity={0} style={{ animationDelay: `${i}s` }} />)}
      </g>
      <text x={60} y={93} textAnchor="middle" fontSize={4.6} fill={shade(paper, 45)}>8-PIN DIP · TOP VIEW</text>
    </g>
  )
}

/** צג Logic Analyzer (right wall): CS, CLK, MOSI and MISO of a real SPI read (JEDEC ID, command 0x9F; the flash answers 0xEF, Winbond), decoded below. The capture sweeps in from the left. */
const LogicAnalyzer: FC<ArtProps> = ({ palette }) => {
  const screen = mix(TOKENS.night, palette.primary, 14)
  const x0 = 34, sb = 38, bw = 7.5, x1 = 102
  const rows = [27, 38, 49, 60]
  const hi = (c: number) => c - 3, lo = (c: number) => c + 3
  const csPath = `M ${x0} ${hi(rows[0])} H ${sb - 1} V ${lo(rows[0])} H ${sb + 8 * bw + 1} V ${hi(rows[0])} H ${x1}`
  let clk = `M ${x0} ${lo(rows[1])}`
  for (let i = 0; i < 8; i++) clk += ` H ${sb + i * bw + bw / 2} V ${hi(rows[1])} H ${sb + (i + 1) * bw} V ${lo(rows[1])}`
  clk += ` H ${x1}`
  const data = (bits: string, c: number) => {
    let d = `M ${x0} ${lo(c)}`, cur = lo(c)
    for (let i = 0; i < 8; i++) {
      const y = bits[i] === '1' ? hi(c) : lo(c), x = sb + i * bw
      d += ` H ${x}${y !== cur ? ` V ${y}` : ''}`; cur = y
    }
    return `${d} H ${sb + 8 * bw}${cur !== lo(c) ? ` V ${lo(c)}` : ''} H ${x1}`
  }
  const names = ['CS', 'CLK', 'MOSI', 'MISO']
  const colours = [palette.accent, palette.glow, TOKENS.paper, TOKENS.glass]
  const w = 8 * bw
  const paths = [csPath, clk, data('10011111', rows[2]), data('11101111', rows[3])]
  const dec = 72
  return (
    <g className="rpg-embedded-la">
      <rect x={6} y={14} width={108} height={80} rx={4} fill={shade(TOKENS.metal, 28)} {...line} />
      <rect x={11} y={19} width={98} height={62} rx={2} fill={screen} {...line} />
      <g stroke={tint(screen, 22)} strokeWidth={0.4} opacity={0.5}>{[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => <line key={k} x1={x0 + k * 7.5} y1={21} x2={x0 + k * 7.5} y2={79} />)}</g>
      {names.map((n, i) => <text key={n} x={14} y={rows[i] + 1.8} fontSize={5} fill={colours[i]}>{n}</text>)}
      {paths.map((d, i) => <path key={i} d={d} fill="none" stroke={colours[i]} strokeWidth={1.2} strokeLinejoin="round" />)}
      <text x={14} y={dec + 2} fontSize={5} fill={tint(palette.primary, 50)}>SPI</text>
      <path d={`M ${sb} ${dec} l 2 -3.4 H ${sb + w - 2} l 2 3.4 l -2 3.4 H ${sb + 2} Z`} fill={mix(screen, palette.accent, 30)} stroke={palette.accent} strokeWidth={0.8} />
      <text x={sb + w / 2} y={dec + 1.9} textAnchor="middle" fontSize={4.6} fill={TOKENS.paper}>W 9F · R EF</text>
      <g className="rpg-embedded-la-cover" opacity={0}>
        <rect x={x0 - 0.5} y={21} width={x1 - x0 + 1} height={58} fill={screen} />
      </g>
      <line className="rpg-embedded-la-cursor" x1={x0} y1={21} x2={x0} y2={79} stroke={palette.glow} strokeWidth={1} opacity={0} />
      {/* the front: knobs and a status LED */}
      <g {...thin}>
        <circle cx={20} cy={88} r={3} fill={shade(TOKENS.metal, 10)} /><circle cx={30} cy={88} r={3} fill={shade(TOKENS.metal, 10)} />
        <rect x={86} y={85.5} width={20} height={5} rx={1} fill={TOKENS.night} />
      </g>
      <circle cx={92} cy={88} r={1.3} fill={palette.glow} />
    </g>
  )
}

/** Cartesian helper for the scope screen: a sine of `n` periods across u 3..25 in the left-face coordinates. */
const sine = (n: number, c: number, a: number) => Array.from({ length: 45 }, (_, k) => {
  const t = k / 44
  return `${k ? 'L' : 'M'} ${f1(3 + 22 * t)} ${f1(c - a * Math.sin(t * n * 2 * Math.PI))}`
}).join(' ')

/** אוסצילוסקופ (floor): a bench scope on a lab cart; the beam sweeps a sine across its graticule, left to right, over and over. */
const Oscilloscope: FC<ArtProps> = ({ palette }) => {
  const body = mix(TOKENS.metal, palette.primary, 22)
  const w = 2.4, d = 1.2, x = -1.2, y = -0.6, z0 = 1.1, h = 1.5
  const o = faceL(x, y + d, z0 + h)
  const screen = mix(TOKENS.night, palette.primary, 14)
  return (
    <g className="rpg-embedded-scope">
      <FloorShadow r={1.4} />
      {[[-1.1, -0.65], [0.98, -0.65], [-1.1, 0.5], [0.98, 0.5]].map(([lx, ly]) => <IsoBox key={`${lx}${ly}`} x={lx} y={ly} w={0.14} d={0.14} h={1.1} fill={TOKENS.metal} />)}
      <IsoBox x={-1.18} y={-0.7} z={0.35} w={2.36} d={1.4} h={0.07} fill={shade(palette.secondary, 12)} />
      <IsoBox x={-1.3} y={-0.8} z={1.0} w={2.6} d={1.6} h={0.1} fill={palette.secondary} top={tint(palette.secondary, 12)} />
      <IsoBox x={x} y={y} z={z0} w={w} d={d} h={h} fill={body} />
      {/* a carrying handle on the top */}
      <IsoBox x={-0.8} y={-0.15} z={z0 + h} w={1.6} d={0.2} h={0.16} fill={shade(TOKENS.metal, 24)} />
      <g transform={o}>
        <rect x={1.5} y={1.5} width={26.5} height={24} rx={1.5} fill={shade(body, 34)} {...thin} />
        <rect x={3} y={3} width={22} height={19} rx={1} fill={screen} {...thin} />
        <g stroke={tint(screen, 26)} strokeWidth={0.35}>
          {[1, 2, 3, 4, 5, 6, 7].map(k => <line key={`v${k}`} x1={3 + k * 2.75} y1={3} x2={3 + k * 2.75} y2={22} />)}
          {[1, 2, 3, 4, 5].map(k => <line key={`h${k}`} x1={3} y1={3 + k * 3.17} x2={25} y2={3 + k * 3.17} />)}
          <line x1={3} y1={12.5} x2={25} y2={12.5} strokeWidth={0.6} /><line x1={14} y1={3} x2={14} y2={22} strokeWidth={0.6} />
        </g>
        <path className="rpg-embedded-trace" d={sine(2, 12.5, 6)} pathLength={100} fill="none" stroke={palette.glow} strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" />
        <g {...thin}>
          <circle cx={32.5} cy={7} r={2.8} fill={palette.accent} /><circle cx={32.5} cy={15.5} r={2.8} fill={shade(TOKENS.metal, 10)} />
          <path d="M 32.5 4.8 V 7 M 32.5 13.3 V 15.5" />
          <circle cx={8} cy={27} r={2.1} fill={TOKENS.metal} /><circle cx={16} cy={27} r={2.1} fill={TOKENS.metal} />
          <rect x={25} y={25.5} width={4} height={2.6} rx={0.6} fill={palette.glow} /><rect x={31} y={22.5} width={4} height={2.6} rx={0.6} fill={shade(TOKENS.metal, 22)} />
        </g>
        <circle cx={8} cy={27} r={0.8} fill={INK} /><circle cx={16} cy={27} r={0.8} fill={INK} />
      </g>
    </g>
  )
}

/** תחנת הלחמה (floor): a temperature-controlled station, the iron resting in its spring holder, a sponge and a reel of solder. Flux fumes rise from the hot tip. */
const SolderStation: FC<ArtProps> = ({ palette }) => {
  const body = palette.secondary
  const tipP = P(-1.0, 0.5, 0.66), neck = P(-0.45, 0.5, 0.64), end = P(0.3, 0.5, 0.56)
  const tip = { x: tipP.x, y: tipP.y }
  const cab = `M ${end.x} ${end.y} C ${end.x + 10} ${end.y + 12} ${P(0.5, 0.3, 0.2).x + 8} ${P(0.5, 0.3, 0.2).y + 6} ${P(0.6, 0.1, 0.3).x} ${P(0.6, 0.1, 0.3).y}`
  const post = P(-0.75, 0.5, 0)
  return (
    <g className="rpg-embedded-solder">
      <FloorShadow r={1.3} />
      <IsoBox x={-0.3} y={-0.9} w={1.5} d={1.0} h={0.9} fill={mix(body, TOKENS.metal, 18)} />
      <g transform={faceL(-0.3, 0.1, 0.9)}>
        <rect x={2.5} y={3} width={13} height={9} rx={1.2} fill={TOKENS.night} {...thin} />
        <text x={9} y={10} textAnchor="middle" fontSize={6.4} fontWeight={700} fill={palette.accent}>350</text>
        <circle cx={20.5} cy={7.5} r={3.4} fill={shade(TOKENS.metal, 10)} {...thin} /><line x1={20.5} y1={7.5} x2={22.5} y2={5} {...thin} />
        <circle cx={5} cy={15.5} r={1.1} fill={palette.accent} />
      </g>
      {/* the holder: a base plate, a post and a spring that cradles the iron */}
      <IsoBox x={-1.3} y={0.1} w={1.0} d={0.8} h={0.14} fill={shade(TOKENS.metal, 18)} />
      <rect x={post.x - 1.6} y={P(-0.75, 0.5, 0.7).y} width={3.2} height={post.y - P(-0.75, 0.5, 0.7).y - 3} fill={shade(TOKENS.metal, 28)} {...thin} />
      <g fill="none" stroke={TOKENS.metal} strokeWidth={1.4}>
        {Array.from({ length: 4 }, (_, k) => <path key={k} d={`M ${post.x - 5} ${P(-0.75, 0.5, 0.2).y - k * 3.6} q 5 3 10 0`} />)}
      </g>
      {/* the iron lies in the holder: tip, shaft, grip and its cable */}
      <path d={cab} fill="none" stroke={INK} strokeWidth={3.4} strokeLinecap="round" />
      <path d={cab} fill="none" stroke={tint(TOKENS.night, 30)} strokeWidth={1.8} strokeLinecap="round" />
      <line x1={tipP.x} y1={tipP.y} x2={neck.x} y2={neck.y} stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <line x1={tipP.x} y1={tipP.y} x2={neck.x} y2={neck.y} stroke={TOKENS.metal} strokeWidth={2} strokeLinecap="round" />
      <line x1={neck.x} y1={neck.y} x2={end.x} y2={end.y} stroke={INK} strokeWidth={7} strokeLinecap="round" />
      <line x1={neck.x} y1={neck.y} x2={end.x} y2={end.y} stroke={palette.accent} strokeWidth={4.6} strokeLinecap="round" />
      <line x1={neck.x + 4} y1={neck.y - 1} x2={end.x - 6} y2={end.y - 3} stroke={tint(palette.accent, 40)} strokeWidth={1.2} strokeLinecap="round" />
      <circle cx={tipP.x} cy={tipP.y} r={2} fill={palette.glow} />
      {/* fumes */}
      <g className="rpg-embedded-fume" fill="none" stroke={mix(TOKENS.paper, 'transparent', 35)} strokeWidth={1.6} strokeLinecap="round">
        <path d={`M ${tip.x} ${tip.y - 3} q -4 -5 0 -9 q 4 -4 0 -9`} />
        <path d={`M ${tip.x + 3} ${tip.y - 4} q 4 -5 0 -8 q -4 -4 0 -8`} />
      </g>
      {/* the sponge tray and the solder reel */}
      <IsoBox x={-0.15} y={0.75} w={0.8} d={0.5} h={0.12} fill={shade(TOKENS.metal, 18)} />
      <IsoBox x={-0.07} y={0.82} z={0.12} w={0.64} d={0.36} h={0.1} fill={mix(palette.accent, TOKENS.paper, 35)} />
      <IsoCylinder gx={1.05} gy={0.9} r={0.4} h={0.1} fill={shade(TOKENS.metal, 22)} top={TOKENS.metal} />
      <IsoCylinder gx={1.05} gy={0.9} z={0.1} r={0.3} h={0.3} fill={TOKENS.metal} top={tint(TOKENS.metal, 28)} />
      <IsoCylinder gx={1.05} gy={0.9} z={0.4} r={0.4} h={0.1} fill={shade(TOKENS.metal, 22)} top={TOKENS.metal} />
      <ellipse {...isoEllipse(1.05, 0.9, 0.5, 0.12)} fill={shade(TOKENS.metal, 45)} />
    </g>
  )
}

/** לוח פיתוח (floor): a dev board with an MCU, headers, reset button, crystal and four LEDs on a plinth, USB cable out. The LEDs count in binary, slow bit first. */
const DevBoard: FC<ArtProps> = ({ palette }) => {
  const zt = 0.32
  const pcb = tint(palette.primary, 8)
  const header = (y: number) => (
    <g>
      <IsoBox x={-0.95} y={y} z={zt} w={1.9} d={0.16} h={0.1} fill={TOKENS.night} />
      {Array.from({ length: 8 }, (_, k) => { const e = isoEllipse(-0.84 + k * 0.24, y + 0.08, zt + 0.1, 0.05); return <ellipse key={k} {...e} fill={palette.accent} stroke={INK} strokeWidth={0.5} /> })}
    </g>
  )
  const leds = [0, 1, 2, 3]
  const c0 = P(1.2, 0, 0.42), c1 = P(1.6, 0.2, 0.05), c2 = P(1.3, 0.9, 0)
  const cable = `M ${c0.x} ${c0.y} C ${c0.x + 18} ${c0.y + 4} ${c1.x + 10} ${c1.y - 6} ${c2.x} ${c2.y}`
  const pt = (gx: number, gy: number) => `${P(gx, gy, zt).x},${P(gx, gy, zt).y}`
  return (
    <g className="rpg-embedded-board">
      <FloorShadow r={1.5} />
      <IsoBox x={-1.25} y={-0.9} w={2.5} d={1.8} h={0.2} fill={mix(TOKENS.night, palette.secondary, 35)} />
      <IsoBox x={-1.1} y={-0.75} z={0.2} w={2.2} d={1.5} h={0.12} fill={pcb} />
      {/* traces */}
      <g stroke={tint(pcb, 40)} strokeWidth={0.9} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <polyline points={[pt(-0.9, -0.1), pt(-0.55, -0.1), pt(-0.4, 0.05)].join(' ')} />
        <polyline points={[pt(0.55, -0.1), pt(0.9, -0.1)].join(' ')} />
        <polyline points={[pt(-0.5, 0.3), pt(-0.1, 0.3), pt(0.1, 0.4)].join(' ')} />
        <polyline points={[pt(0.5, 0.25), pt(0.9, 0.25)].join(' ')} />
      </g>
      {header(-0.72)}
      {header(0.56)}
      <IsoBox x={-0.35} y={-0.4} z={zt} w={0.8} d={0.8} h={0.12} fill={TOKENS.night} />
      <ellipse {...isoEllipse(-0.25, -0.3, zt + 0.12, 0.06)} fill={TOKENS.metal} />
      <IsoBox x={0.62} y={-0.2} z={zt} w={0.34} d={0.16} h={0.07} fill={TOKENS.metal} />
      <ellipse {...isoEllipse(-0.88, -0.4, zt + 0.1, 0.11)} fill={palette.accent} stroke={INK} strokeWidth={0.8} />
      {/* four LEDs: the lit glow is what blinks */}
      {leds.map(k => {
        const gx = -0.85 + k * 0.3, gy = 0.2
        const e = isoEllipse(gx + 0.07, gy + 0.07, zt + 0.09, 0.08)
        const on = k % 2 === 0
        return (
          <g key={k}>
            <IsoBox x={gx} y={gy} z={zt} w={0.14} d={0.14} h={0.09} fill={mix(palette.glow, TOKENS.night, 62)} />
            <g className={`rpg-embedded-led rpg-embedded-led-${k}`} opacity={on ? 1 : 0.15}>
              <ellipse {...e} rx={e.rx * 2.4} ry={e.ry * 2.4} fill={mix(palette.glow, 'transparent', 62)} />
              <ellipse {...e} fill={palette.glow} />
            </g>
          </g>
        )
      })}
      {/* the USB connector and its cable */}
      <IsoBox x={0.95} y={-0.22} z={zt} w={0.32} d={0.44} h={0.17} fill={TOKENS.metal} />
      <path d={cable} fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <path d={cable} fill="none" stroke={shade(palette.secondary, 20)} strokeWidth={2.2} strokeLinecap="round" />
    </g>
  )
}

/** מדפסת תלת־ממד (floor): a Cartesian printer building a small case. The gantry climbs as the part grows one layer at a time, then the print starts again. */
const Printer: FC<ArtProps> = ({ palette }) => {
  const id = useSvgId('print')
  const frame = mix(palette.secondary, TOKENS.metal, 20)
  const zb = 0.42, ph = 1.1, top = zb + ph
  const part = { x: -0.45, y: 0.0, w: 0.9, d: 0.8 }
  const clipTop = P(part.x, part.y + part.d, top).y - 10, clipBot = P(part.x + part.w, part.y + part.d, zb).y + 6
  const nozzleBase = P(0, 0.4, top)
  const layers = Array.from({ length: 10 }, (_, k) => zb + 0.09 + k * 0.11)
  const lay = (z: number) => `${P(part.x, part.y + part.d, z).x},${P(part.x, part.y + part.d, z).y} ${P(part.x + part.w, part.y + part.d, z).x},${P(part.x + part.w, part.y + part.d, z).y} ${P(part.x + part.w, part.y, z).x},${P(part.x + part.w, part.y, z).y}`
  const gz = top + 0.4
  return (
    <g className="rpg-embedded-printer">
      <FloorShadow r={1.4} />
      <defs><clipPath id={id}><rect className="rpg-embedded-grow" x={0} y={clipTop} width={120} height={clipBot - clipTop} /></clipPath></defs>
      <IsoBox x={-1.2} y={-0.95} w={0.22} d={0.22} h={2.64} fill={frame} />
      <IsoBox x={0.98} y={-0.95} w={0.22} d={0.22} h={2.64} fill={frame} />
      <g className="rpg-embedded-gantry">
        <IsoBox x={-1.2} y={-0.95} z={gz + 0.35} w={2.4} d={0.22} h={0.26} fill={shade(frame, 8)} />
      </g>
      {/* the base with the bed */}
      <IsoBox x={-1.15} y={-0.7} w={2.3} d={1.85} h={zb - 0.1} fill={palette.primary} />
      <g transform={faceL(-1.15, 1.15, zb - 0.1)}>
        <rect x={5} y={2.5} width={12} height={4} rx={1} fill={TOKENS.night} {...thin} />
        <rect x={7} y={3.8} width={5} height={1} fill={palette.glow} />
        <circle cx={26} cy={4.5} r={1.8} fill={palette.accent} {...thin} />
      </g>
      <IsoBox x={-0.95} y={-0.5} z={zb - 0.1} w={1.9} d={1.45} h={0.1} fill={shade(TOKENS.metal, 18)} top={tint(TOKENS.metal, 10)} />
      {/* the part: a small case, its layers drawn on the faces; clipped from the bottom up as it grows */}
      <g clipPath={`url(#${id})`}>
        <IsoBox x={part.x} y={part.y} z={zb} w={part.w} d={part.d} h={ph} fill={mix(palette.accent, TOKENS.paper, 30)} />
        <g stroke={shade(palette.accent, 40)} strokeWidth={0.5} fill="none" opacity={0.8}>
          {layers.map(z => <polyline key={z} points={lay(z)} />)}
        </g>
        <polygon points={`${P(part.x + 0.12, part.y + 0.12, top).x},${P(part.x + 0.12, part.y + 0.12, top).y} ${P(part.x + part.w - 0.12, part.y + 0.12, top).x},${P(part.x + part.w - 0.12, part.y + 0.12, top).y} ${P(part.x + part.w - 0.12, part.y + part.d - 0.12, top).x},${P(part.x + part.w - 0.12, part.y + part.d - 0.12, top).y} ${P(part.x + 0.12, part.y + part.d - 0.12, top).x},${P(part.x + 0.12, part.y + part.d - 0.12, top).y}`} fill={shade(palette.accent, 52)} />
      </g>
      {/* the extruder carriage and the nozzle ride the gantry */}
      <g className="rpg-embedded-gantry">
        <IsoBox x={-0.35} y={-0.75} z={gz + 0.28} w={0.7} d={0.8} h={0.42} fill={palette.secondary} />
        <path d={`M ${nozzleBase.x - 4} ${P(0, 0.4, gz + 0.3).y} L ${nozzleBase.x + 4} ${P(0, 0.4, gz + 0.3).y} L ${nozzleBase.x + 1.2} ${nozzleBase.y + 1} L ${nozzleBase.x - 1.2} ${nozzleBase.y + 1} Z`} fill={palette.accent} {...line} />
        <circle cx={nozzleBase.x} cy={nozzleBase.y + 1.2} r={1.4} fill={palette.glow} />
      </g>
      {/* the frame's top bar carries the filament spool */}
      <IsoBox x={-1.2} y={-0.95} z={2.5} w={2.4} d={0.22} h={0.14} fill={frame} />
      <IsoCylinder gx={0} gy={-0.84} z={2.64} r={0.46} h={0.08} fill={palette.accent} top={tint(palette.accent, 10)} />
      <IsoCylinder gx={0} gy={-0.84} z={2.72} r={0.34} h={0.26} fill={mix(palette.accent, TOKENS.paper, 30)} top={tint(palette.accent, 24)} />
      <IsoCylinder gx={0} gy={-0.84} z={2.98} r={0.46} h={0.08} fill={palette.accent} top={tint(palette.accent, 10)} />
      <ellipse {...isoEllipse(0, -0.84, 3.06, 0.12)} fill={shade(palette.accent, 50)} />
    </g>
  )
}

const art: ClassArt = {
  Background,
  Companion,
  items: {
    'embedded.pinout-poster': PinoutPoster,
    'embedded.logic-analyzer': LogicAnalyzer,
    'embedded.oscilloscope': Oscilloscope,
    'embedded.solder-station': SolderStation,
    'embedded.dev-board': DevBoard,
    'embedded.3d-printer': Printer,
  },
}
export default art
