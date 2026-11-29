import { useId, type FC } from 'react'
import { FloorShadow, IsoBox, IsoCylinder, OnWall, line } from '../art/kit'
import { INK, ROOM_ORIGIN, STROKE, TOKENS, WALL_H, WALL_UNITS, WALL_W, isoEllipse, mix, project, pts, roomPt, shade, tint } from '../art/iso'
import type { ArtProps, ClassArt, CompanionProps } from '../types'
import './theorist.css'

/**
 * חוקר תאורטי (Theorist): an ancient library at the top of a stone tower, with an observatory window. The sample
 * class: every other class follows its grid, stroke and token conventions (src/rpg/art/STYLE.md).
 */

const P = (gx: number, gy: number, gz = 0) => project(gx, gy, gz)
const thin = { stroke: INK, strokeWidth: STROKE / 2, strokeLinejoin: 'round', strokeLinecap: 'round' } as const
const safeId = (id: string) => id.replace(/[^a-zA-Z0-9_-]/g, '')

/** Small night-sky stars that twinkle (their delays differ). */
function Stars({ at, glow }: { at: [number, number, number][]; glow: string }) {
  return (
    <g className="rpg-theorist-stars" fill={glow}>
      {at.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} style={{ animationDelay: `${-i * 0.7}s` }} />)}
    </g>
  )
}

// ---------------------------------------------------------------- background

/** Stone walls with battlements, an arched window on the left wall, the observatory's round window on the right, and a star inlay in the floor. */
const Background: FC<ArtProps> = ({ palette }) => {
  const stone = palette.primary
  const joints = shade(stone, 32)
  const courses = Array.from({ length: WALL_UNITS - 1 }, (_, i) => (i + 1) * (WALL_H / WALL_UNITS))
  const blocks = (side: 'left' | 'right') => (
    <g stroke={joints} strokeWidth={STROKE / 2} strokeLinecap="round">
      {courses.map(y => <line key={y} x1={0} y1={y} x2={WALL_W} y2={y} />)}
      {courses.concat(WALL_H).map((y, row) => Array.from({ length: 6 }, (_, k) => {
        const x = k * 32 + (row % 2 ? 16 : 0) + (side === 'left' ? 4 : 10)
        return x > 2 && x < WALL_W - 2 ? <line key={`${row}-${k}`} x1={x} y1={y - WALL_H / WALL_UNITS} x2={x} y2={y} /> : null
      }))}
    </g>
  )
  const sky = mix(TOKENS.night, stone, 18)
  // battlements on the wall caps, back to front so nearer ones overlap
  const merlonsL = [10.4, 8.0, 5.6, 3.2, 0.8].map(gy => ({ x: -0.45, y: gy, w: 0.45, d: 0.85 }))
  const merlonsR = [0.8, 3.2, 5.6, 8.0, 10.4].map(gx => ({ x: gx, y: -0.45, w: 0.85, d: 0.45 }))
  const star = (r: number, n: number, rot = 0) => Array.from({ length: n * 2 }, (_, i) => {
    const a = rot + (i * Math.PI) / n, rr = i % 2 ? r * 0.3 : r
    return roomPt(7 + Math.cos(a) * rr, 7 + Math.sin(a) * rr, 0)
  })
  const ring = isoEllipse(7, 7, 0, 2.3, ROOM_ORIGIN)
  return (
    <g className="rpg-theorist-bg">
      {/* floor: a brass star inlaid in the boards (under the rug when there is one) */}
      <ellipse {...ring} fill={shade(palette.secondary, 14)} stroke={palette.accent} strokeWidth={STROKE} />
      <ellipse {...ring} rx={ring.rx * 0.86} ry={ring.ry * 0.86} fill="none" stroke={palette.accent} strokeWidth={STROKE / 2} />
      <polygon points={pts(...star(2.0, 4))} fill={palette.accent} {...thin} />
      <polygon points={pts(...star(1.2, 4, Math.PI / 4))} fill={shade(palette.accent, 30)} {...thin} />
      <OnWall side="left">
        {blocks('left')}
        {/* the arched window, toward the front corner */}
        <path d="M 20 112 L 20 52 A 22 22 0 0 1 64 52 L 64 112 Z" fill={tint(stone, 22)} {...line} />
        <path d="M 26 108 L 26 53 A 16 16 0 0 1 58 53 L 58 108 Z" fill={sky} {...line} />
        <Stars glow={palette.glow} at={[[33, 62, 1.3], [48, 56, 1], [40, 76, 1.4], [52, 90, 1], [31, 96, 1.2], [45, 101, 0.9]]} />
        <path d="M 50 70 A 7 7 0 1 1 43 62 A 5.5 5.5 0 1 0 50 70 Z" fill={palette.glow} />
        <line x1={42} y1={53} x2={42} y2={108} {...thin} stroke={shade(stone, 40)} strokeWidth={2} />
        <line x1={26} y1={82} x2={58} y2={82} {...thin} stroke={shade(stone, 40)} strokeWidth={2} />
        <rect x={16} y={110} width={52} height={6} fill={tint(stone, 10)} {...line} />
      </OnWall>
      <OnWall side="right">
        {blocks('right')}
        {/* a pennant with the universal quantifier, over the bookcase */}
        <path d="M 16 14 L 50 14 L 50 50 L 33 42 L 16 50 Z" fill={shade(palette.accent, 35)} {...line} />
        <text x={33} y={34} textAnchor="middle" fontSize={15} fontWeight={700} fill={palette.glow}>∀x</text>
        {/* the observatory: a round window with a ringed planet */}
        <circle cx={160} cy={52} r={27} fill={tint(stone, 22)} {...line} />
        <circle cx={160} cy={52} r={21} fill={sky} {...line} />
        <Stars glow={palette.glow} at={[[148, 40, 1.2], [171, 38, 1], [152, 64, 1], [174, 62, 1.3], [160, 33, 0.9]]} />
        <circle cx={163} cy={52} r={6} fill={palette.accent} {...thin} />
        <ellipse cx={163} cy={52} rx={11} ry={3} fill="none" stroke={palette.glow} strokeWidth={1.2} transform="rotate(-18 163 52)" />
        {[0, 45, 90, 135].map(a => <line key={a} x1={160} y1={25} x2={160} y2={31} {...thin} transform={`rotate(${a} 160 52)`} stroke={shade(stone, 40)} />)}
      </OnWall>
      {merlonsL.map(m => <IsoBox key={`l${m.y}`} origin={ROOM_ORIGIN} x={m.x} y={m.y} z={WALL_UNITS} w={m.w} d={m.d} h={0.7} fill={tint(stone, 10)} />)}
      {merlonsR.map(m => <IsoBox key={`r${m.x}`} origin={ROOM_ORIGIN} x={m.x} y={m.y} z={WALL_UNITS} w={m.w} d={m.d} h={0.7} fill={tint(stone, 10)} />)}
      <IsoBox origin={ROOM_ORIGIN} x={-0.45} y={-0.45} z={WALL_UNITS} w={0.45} d={0.45} h={1.1} fill={tint(stone, 14)} />
    </g>
  )
}

// ---------------------------------------------------------------- companion

/** ינשוף ספרן: an owl in round spectacles with a book under its wing. Blinks and bobs; tilts its head when clicked; flaps when celebrating. */
const Companion: FC<CompanionProps> = ({ palette, mood }) => {
  const feather = palette.secondary
  const belly = tint(feather, 40)
  const eye = palette.glow
  return (
    <g className={`rpg-theorist-owl is-${mood}`}>
      <FloorShadow r={0.75} />
      <g className="rpg-theorist-owl-hop">
        {/* sparkles: shown only while celebrating */}
        <g className="rpg-theorist-owl-sparks" fill={palette.glow}>
          {[[22, 34], [98, 28], [16, 70], [104, 64]].map(([x, y], i) => <path key={i} d={`M ${x} ${y - 6} L ${x + 1.6} ${y - 1.6} L ${x + 6} ${y} L ${x + 1.6} ${y + 1.6} L ${x} ${y + 6} L ${x - 1.6} ${y + 1.6} L ${x - 6} ${y} L ${x - 1.6} ${y - 1.6} Z`} />)}
        </g>
        {/* feet */}
        <g stroke={palette.accent} strokeWidth={2.4} strokeLinecap="round">
          <path d="M 52 97 l -3 4 M 52 97 l 0 5 M 52 97 l 3 4" />
          <path d="M 68 97 l -3 4 M 68 97 l 0 5 M 68 97 l 3 4" />
        </g>
        <g className="rpg-theorist-owl-wing-l"><path d="M 40 62 C 28 70 30 90 44 96 L 48 72 Z" fill={shade(feather, 22)} {...line} /></g>
        <g className="rpg-theorist-owl-wing-r"><path d="M 80 62 C 92 70 90 90 76 96 L 72 72 Z" fill={shade(feather, 22)} {...line} /></g>
        <ellipse cx={60} cy={76} rx={22} ry={24} fill={feather} {...line} />
        <ellipse cx={60} cy={81} rx={14} ry={16} fill={belly} {...thin} />
        <g fill="none" stroke={shade(feather, 30)} strokeWidth={1.2} strokeLinecap="round">
          {[[54, 74], [62, 76], [57, 82], [65, 84], [55, 90], [62, 92]].map(([x, y], i) => <path key={i} d={`M ${x - 2.5} ${y} q 2.5 3 5 0`} />)}
        </g>
        {/* the book under the right wing */}
        <g transform="rotate(-14 80 86)">
          <rect x={72} y={78} width={16} height={20} rx={1.5} fill={palette.primary} {...line} />
          <rect x={86} y={79} width={3} height={18} fill={TOKENS.paper} {...thin} />
          <text x={80} y={92} textAnchor="middle" fontSize={8} fill={palette.glow}>∑</text>
        </g>
        <g className="rpg-theorist-owl-head">
          <path d="M 42 40 L 40 22 L 52 32 Z" fill={shade(feather, 15)} {...line} />
          <path d="M 78 40 L 80 22 L 68 32 Z" fill={shade(feather, 15)} {...line} />
          <ellipse cx={60} cy={46} rx={21} ry={18} fill={feather} {...line} />
          <ellipse cx={51.5} cy={46} rx={9} ry={8.5} fill={belly} {...thin} />
          <ellipse cx={68.5} cy={46} rx={9} ry={8.5} fill={belly} {...thin} />
          <circle cx={51.5} cy={46} r={5.4} fill={eye} {...thin} />
          <circle cx={68.5} cy={46} r={5.4} fill={eye} {...thin} />
          <circle className="rpg-theorist-owl-pupil" cx={52} cy={46.5} r={2.6} fill={INK} />
          <circle className="rpg-theorist-owl-pupil" cx={69} cy={46.5} r={2.6} fill={INK} />
          <circle cx={53} cy={45} r={0.9} fill={TOKENS.paper} />
          <circle cx={70} cy={45} r={0.9} fill={TOKENS.paper} />
          <g className="rpg-theorist-owl-lids" fill={feather}>
            <ellipse cx={51.5} cy={46} rx={6} ry={6} />
            <ellipse cx={68.5} cy={46} rx={6} ry={6} />
          </g>
          {/* spectacles */}
          <g fill="none" stroke={palette.accent} strokeWidth={1.6}>
            <circle cx={51.5} cy={46} r={7.2} />
            <circle cx={68.5} cy={46} r={7.2} />
            <path d="M 58.7 45 q 1.3 -1.6 2.6 0" />
          </g>
          <path d="M 57.5 52 L 62.5 52 L 60 58 Z" fill={palette.accent} {...thin} />
        </g>
      </g>
    </g>
  )
}

// ---------------------------------------------------------------- items

/** לוח גיר עם משוואות (left wall): De Morgan's law and a Venn diagram in chalk; the chalk underlines and ticks it, over and over. */
const Chalkboard: FC<ArtProps> = ({ palette }) => {
  const chalk = TOKENS.paper
  const board = mix(TOKENS.night, palette.primary, 30)
  return (
    <g className="rpg-theorist-chalkboard">
      <rect x={6} y={10} width={108} height={84} rx={3} fill={palette.secondary} {...line} />
      <rect x={13} y={17} width={94} height={68} rx={1.5} fill={board} {...line} />
      <g fill={chalk} opacity={0.92} fontSize={9.5}>
        <text x={19} y={32}>¬(A·B) = ¬A+¬B</text>
        <text x={19} y={47} fontSize={8.5}>x(x+y) = x</text>
      </g>
      {/* the truth table of NAND */}
      <g fill={chalk} opacity={0.85} fontSize={6.5}>
        {['A B f', '0 0 1', '0 1 1', '1 0 1', '1 1 0'].map((r, i) => <text key={r} x={78} y={56 + i * 6.6}>{r}</text>)}
      </g>
      <line x1={76} y1={58.5} x2={100} y2={58.5} stroke={chalk} strokeWidth={0.7} opacity={0.8} />
      <g fill="none" stroke={chalk} strokeWidth={1} opacity={0.85}>
        <circle cx={33} cy={66} r={10} />
        <circle cx={46} cy={66} r={10} />
      </g>
      <path d="M 39.5 58.5 A 10 10 0 0 1 39.5 73.5 A 10 10 0 0 1 39.5 58.5 Z" fill={chalk} opacity={0.5} />
      {/* drawn again and again: an underline and a tick */}
      <path className="rpg-theorist-chalk" d="M 19 36 q 30 3 66 -1 M 72 44 l 3.5 4.5 l 8 -10" fill="none" stroke={palette.glow} strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" pathLength={100} />
      <rect x={4} y={92} width={112} height={6} rx={1} fill={shade(palette.secondary, 25)} {...line} />
      <rect x={20} y={89} width={11} height={3.4} rx={1.5} fill={chalk} {...thin} />
      <rect x={86} y={87} width={16} height={5} rx={1} fill={palette.accent} {...thin} />
    </g>
  )
}

/** אסטרולב (right wall): a brass astrolabe on its ring; the star map (the rete) turns slowly over the plate, like the sky. */
const Astrolabe: FC<ArtProps> = ({ palette }) => {
  const brass = palette.accent
  const cx = 60, cy = 56
  const ticks = Array.from({ length: 36 }, (_, i) => i * 10)
  return (
    <g className="rpg-theorist-astrolabe">
      <circle cx={cx} cy={9} r={5} fill="none" stroke={brass} strokeWidth={2.6} />
      <circle cx={cx} cy={9} r={5} fill="none" {...thin} />
      <path d={`M ${cx - 8} 22 L ${cx - 4} 13 L ${cx + 4} 13 L ${cx + 8} 22 Z`} fill={brass} {...line} />
      <circle cx={cx} cy={cy} r={37} fill={brass} {...line} />
      <circle cx={cx} cy={cy} r={31} fill={shade(brass, 30)} {...thin} />
      <g stroke={shade(brass, 60)} strokeWidth={0.8}>
        {ticks.map(a => <line key={a} x1={cx} y1={cy - 37} x2={cx} y2={cy - (a % 30 === 0 ? 32 : 34.5)} transform={`rotate(${a} ${cx} ${cy})`} />)}
      </g>
      {/* the plate: tropics and the horizon */}
      <g fill="none" stroke={shade(brass, 55)} strokeWidth={0.8}>
        <circle cx={cx} cy={cy} r={9} /><circle cx={cx} cy={cy} r={17} /><circle cx={cx} cy={cy} r={26} />
        <path d={`M ${cx - 26} ${cy + 4} Q ${cx} ${cy - 22} ${cx + 26} ${cy + 4}`} />
        <line x1={cx} y1={cy - 31} x2={cx} y2={cy + 31} /><line x1={cx - 31} y1={cy} x2={cx + 31} y2={cy} />
      </g>
      {/* the rete: an off-centre ecliptic ring and star pointers */}
      <g className="rpg-theorist-rete">
        <circle cx={cx} cy={cy} r={30} fill="none" stroke="none" />
        <circle cx={cx} cy={cy - 7} r={19} fill="none" stroke={tint(brass, 30)} strokeWidth={3} />
        <circle cx={cx} cy={cy - 7} r={19} fill="none" {...thin} />
        <path d={`M ${cx} ${cy - 29} C ${cx + 16} ${cy - 14} ${cx + 16} ${cy + 12} ${cx} ${cy + 27} C ${cx - 16} ${cy + 12} ${cx - 16} ${cy - 14} ${cx} ${cy - 29} Z`} fill="none" stroke={tint(brass, 30)} strokeWidth={2} />
        {[[22, 4], [-24, 8], [8, 24], [-10, -22], [26, -14]].map(([dx, dy], i) => (
          <path key={i} d={`M ${cx + dx * 0.55} ${cy + dy * 0.55} L ${cx + dx} ${cy + dy}`} stroke={palette.glow} strokeWidth={1.8} strokeLinecap="round" />
        ))}
        {[[22, 4], [-24, 8], [8, 24], [-10, -22], [26, -14]].map(([dx, dy], i) => <circle key={i} cx={cx + dx} cy={cy + dy} r={1.7} fill={palette.glow} {...thin} />)}
      </g>
      <circle cx={cx} cy={cy} r={3} fill={tint(brass, 20)} {...line} />
    </g>
  )
}

/** ערימת ספרים (floor): three thick volumes and an open book on top whose page turns. */
const Books: FC<ArtProps> = ({ palette }) => {
  const covers = [palette.secondary, shade(palette.accent, 35), palette.primary]
  const stack: [number, number, number, number, number, number][] = [
    [-0.95, -0.62, 0, 1.75, 1.2, 0.42],
    [-0.8, -0.5, 0.42, 1.5, 1.05, 0.38],
    [-0.9, -0.58, 0.8, 1.65, 1.12, 0.4],
  ]
  const paper = TOKENS.paper
  const z = 1.2
  // the open book's spine runs along gx = gy, which is vertical on screen, so the page turns around a vertical line
  const s0 = P(-0.42, -0.42, z), s1 = P(0.42, 0.42, z)
  const half = 0.58
  const right = (k: number) => pts(s0, { x: s0.x + k * half * 32, y: s0.y - 2 }, { x: s1.x + k * half * 32, y: s1.y - 2 }, s1)
  return (
    <g className="rpg-theorist-books">
      <FloorShadow r={1.15} />
      {stack.map(([x, y, bz, w, d, h], i) => (
        <g key={i}>
          <IsoBox x={x} y={y} z={bz} w={w} d={d} h={h} fill={covers[i]} />
          <polygon points={pts(P(x + w, y + 0.08, bz + 0.08), P(x + w, y + d - 0.08, bz + 0.08), P(x + w, y + d - 0.08, bz + h - 0.08), P(x + w, y + 0.08, bz + h - 0.08))} fill={paper} {...thin} />
          <polygon points={pts(P(x + 0.1, y + d, bz + 0.08), P(x + w - 0.08, y + d, bz + 0.08), P(x + w - 0.08, y + d, bz + h - 0.08), P(x + 0.1, y + d, bz + h - 0.08))} fill={shade(paper, 12)} {...thin} />
          <line x1={P(x + 0.25, y + d, bz + 0.05).x} y1={P(x + 0.25, y + d, bz + 0.05).y} x2={P(x + 0.25, y + d, bz + h - 0.05).x} y2={P(x + 0.25, y + d, bz + h - 0.05).y} stroke={palette.accent} strokeWidth={1.6} />
        </g>
      ))}
      <polygon points={right(-1)} fill={shade(paper, 6)} {...line} />
      <polygon points={right(1)} fill={paper} {...line} />
      <g stroke={shade(paper, 40)} strokeWidth={0.7}>
        {[0.25, 0.45, 0.65].map(t => <line key={t} x1={s0.x - 4} y1={s0.y + t * (s1.y - s0.y) - 1} x2={s0.x - 15} y2={s0.y + t * (s1.y - s0.y) - 2} />)}
        {[0.25, 0.45, 0.65].map(t => <line key={-t} x1={s0.x + 4} y1={s0.y + t * (s1.y - s0.y) - 1} x2={s0.x + 15} y2={s0.y + t * (s1.y - s0.y) - 2} />)}
      </g>
      <polygon className="rpg-theorist-page" points={right(1)} fill={tint(paper, 30)} {...thin} />
      <path d={`M ${s1.x} ${s1.y - 1} q 2 6 -1 11`} stroke={palette.glow} strokeWidth={1.6} fill="none" strokeLinecap="round" />
    </g>
  )
}

/** גלובוס (floor): an antique globe tilted on its axis, in a brass meridian ring; the continents roll past. */
const Globe: FC<ArtProps> = ({ palette }) => {
  const id = safeId(useId())
  const cx = 60, cy = 44, r = 22
  const ocean = mix(TOKENS.paper, palette.accent, 22)
  const land = shade(palette.secondary, 8)
  const continents = (dx: number) => (
    <g key={dx} transform={`translate(${dx} 0)`} fill={land} stroke={INK} strokeWidth={0.6}>
      <path d={`M ${cx - 20} ${cy - 12} c 6 -6 14 -5 16 1 c 2 6 -6 6 -4 12 c 2 6 -8 8 -10 2 c -2 -6 -8 -8 -2 -15 Z`} />
      <path d={`M ${cx + 4} ${cy - 16} c 8 -2 14 2 12 7 c -2 4 -8 2 -9 7 c -1 6 6 9 2 14 c -4 4 -9 -3 -9 -9 c 0 -7 -4 -13 4 -19 Z`} />
      <path d={`M ${cx + 24} ${cy + 4} c 6 0 9 5 6 9 c -3 4 -9 2 -8 -3 Z`} />
    </g>
  )
  return (
    <g className="rpg-theorist-globe">
      <FloorShadow r={0.85} />
      <IsoCylinder r={0.62} h={0.22} fill={palette.secondary} top={tint(palette.secondary, 12)} />
      <IsoCylinder r={0.18} z={0.22} h={0.9} fill={shade(palette.secondary, 10)} />
      <path d={`M ${cx - 6} ${P(0, 0, 1.1).y} L ${cx + 6} ${P(0, 0, 1.1).y} L ${cx + 3} ${cy + r - 2} L ${cx - 3} ${cy + r - 2} Z`} fill={palette.accent} {...line} />
      <g transform={`rotate(-23.5 ${cx} ${cy})`}>
        <defs><clipPath id={`globe-${id}`}><circle cx={cx} cy={cy} r={r} /></clipPath></defs>
        <circle cx={cx} cy={cy} r={r} fill={ocean} {...line} />
        <g clipPath={`url(#globe-${id})`}>
          <g className="rpg-theorist-globe-spin">{[-88, 0, 88].map(continents)}</g>
          <g fill="none" stroke={shade(ocean, 30)} strokeWidth={0.6}>
            <ellipse cx={cx} cy={cy} rx={r} ry={6} /><ellipse cx={cx} cy={cy} rx={9} ry={r} /><line x1={cx} y1={cy - r} x2={cx} y2={cy + r} />
          </g>
          <path d={`M ${cx - 14} ${cy - 15} a 18 18 0 0 1 10 -5`} stroke={mix(TOKENS.paper, 'transparent', 20)} strokeWidth={3} fill="none" strokeLinecap="round" />
        </g>
        <circle cx={cx} cy={cy} r={r} fill="none" {...line} />
        {/* the meridian ring and the axis */}
        <path d={`M ${cx} ${cy - r - 5} A ${r + 5} ${r + 5} 0 0 1 ${cx} ${cy + r + 5}`} fill="none" stroke={palette.accent} strokeWidth={3} />
        <path d={`M ${cx} ${cy - r - 5} A ${r + 5} ${r + 5} 0 0 1 ${cx} ${cy + r + 5}`} fill="none" {...thin} />
        <line x1={cx} y1={cy - r - 8} x2={cx} y2={cy - r} {...line} strokeWidth={2} />
      </g>
    </g>
  )
}

/** פמוט ונר (floor): a tall brass candlestick; the flame flickers and its halo breathes with it. */
const Candle: FC<ArtProps> = ({ palette }) => {
  const brass = palette.accent
  const cx = 60
  const pan = isoEllipse(0, 0, 0, 0.42)
  return (
    <g className="rpg-theorist-candle">
      <FloorShadow r={0.7} />
      <IsoCylinder r={0.55} h={0.2} fill={brass} top={tint(brass, 15)} />
      <IsoCylinder r={0.3} z={0.2} h={0.15} fill={brass} top={tint(brass, 15)} />
      <rect x={cx - 3} y={40} width={6} height={54} fill={shade(brass, 10)} {...line} />
      {[56, 76].map(y => <ellipse key={y} cx={cx} cy={y} rx={5.5} ry={2.6} fill={brass} {...line} />)}
      <ellipse cx={cx} cy={40} rx={pan.rx} ry={pan.ry} fill={brass} {...line} />
      <rect x={cx - 5} y={14} width={10} height={26} fill={TOKENS.paper} {...line} />
      <path d={`M ${cx - 5} 18 q 2 4 0 9 q 2 1 2 -4 q 1 -4 3 -5`} fill={shade(TOKENS.paper, 8)} {...thin} />
      <ellipse cx={cx} cy={14} rx={5} ry={2} fill={shade(TOKENS.paper, 10)} {...thin} />
      <line x1={cx} y1={14} x2={cx} y2={10} {...thin} />
      <g className="rpg-theorist-flame">
        <circle cx={cx} cy={4} r={15} fill={mix(palette.glow, 'transparent', 78)} />
        <path d={`M ${cx} -6 C ${cx + 6} 1 ${cx + 5} 10 ${cx} 11 C ${cx - 5} 10 ${cx - 6} 1 ${cx} -6 Z`} fill={palette.glow} />
        <path d={`M ${cx} 1 C ${cx + 2.6} 5 ${cx + 2.2} 9 ${cx} 9.6 C ${cx - 2.2} 9 ${cx - 2.6} 5 ${cx} 1 Z`} fill={TOKENS.paper} />
      </g>
    </g>
  )
}

/** טלסקופ (floor): a brass refractor on a wooden tripod, aimed at the observatory window; it slowly scans the sky. */
const Telescope: FC<ArtProps> = ({ palette }) => {
  const wood = palette.secondary, brass = palette.accent
  const mount = { x: 60, y: 54 }
  const feet = [P(-0.95, 0.45), P(0.85, 0.55), P(0.15, -0.95)]
  return (
    <g className="rpg-theorist-telescope">
      <FloorShadow r={1} />
      {feet.map((f, i) => (
        <g key={i}>
          <line x1={mount.x} y1={mount.y + 4} x2={f.x} y2={f.y} stroke={INK} strokeWidth={5} strokeLinecap="round" />
          <line x1={mount.x} y1={mount.y + 4} x2={f.x} y2={f.y} stroke={i === 2 ? shade(wood, 25) : wood} strokeWidth={2.6} strokeLinecap="round" />
        </g>
      ))}
      <circle cx={mount.x} cy={mount.y + 3} r={4.5} fill={brass} {...line} />
      <g className="rpg-theorist-scope">
        <g transform={`rotate(-30 ${mount.x} ${mount.y})`}>
          <rect x={12} y={mount.y - 2.5} width={10} height={5} rx={1} fill={shade(brass, 20)} {...line} />
          <path d={`M 20 ${mount.y - 4.5} L 96 ${mount.y - 7.5} L 96 ${mount.y + 7.5} L 20 ${mount.y + 4.5} Z`} fill={brass} {...line} />
          <path d={`M 22 ${mount.y - 2.5} L 94 ${mount.y - 5}`} stroke={tint(brass, 45)} strokeWidth={1.4} />
          {[40, 66].map(x => <rect key={x} x={x} y={mount.y - 6.5 - (x - 20) / 30} width={4} height={13 + (x - 20) / 15} rx={1} fill={shade(brass, 30)} {...thin} />)}
          <rect x={94} y={mount.y - 9} width={12} height={18} rx={2} fill={shade(brass, 15)} {...line} />
          <ellipse cx={106} cy={mount.y} rx={2.4} ry={8} fill={TOKENS.glass} {...thin} />
          <circle cx={106} cy={mount.y - 4} r={1.3} fill={TOKENS.paper} />
          {/* an invisible twin of the eyepiece keeps the pivot (the box's centre) on the mount */}
          <rect x={14} y={mount.y - 9} width={92} height={18} fill="none" />
        </g>
      </g>
    </g>
  )
}

const art: ClassArt = {
  Background,
  Companion,
  items: {
    'theorist.chalkboard': Chalkboard,
    'theorist.astrolabe': Astrolabe,
    'theorist.books': Books,
    'theorist.globe': Globe,
    'theorist.candle': Candle,
    'theorist.telescope': Telescope,
  },
}
export default art
