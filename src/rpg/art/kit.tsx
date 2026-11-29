import type { ReactNode, SVGProps } from 'react'
import { FACE_SHADE, INK, ITEM_ANCHOR, STROKE, isoBox, isoEllipse, isoLyingCylinder, shade, wallMatrix, type Pt } from './iso'

/** Small SVG building blocks on the isometric grid (iso.ts). Every outline is INK at STROKE. */

export const line = { stroke: INK, strokeWidth: STROKE, strokeLinejoin: 'round', strokeLinecap: 'round' } as const

/** A shaded cuboid (see isoBox); `fill` is a token. The top face takes `top` when given (e.g. a desk's surface). */
export function IsoBox({ x, y, z = 0, w, d, h, fill, top, origin = ITEM_ANCHOR, className }: {
  x: number; y: number; z?: number; w: number; d: number; h: number; fill: string; top?: string; origin?: Pt; className?: string
}) {
  const f = isoBox(x, y, z, w, d, h, origin)
  return (
    <g className={className}>
      <polygon points={f.left} fill={shade(fill, FACE_SHADE.left)} {...line} />
      <polygon points={f.right} fill={shade(fill, FACE_SHADE.right)} {...line} />
      <polygon points={f.top} fill={top ?? fill} {...line} />
    </g>
  )
}

/** A vertical cylinder of radius r from gz = z to z + h, centred on (gx, gy). */
export function IsoCylinder({ gx = 0, gy = 0, z = 0, r, h, fill, top, origin = ITEM_ANCHOR, className }: {
  gx?: number; gy?: number; z?: number; r: number; h: number; fill: string; top?: string; origin?: Pt; className?: string
}) {
  const b = isoEllipse(gx, gy, z, r, origin), t = isoEllipse(gx, gy, z + h, r, origin)
  const body = `M ${b.cx - b.rx} ${b.cy} A ${b.rx} ${b.ry} 0 0 0 ${b.cx + b.rx} ${b.cy} L ${t.cx + t.rx} ${t.cy} A ${t.rx} ${t.ry} 0 0 1 ${t.cx - t.rx} ${t.cy} Z`
  return (
    <g className={className}>
      <path d={body} fill={shade(fill, FACE_SHADE.left)} {...line} />
      <ellipse {...t} fill={top ?? fill} {...line} />
    </g>
  )
}

/** A cylinder lying along gx or gy (see isoLyingCylinder): a shaded body and a lighter near end. */
export function IsoLyingCylinder({ axis, gx = 0, gy = 0, z, r, len, fill, cap, origin = ITEM_ANCHOR, className }: {
  axis: 'gx' | 'gy'; gx?: number; gy?: number; z: number; r: number; len: number; fill: string; cap?: string; origin?: Pt; className?: string
}) {
  const c = isoLyingCylinder(axis, gx, gy, z, r, len, origin)
  return (
    <g className={className}>
      <polygon points={c.body} fill={shade(fill, FACE_SHADE.left)} {...line} />
      <polygon points={c.cap} fill={cap ?? fill} {...line} />
    </g>
  )
}

/** A soft contact shadow under a floor object (no outline). */
export function FloorShadow({ r = 1, gx = 0, gy = 0, origin = ITEM_ANCHOR }: { r?: number; gx?: number; gy?: number; origin?: Pt }) {
  const e = isoEllipse(gx, gy, 0, r, origin)
  return <ellipse {...e} fill="var(--rpg-shadow)" />
}

/** Draws `children` flat in wall coordinates (WALL_W × WALL_H) and shears them onto the left or right wall. Room coordinates only. */
export function OnWall({ side, children, ...rest }: { side: 'left' | 'right'; children: ReactNode } & SVGProps<SVGGElement>) {
  return <g transform={wallMatrix(side)} {...rest}>{children}</g>
}
