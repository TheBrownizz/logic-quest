import type { FC } from 'react'
import type { ArtProps, ClassPalette } from '../types'
import { FACE_SHADE, INK, ITEM_ANCHOR, ROOM_TILES, STROKE, WALL_UNITS, isoEllipse, mix, project, pts, roomPt, shade, tint, TOKENS } from './iso'
import { FloorShadow, IsoBox, IsoCylinder, line } from './kit'

/**
 * The isometric room every tower shares, and the four shared furniture items, all tinted by the current class's
 * palette (spec 5.5). The class's Background draws over the room; see STYLE.md.
 */

const N = ROOM_TILES, H = WALL_UNITS
const R = roomPt
const T = 0.45 // wall thickness, in tiles
const SLAB = 0.6 // floor slab depth, in Z units

/** The empty room: floor slab with planks, two walls with caps and a skirting board. Room coordinates. */
export function RoomFrame({ palette }: { palette: ClassPalette }) {
  const wallL = shade(palette.primary, 6), wallR = shade(palette.primary, 24)
  const floor = palette.secondary
  const planks = Array.from({ length: N - 1 }, (_, i) => i + 1)
  return (
    <g className="rpg-room">
      {/* floor slab */}
      <polygon points={pts(R(0, N, 0), R(N, N, 0), R(N, N, -SLAB), R(0, N, -SLAB))} fill={shade(floor, 30)} {...line} />
      <polygon points={pts(R(N, 0, 0), R(N, N, 0), R(N, N, -SLAB), R(N, 0, -SLAB))} fill={shade(floor, 48)} {...line} />
      <polygon points={pts(R(0, 0), R(N, 0), R(N, N), R(0, N))} fill={floor} {...line} />
      {/* planks run along gx; their seams are staggered */}
      <g stroke={shade(floor, 28)} strokeWidth={STROKE / 2} strokeLinecap="round">
        {planks.map(k => { const a = R(0, k), b = R(N, k); return <line key={k} x1={a.x} y1={a.y} x2={b.x} y2={b.y} /> })}
        {Array.from({ length: N }, (_, k) => [2 + (k % 3) * 3, 7 + (k % 2) * 2].map(s => {
          const a = R(s, k), b = R(s, k + 1)
          return <line key={`${k}-${s}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
        }))}
      </g>
      {/* walls */}
      <polygon points={pts(R(0, N, 0), R(0, 0, 0), R(0, 0, H), R(0, N, H))} fill={wallL} {...line} />
      <polygon points={pts(R(0, 0, 0), R(N, 0, 0), R(N, 0, H), R(0, 0, H))} fill={wallR} {...line} />
      {/* skirting boards */}
      <polygon points={pts(R(0, N, 0), R(0, 0, 0), R(0, 0, 0.35), R(0, N, 0.35))} fill={shade(floor, 20)} {...line} />
      <polygon points={pts(R(0, 0, 0), R(N, 0, 0), R(N, 0, 0.35), R(0, 0, 0.35))} fill={shade(floor, 38)} {...line} />
      {/* wall caps and the cut ends */}
      <polygon points={pts(R(0, N, H), R(0, 0, H), R(-T, -T, H), R(-T, N, H))} fill={tint(palette.primary, 18)} {...line} />
      <polygon points={pts(R(0, 0, H), R(N, 0, H), R(N, -T, H), R(-T, -T, H))} fill={tint(palette.primary, 18)} {...line} />
      <polygon points={pts(R(0, N, -SLAB), R(0, N, H), R(-T, N, H), R(-T, N, -SLAB))} fill={shade(palette.primary, 40)} {...line} />
      <polygon points={pts(R(N, 0, -SLAB), R(N, 0, H), R(N, -T, H), R(N, -T, -SLAB))} fill={shade(palette.primary, 52)} {...line} />
    </g>
  )
}

const P = (gx: number, gy: number, gz = 0) => project(gx, gy, gz)

/** שולחן עבודה: a wooden desk with a drawer, a sheet of paper and a cup whose steam rises. */
const Desk: FC<ArtProps> = ({ palette }) => {
  const wood = palette.secondary
  const top = 1.55
  const legs: [number, number][] = [[-1.05, -0.62], [0.9, -0.62], [-1.05, 0.48], [0.9, 0.48]]
  const cup = isoEllipse(0.55, -0.15, top + 0.5, 0.17)
  return (
    <g className="rpg-shared-desk">
      <FloorShadow r={1.3} />
      {legs.map(([x, y]) => <IsoBox key={`${x},${y}`} x={x} y={y} w={0.15} d={0.15} h={top - 0.2} fill={shade(wood, 10)} />)}
      <IsoBox x={-1.1} y={-0.68} z={top - 0.55} w={2.2} d={1.36} h={0.35} fill={wood} />
      <IsoBox x={-1.2} y={-0.75} z={top - 0.2} w={2.4} d={1.5} h={0.2} fill={wood} top={tint(wood, 12)} />
      {/* drawer on the front (left) face */}
      <polygon points={pts(P(-0.6, 0.68, top - 0.5), P(0.3, 0.68, top - 0.5), P(0.3, 0.68, top - 0.25), P(-0.6, 0.68, top - 0.25))} fill={shade(wood, 28)} {...line} />
      <circle cx={P(-0.15, 0.68, top - 0.37).x} cy={P(-0.15, 0.68, top - 0.37).y} r={1.6} fill={palette.accent} stroke={INK} strokeWidth={STROKE / 2} />
      {/* paper and pen */}
      <polygon points={pts(P(-0.85, -0.25, top), P(-0.15, -0.35, top), P(-0.05, 0.3, top), P(-0.75, 0.4, top))} fill={TOKENS.paper} {...line} />
      <g stroke={shade(TOKENS.paper, 40)} strokeWidth={STROKE / 2}>
        {[0, 1, 2].map(i => { const a = P(-0.7, -0.15 + i * 0.17, top), b = P(-0.25, -0.22 + i * 0.17, top); return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} /> })}
      </g>
      <line x1={P(-0.3, 0.45, top + 0.05).x} y1={P(-0.3, 0.45, top + 0.05).y} x2={P(0.2, 0.1, top + 0.05).x} y2={P(0.2, 0.1, top + 0.05).y} stroke={palette.accent} strokeWidth={2.4} strokeLinecap="round" />
      {/* a cup of tea */}
      <IsoCylinder gx={0.55} gy={-0.15} z={top} r={0.17} h={0.5} fill={TOKENS.paper} top={shade(palette.secondary, 45)} />
      <ellipse {...cup} rx={cup.rx * 0.75} ry={cup.ry * 0.75} fill={shade(wood, 55)} />
      <g className="rpg-shared-steam" fill="none" stroke={mix(TOKENS.paper, 'transparent', 30)} strokeWidth={1.6} strokeLinecap="round">
        <path d={`M ${cup.cx - 3} ${cup.cy - 4} q -4 -6 0 -11 q 4 -5 0 -11`} />
        <path d={`M ${cup.cx + 3} ${cup.cy - 6} q 4 -6 0 -10 q -4 -5 0 -10`} />
      </g>
    </g>
  )
}

/** מדף: a bookcase against the wall, three shelves of books; one book leans and settles. */
const Shelf: FC<ArtProps> = ({ palette }) => {
  const wood = palette.secondary
  const x0 = -1.05, x1 = 1.05, y0 = -0.4, y1 = 0.4, h = 4.4
  const books = [palette.primary, palette.accent, shade(palette.secondary, 35), tint(palette.primary, 30), palette.glow, shade(palette.accent, 30)]
  const shelves = [0.25, 1.65, 3.05]
  const front = (gx: number, gz: number) => P(gx, y1, gz)
  return (
    <g className="rpg-shared-shelf">
      <FloorShadow r={1.1} />
      <IsoBox x={x0} y={y0} w={x1 - x0} d={y1 - y0} h={h} fill={wood} top={tint(wood, 10)} />
      {/* the open front: a dark recess with shelf boards */}
      <polygon points={pts(front(x0 + 0.12, 0.2), front(x1 - 0.12, 0.2), front(x1 - 0.12, h - 0.2), front(x0 + 0.12, h - 0.2))} fill={shade(wood, 62)} {...line} />
      {shelves.map((z, si) => (
        <g key={z}>
          <polygon points={pts(front(x0 + 0.12, z), front(x1 - 0.12, z), front(x1 - 0.12, z + 0.12), front(x0 + 0.12, z + 0.12))} fill={tint(wood, 6)} {...line} />
          {Array.from({ length: 6 }, (_, i) => {
            const gx = x0 + 0.22 + i * 0.29, bh = 0.85 + ((i * 7 + si * 3) % 4) * 0.12, bw = 0.2
            const lean = si === 1 && i === 4
            const poly = pts(front(gx, z + 0.12), front(gx + bw, z + 0.12), front(gx + bw, z + 0.12 + bh), front(gx, z + 0.12 + bh))
            return <polygon key={i} className={lean ? 'rpg-shared-lean' : undefined} points={poly} fill={books[(i + si * 2) % books.length]} {...line} />
          })}
        </g>
      ))}
    </g>
  )
}

/** מנורה תלויה: a lamp on a long cord; it sways a little and its light breathes. */
const Light: FC<ArtProps> = ({ palette }) => {
  const a = ITEM_ANCHOR
  const shadeTop = a.y - 26, shadeBot = a.y - 4
  return (
    <g className="rpg-shared-light">
      <g className="rpg-shared-sway">
        <line x1={a.x} y1={-34} x2={a.x} y2={shadeTop} stroke={INK} strokeWidth={STROKE} />
        <path d={`M ${a.x - 7} -34 L ${a.x + 7} -34 L ${a.x + 4} -40 L ${a.x - 4} -40 Z`} fill={shade(palette.accent, 30)} {...line} />
        <polygon className="rpg-shared-beam" points={pts({ x: a.x - 17, y: shadeBot }, { x: a.x + 17, y: shadeBot }, { x: a.x + 46, y: a.y + 70 }, { x: a.x - 46, y: a.y + 70 })} fill={mix(palette.glow, 'transparent', 84)} />
        <ellipse cx={a.x} cy={shadeBot + 1} rx={9} ry={5} fill={palette.glow} />
        <path d={`M ${a.x - 6} ${shadeTop} L ${a.x + 6} ${shadeTop} L ${a.x + 19} ${shadeBot} A 19 6 0 0 1 ${a.x - 19} ${shadeBot} Z`} fill={palette.accent} {...line} />
        <path d={`M ${a.x - 6} ${shadeTop} L ${a.x - 19} ${shadeBot}`} stroke={tint(palette.accent, 40)} strokeWidth={STROKE} fill="none" />
        <ellipse cx={a.x} cy={shadeTop} rx={6} ry={2.5} fill={shade(palette.accent, FACE_SHADE.right)} {...line} />
      </g>
    </g>
  )
}

/** שטיח: a woven rug; its medallion glows softly in the class's light. */
const Rug: FC<ArtProps> = ({ palette }) => {
  const w = 1.7, d = 1.3, z = 0.02
  const quad = (k: number) => pts(P(-w + k, -d + k, z), P(w - k, -d + k, z), P(w - k, d - k, z), P(-w + k, d - k, z))
  const med = isoEllipse(0, 0, z, 0.55)
  const tassels = Array.from({ length: 9 }, (_, i) => -w + 0.2 + i * ((2 * w - 0.4) / 8))
  return (
    <g className="rpg-shared-rug">
      <g stroke={palette.accent} strokeWidth={STROKE} strokeLinecap="round">
        {tassels.map(gx => { const p = P(gx, d, z), q = P(gx, d + 0.18, z); return <line key={gx} x1={p.x} y1={p.y} x2={q.x} y2={q.y} /> })}
      </g>
      <polygon points={quad(0)} fill={shade(palette.primary, 25)} {...line} />
      <polygon points={quad(0.22)} fill={palette.accent} stroke={INK} strokeWidth={STROKE / 2} />
      <polygon points={quad(0.32)} fill={shade(palette.primary, 10)} stroke={INK} strokeWidth={STROKE / 2} />
      <polygon points={pts(P(0, -d + 0.5, z), P(w - 0.5, 0, z), P(0, d - 0.5, z), P(-w + 0.5, 0, z))} fill="none" stroke={palette.accent} strokeWidth={STROKE / 2} />
      <ellipse className="rpg-shared-medallion" {...med} fill={palette.glow} stroke={INK} strokeWidth={STROKE / 2} />
      <ellipse {...med} rx={med.rx * 0.45} ry={med.ry * 0.45} fill={palette.accent} />
    </g>
  )
}

export const SHARED_ART: Record<string, FC<ArtProps>> = {
  'shared.desk': Desk,
  'shared.shelf': Shelf,
  'shared.light': Light,
  'shared.rug': Rug,
}
