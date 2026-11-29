import type { KeyboardEvent, ReactNode } from 'react'
import { COMPANION_PLACEMENT, ITEM_ANCHOR, ROOM_VIEWBOX, SLOT_PLACEMENT, STROKE, depthOf, isoBox, mix, placeTransform, type Placement } from '../../rpg/art/iso'
import { RoomFrame, SHARED_ART } from '../../rpg/art/shared'
import { CLASSES, findItem } from '../../rpg/catalog'
import { visibleItems } from './visible'
import { CLASS_ART } from '../../rpg/classes'
import { SLOT_IDS, type ClassId, type CompanionMood, type Equipped, type SlotId } from '../../rpg/types'

export { visibleItems }

export const SLOT_LABEL: Record<SlotId, string> = {
  sig1: 'הקיר השמאלי', sig2: 'הקיר הימני', sig3: 'פינה שמאלית', sig4: 'פינה ימנית', sig5: 'קדמת החדר', sig6: 'ליד החלון',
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
  equipped: Equipped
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

const activate = (fn: () => void) => (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn() } }

/** The isometric tower room of a class: the shell, the class's background, the equipped items and the companion (spec 5.5). */
export function TowerView({ classId, equipped, animate, mood = 'idle', onSlot, onCompanion, showEmpty, label, className }: TowerViewProps) {
  const art = CLASS_ART[classId]
  const palette = CLASSES[classId].palette
  const shown = visibleItems(classId, equipped)
  type Layer = { key: string; depth: number; node: ReactNode }
  const layers: Layer[] = []
  for (const slot of SLOT_IDS) {
    const p = SLOT_PLACEMENT[slot]
    const id = shown[slot]
    const Item = id ? (SHARED_ART[id] ?? art.items[id]) : undefined
    if (!Item && !showEmpty) continue
    const name = id ? findItem(id)!.name : `${SLOT_LABEL[slot]}: ריק`
    const body = Item ? <Item palette={palette} animate={animate} /> : <EmptyMarker p={p} />
    const node = onSlot ? (
      <g key={slot} className={`rpg-slot${Item ? '' : ' is-empty'}`} data-slot={slot} data-item={id} role="button" tabIndex={0}
        aria-label={id ? `${name} (${SLOT_LABEL[slot]})` : `${SLOT_LABEL[slot]}: מקום ריק, לפתוח את החנות`}
        onClick={() => onSlot(slot)} onKeyDown={activate(() => onSlot(slot))}>
        <title>{name}</title>
        <g transform={placeTransform(p)}>{body}</g>
      </g>
    ) : <g key={slot} data-slot={slot} data-item={id} transform={placeTransform(p)}>{body}</g>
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
    node: onCompanion ? (
      <g key="companion" className="rpg-companion" role="button" tabIndex={0} aria-label={`${CLASSES[classId].companion}: ללטף`} data-testid="companion"
        onClick={onCompanion} onKeyDown={activate(onCompanion)}>{companion}</g>
    ) : <g key="companion">{companion}</g>,
  })
  layers.sort((a, b) => a.depth - b.depth)
  return (
    <svg className={`rpg-art rpg-tower${animate ? ' rpg-animate' : ''}${className ? ` ${className}` : ''}`} viewBox={ROOM_VIEWBOX} role={onSlot ? 'group' : 'img'} aria-label={label ?? CLASSES[classId].tower} data-class={classId}>
      <RoomFrame palette={palette} />
      <art.Background palette={palette} animate={animate} />
      {layers.map(l => <g key={l.key}>{l.node}</g>)}
    </svg>
  )
}

/** One item alone in its local box (the shop's preview). */
export function ItemPreview({ itemId, classId }: { itemId: string; classId: ClassId }) {
  const Item = SHARED_ART[itemId] ?? CLASS_ART[classId].items[itemId] ?? CLASS_ART[findItem(itemId)?.classId as ClassId]?.items[itemId]
  const item = findItem(itemId)
  const palette = CLASSES[item && item.classId !== 'shared' ? item.classId : classId].palette
  const light = item?.slot === 'light'
  return (
    <svg className="rpg-art rpg-preview" viewBox={light ? '0 20 120 140' : '0 0 120 120'} aria-hidden="true">
      {Item ? <Item palette={palette} animate={false} /> : null}
    </svg>
  )
}
