import { useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { useMotionReduced } from '../motion/reduced'
import { cssEase, dur, ease, ms } from '../motion/tokens'
import { play } from '../motion/waapi'
import { COMPANION_PLACEMENT, ITEM_ANCHOR, ROOM_VIEWBOX, SLOT_PLACEMENT, STROKE, depthOf, isoBox, mix, placeTransform, type Placement } from '../../rpg/art/iso'
import { RoomFrame, SHARED_ART } from '../../rpg/art/shared'
import { CLASSES, findItem } from '../../rpg/catalog'
import { visibleItems } from './visible'
import { useClassArt } from '../../rpg/classes'
import type { EquipSource } from '../../rpg/shown'
import { SLOT_IDS, type ClassId, type CompanionMood, type SlotId } from '../../rpg/types'

export { visibleItems }

export const SLOT_LABEL: Record<SlotId, string> = {
  sig1: 'הקיר השמאלי', sig2: 'הקיר הימני', sig3: 'פינה שמאלית', sig4: 'פינה ימנית', sig5: 'קדמת החדר, שמאל', sig6: 'קדמת החדר, ימין',
  desk: 'שולחן', shelf: 'מדף', light: 'תאורה', rug: 'שטיח',
}

/** The marker of an empty slot: a dashed footprint on the floor, or a dashed frame on a wall. */
function EmptyMarker({ p }: { p: Placement }) {
  const a = ITEM_ANCHOR
  const cy = p.gz > 0 ? a.y - 14 : p.kind === 'floor' ? a.y : 58
  const stroke = { stroke: 'currentColor', strokeWidth: STROKE * 1.4, strokeDasharray: '5 4', fill: mix('currentColor', 'transparent', 88) }
  return (
    <g className="rpg-slot-empty">
      {p.gz > 0
        ? <circle cx={a.x} cy={a.y - 14} r={16} {...stroke} />
        : p.kind === 'floor'
        ? <polygon points={isoBox(-0.9, -0.9, 0, 1.8, 1.8, 0).top} {...stroke} />
        : <rect x={18} y={22} width={84} height={72} rx={6} {...stroke} />}
      <g stroke="currentColor" strokeWidth={3} strokeLinecap="round">
        <line x1={a.x - 7} y1={cy} x2={a.x + 7} y2={cy} />
        <line x1={a.x} y1={cy - 7} x2={a.x} y2={cy + 7} />
      </g>
    </g>
  )
}

export interface TowerViewProps {
  classId: ClassId
  /** The stored events and register; what shows is filtered by visibleItems (owned, usable by the class). */
  rpg: EquipSource
  /** false: everything still (reduced motion, thumbnails). */
  animate: boolean
  mood?: CompanionMood
  /** Slots and the companion become buttons. */
  onSlot?: (slot: SlotId) => void
  onCompanion?: () => void
  /** Show the empty-slot markers. */
  showEmpty?: boolean
  label?: string
  className?: string
}

/**
 * The equip drop-in: an item that newly appears in a slot (bought into it, or placed) falls into place and
 * settles with a small bounce. Only for the interactive tower (`enabled`), never at mount, never under reduced
 * motion. The slot's data and buttons change at once; only the picture moves (its `.rpg-drop` wrapper).
 */
function useEquipDrop(shown: Partial<Record<SlotId, string>>, enabled: boolean) {
  const svg = useRef<SVGSVGElement>(null)
  const reduced = useMotionReduced()
  const prev = useRef<Partial<Record<SlotId, string>> | null>(null)
  const sig = SLOT_IDS.map(sl => shown[sl] ?? '').join('|')
  useLayoutEffect(() => {
    const before = prev.current
    prev.current = { ...shown }
    if (!before || !enabled || reduced || !svg.current) return
    const as = SLOT_IDS.filter(sl => shown[sl] && shown[sl] !== before[sl]).map(sl =>
      play(svg.current!.querySelector(`[data-slot="${sl}"] .rpg-drop`), [
        { transform: 'translateY(-48px)', opacity: 0 },
        { transform: 'translateY(0)', opacity: 1, offset: 0.55 },
        { transform: 'translateY(-7px)', offset: 0.76 },
        { transform: 'translateY(0)' },
      ], { duration: ms(dur.slow * 1.5), easing: cssEase(ease.out), fill: 'backwards' }))
    return () => as.forEach(a => a?.cancel())
  }, [sig])
  return svg
}

const activate = (fn: () => void) => (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn() } }

/** The isometric tower room of a class: the shell, the class's background, the equipped items and the companion (spec 5.5). */
export function TowerView({ classId, rpg, animate, mood = 'idle', onSlot, onCompanion, showEmpty, label, className }: TowerViewProps) {
  const art = useClassArt(classId)
  const palette = CLASSES[classId].palette
  const shown = visibleItems(classId, rpg)
  const svg = useEquipDrop(shown, animate && !!onSlot)
  if (!art) return <svg className={`rpg-art rpg-tower-loading${className ? ` ${className}` : ''}`} viewBox={ROOM_VIEWBOX} role="img" aria-label={label ?? CLASSES[classId].tower} aria-busy="true" />
  type Layer = { key: string; depth: number; node: ReactNode }
  const layers: Layer[] = []
  /** Keyboard and screen-reader targets, in logical slot order (review M-5); the pictures stay in painter's order. */
  const focusables: ReactNode[] = []
  const focusRing = (key: string, p: Placement, box: [number, number, number, number], props: { label: string; act: () => void; testid?: string; slot?: SlotId }) => {
    const [x, y, w, h] = box
    focusables.push(
      <g key={key} className="rpg-focus" role="button" tabIndex={0} aria-label={props.label} data-focus-slot={props.slot ?? key}
        onClick={props.act} onKeyDown={activate(props.act)}>
        <rect transform={placeTransform(p)} x={x} y={y} width={w} height={h} rx={8} />
      </g>,
    )
  }
  for (const slot of SLOT_IDS) {
    const p = SLOT_PLACEMENT[slot]
    const id = shown[slot]
    const Item = id ? (SHARED_ART[id] ?? art.items[id]) : undefined
    if (!Item && !showEmpty) continue
    const name = id ? findItem(id)!.name : `${SLOT_LABEL[slot]}: ריק`
    const body = Item ? <Item palette={palette} animate={animate} /> : <EmptyMarker p={p} />
    const node = onSlot ? (
      <g key={slot} className={`rpg-slot${Item ? '' : ' is-empty'}`} data-slot={slot} data-item={id} onClick={() => onSlot(slot)} aria-hidden="true">
        <title>{name}</title>
        <g transform={placeTransform(p)}><g className="rpg-drop">{body}</g></g>
      </g>
    ) : <g key={slot} data-slot={slot} data-item={id} transform={placeTransform(p)} aria-hidden="true">{body}</g>
    if (onSlot) {
      const box: [number, number, number, number] = p.gz > 0 ? [36, 50, 48, 62] : p.kind === 'floor' ? [18, 6, 84, 100] : [8, 8, 104, 92]
      focusRing(slot, p, box, { slot, label: id ? `${name} (${SLOT_LABEL[slot]})` : `${SLOT_LABEL[slot]}: מקום ריק, לפתוח את החנות`, act: () => onSlot(slot) })
    }
    // the rug lies under everything; the hanging light is drawn over the floor
    const depth = slot === 'rug' ? -0.5 : slot === 'light' ? 100 : depthOf(p)
    layers.push({ key: slot, depth, node })
  }
  const C = art.Companion
  const companion = (
    <g transform={placeTransform(COMPANION_PLACEMENT)}>
      <C palette={palette} animate={animate} mood={mood} />
    </g>
  )
  layers.push({
    key: 'companion', depth: depthOf(COMPANION_PLACEMENT),
    node: onCompanion ? <g key="companion" className="rpg-companion" data-testid="companion" onClick={onCompanion} aria-hidden="true">{companion}</g> : <g key="companion" aria-hidden="true">{companion}</g>,
  })
  if (onCompanion) focusRing('companion', COMPANION_PLACEMENT, [26, 18, 68, 88], { label: `${CLASSES[classId].companion}: ללטף`, act: onCompanion })
  layers.sort((a, b) => a.depth - b.depth)
  return (
    <svg ref={svg} className={`rpg-art rpg-tower${animate ? ' rpg-animate' : ''}${className ? ` ${className}` : ''}`} viewBox={ROOM_VIEWBOX} role={onSlot ? 'group' : 'img'} aria-label={label ?? CLASSES[classId].tower} data-class={classId}>
      <g aria-hidden="true">
        <RoomFrame palette={palette} />
        <art.Background palette={palette} animate={animate} />
      </g>
      {layers.map(l => <g key={l.key}>{l.node}</g>)}
      {focusables.length > 0 && <g className="rpg-focus-layer">{focusables}</g>}
    </svg>
  )
}

/** One item alone in its local box (the shop's preview). */
export function ItemPreview({ itemId, classId }: { itemId: string; classId: ClassId }) {
  const item = findItem(itemId)
  const owner: ClassId = item && item.classId !== 'shared' ? item.classId : classId
  const art = useClassArt(owner)
  const Item = SHARED_ART[itemId] ?? art?.items[itemId]
  const palette = CLASSES[owner].palette
  const light = item?.slot === 'light'
  return (
    <svg className="rpg-art rpg-preview" viewBox={light ? '0 20 120 140' : '0 0 120 120'} aria-hidden="true">
      {Item ? <Item palette={palette} animate={false} /> : null}
    </svg>
  )
}
