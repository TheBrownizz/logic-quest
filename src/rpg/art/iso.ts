import { useId } from 'react'
import type { SlotId } from '../types'

/**
 * The 2:1 isometric grid every piece of tower art is drawn on (see STYLE.md). Geometry, plus one small hook
 * (useSvgId).
 *
 * Grid axes: +gx runs down-right on screen (along the right wall), +gy runs down-left (along the left wall), +gz
 * runs up. One tile is TILE_W × TILE_H on screen; one unit of height is Z_UNIT pixels.
 */
export const TILE_W = 32
export const TILE_H = 16
export const Z_UNIT = 20

/** The one outline width of all tower art (in local units, before a slot's scale). */
export const STROKE = 1.5

export interface Pt { x: number; y: number }

/** Grid → screen, around `origin` (the screen point of grid 0,0,0). */
export function project(gx: number, gy: number, gz = 0, origin: Pt = ITEM_ANCHOR): Pt {
  return { x: origin.x + (gx - gy) * (TILE_W / 2), y: origin.y + (gx + gy) * (TILE_H / 2) - gz * Z_UNIT }
}

/** Points for an SVG `points` attribute. */
export const pts = (...p: Pt[]): string => p.map(q => `${round(q.x)},${round(q.y)}`).join(' ')
const round = (n: number): number => Math.round(n * 100) / 100

// ---------------------------------------------------------------- the room

/** The room's floor is ROOM_TILES × ROOM_TILES; its walls are WALL_UNITS high. */
export const ROOM_TILES = 12
export const WALL_UNITS = 8
/** The room's coordinate system: `viewBox="0 0 ROOM_W ROOM_H"`. Background draws in it. */
export const ROOM_W = 416
export const ROOM_H = 400
export const ROOM_VIEWBOX = `0 0 ${ROOM_W} ${ROOM_H}`
/** The back corner of the floor (grid 0,0,0). */
export const ROOM_ORIGIN: Pt = { x: 208, y: 184 }
/** Grid → room coordinates. */
export const roomPt = (gx: number, gy: number, gz = 0): Pt => project(gx, gy, gz, ROOM_ORIGIN)

/**
 * The two walls as flat pictures: a wall is WALL_W × WALL_H in wall coordinates (x left to right as you face it,
 * y down, y = WALL_H on the floor). `wallMatrix` shears that picture onto the wall in room coordinates.
 * Left wall: x = 0 at the left (front) corner, x = WALL_W at the back corner. Right wall: x = 0 at the back corner.
 */
export const WALL_W = ROOM_TILES * (TILE_W / 2)
export const WALL_H = WALL_UNITS * Z_UNIT
export function wallMatrix(side: 'left' | 'right'): string {
  if (side === 'left') { const c = roomPt(0, ROOM_TILES); return `matrix(1 -0.5 0 1 ${c.x} ${c.y - WALL_H})` }
  const b = roomPt(0, 0)
  return `matrix(1 0.5 0 1 ${b.x} ${b.y - WALL_H})`
}

// ---------------------------------------------------------------- items

/** Every item and companion draws in an ITEM_BOX × ITEM_BOX local box. */
export const ITEM_BOX = 120
/**
 * Floor objects stand on ITEM_ANCHOR: the centre of their footprint (grid 0,0,0 in local space, so
 * `project(gx, gy, gz)` with the default origin is the local projection). Keep the footprint within about ±1.25
 * tiles of it. Wall pictures are frontal: ITEM_ANCHOR is the middle of their bottom edge.
 */
export const ITEM_ANCHOR: Pt = { x: 60, y: 100 }

export type SlotKind = 'floor' | 'wall-left' | 'wall-right'
export interface Placement {
  kind: SlotKind
  /** Floor: the grid point under ITEM_ANCHOR. Wall: `gx`/`gy` along the wall, `gz` the height of the bottom edge. */
  gx: number; gy: number; gz: number
  scale: number
}

/**
 * Where each slot sits in the room (fixed: art never moves a slot). sig1 is a picture on the left wall and sig2
 * on the right wall; the rest stand on the floor. `light` hangs: its anchor is the bottom of the lamp, high
 * above the floor, and its cord may run above the box (negative y).
 */
export const SLOT_PLACEMENT: Record<SlotId, Placement> = {
  sig1: { kind: 'wall-left', gx: 0, gy: 4.6, gz: 3.1, scale: 0.8 },
  sig2: { kind: 'wall-right', gx: 6.2, gy: 0, gz: 3.1, scale: 0.8 },
  sig3: { kind: 'floor', gx: 1.6, gy: 8.6, gz: 0, scale: 0.85 },
  sig4: { kind: 'floor', gx: 9.4, gy: 1.7, gz: 0, scale: 0.85 },
  sig5: { kind: 'floor', gx: 5.2, gy: 10.3, gz: 0, scale: 0.85 },
  sig6: { kind: 'floor', gx: 10.3, gy: 5.6, gz: 0, scale: 0.85 },
  desk: { kind: 'floor', gx: 4.4, gy: 5.6, gz: 0, scale: 1 },
  shelf: { kind: 'floor', gx: 2.6, gy: 0.9, gz: 0, scale: 0.85 },
  light: { kind: 'floor', gx: 6.2, gy: 6.2, gz: 6.2, scale: 0.8 },
  rug: { kind: 'floor', gx: 7, gy: 7, gz: 0, scale: 1 },
}
/** The companion stands here, in front of the rug. */
export const COMPANION_PLACEMENT: Placement = { kind: 'floor', gx: 9.2, gy: 9.4, gz: 0, scale: 0.8 }

/** The transform that puts an item's local box into the room at `p`. */
export function placeTransform(p: Placement): string {
  const s = p.scale, a = ITEM_ANCHOR
  if (p.kind === 'floor') {
    const q = roomPt(p.gx, p.gy, p.gz)
    return `translate(${round(q.x - a.x * s)} ${round(q.y - a.y * s)}) scale(${s})`
  }
  // a wall picture: frontal box, sheared onto the wall, its bottom-middle on the wall point
  const q = roomPt(p.gx, p.gy, p.gz)
  const k = p.kind === 'wall-left' ? -0.5 : 0.5
  // matrix(s, k·s, 0, s, e, f) maps local (x, y) to (s·x + e, k·s·x + s·y + f); anchor → q
  const e = q.x - s * a.x, f = q.y - k * s * a.x - s * a.y
  return `matrix(${s} ${round(k * s)} 0 ${s} ${round(e)} ${round(f)})`
}

/** Painter's order: further back (smaller gx + gy) first; wall pictures before everything on the floor. */
export const depthOf = (p: Placement): number => (p.kind === 'floor' ? p.gx + p.gy : -1)

// ---------------------------------------------------------------- shapes

export interface IsoBoxFaces { top: string; left: string; right: string }
/**
 * A cuboid from grid (x, y, z) with extents w (along gx), d (along gy), h (up), in local item space. Returns the
 * three visible faces: `top`, `left` (the face toward the viewer's left, at gy = y + d) and `right` (at gx = x + w).
 */
export function isoBox(x: number, y: number, z: number, w: number, d: number, h: number, origin: Pt = ITEM_ANCHOR): IsoBoxFaces {
  const P = (gx: number, gy: number, gz: number) => project(gx, gy, gz, origin)
  return {
    top: pts(P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)),
    left: pts(P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)),
    right: pts(P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)),
  }
}

/** A horizontal circle of radius r (grid units) at (gx, gy, gz): an ellipse with rx = 2·ry. */
export function isoEllipse(gx: number, gy: number, gz: number, r: number, origin: Pt = ITEM_ANCHOR): { cx: number; cy: number; rx: number; ry: number } {
  const c = project(gx, gy, gz, origin)
  return { cx: round(c.x), cy: round(c.y), rx: round(r * (TILE_W / 2) * Math.SQRT2), ry: round(r * (TILE_H / 2) * Math.SQRT2) }
}

/**
 * A cylinder lying on its side (an ingot, a spool, a telescope tube) along the gx or gy axis: centre of its
 * near end at (gx, gy, gz) local, radius r, length len going back along -axis. Returns the body outline
 * (`body`, the convex hull of both ends) and the near end cap (`cap`, facing the viewer), as `points` strings.
 */
export function isoLyingCylinder(axis: 'gx' | 'gy', gx: number, gy: number, gz: number, r: number, len: number, origin: Pt = ITEM_ANCHOR): { body: string; cap: string; capCenter: Pt } {
  const N = 32
  const ring = (back: number): Pt[] => Array.from({ length: N }, (_, i) => {
    const a = (i / N) * 2 * Math.PI, u = r * Math.cos(a), v = r * Math.sin(a)
    // the end circle lies in the plane across the axis: (gy, gz) for a gx cylinder, (gx, gz) for a gy one
    return axis === 'gx' ? project(gx - back, gy + u, gz + v, origin) : project(gx + u, gy - back, gz + v, origin)
  })
  const near = ring(0), far = ring(len)
  return { body: pts(...hull([...near, ...far])), cap: pts(...near), capCenter: project(gx, gy, gz, origin) }
}

/** Convex hull (monotone chain), counter-clockwise. */
function hull(p: Pt[]): Pt[] {
  const s = [...p].sort((a, b) => a.x - b.x || a.y - b.y)
  const cross = (o: Pt, a: Pt, b: Pt) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x)
  const half = (list: Pt[]) => {
    const h: Pt[] = []
    for (const q of list) { while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q) }
    h.pop()
    return h
  }
  return [...half(s), ...half([...s].reverse())]
}

/**
 * An id for a `<clipPath>`, gradient or mask inside art: unique per instance (an item can be on a page twice) and
 * safe inside `url(#…)` (React's ids contain colons). Use `url(#${id})`.
 */
export function useSvgId(prefix: string): string {
  return `${prefix}-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
}

// ---------------------------------------------------------------- colour

/**
 * Light comes from the upper left: a top face takes the colour as it is, a left face `shade(c, 18)`, a right
 * face `shade(c, 36)`. Colours are only ever tokens (a palette entry or a shared --rpg-* token) and mixes of them.
 */
export const shade = (c: string, pct: number): string => `color-mix(in srgb, ${c}, var(--rpg-shade) ${pct}%)`
export const tint = (c: string, pct: number): string => `color-mix(in srgb, ${c}, var(--rpg-light) ${pct}%)`
export const mix = (a: string, b: string, pctB: number): string => `color-mix(in srgb, ${a}, ${b} ${pctB}%)`
export const FACE_SHADE = { left: 18, right: 36 } as const

/** The shared art tokens (defined in art.css for both themes). */
export const INK = 'var(--rpg-ink)'
export const TOKENS = {
  ink: INK,
  paper: 'var(--rpg-paper)',
  glass: 'var(--rpg-glass)',
  metal: 'var(--rpg-metal)',
  night: 'var(--rpg-night)',
  shadow: 'var(--rpg-shadow)',
} as const
