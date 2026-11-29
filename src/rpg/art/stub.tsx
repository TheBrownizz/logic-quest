import type { FC } from 'react'
import { CLASSES, SIGNATURE_ITEMS } from '../catalog'
import type { ArtProps, ClassArt, ClassId, CompanionProps } from '../types'
import { ITEM_ANCHOR, SLOT_PLACEMENT, STROKE, TOKENS } from './iso'
import { FloorShadow, IsoBox, line } from './kit'

/**
 * Placeholder art for a class whose art task has not run yet: a crate (or a framed card, for a wall slot) per
 * item and a round generic companion. Replaced class by class; nothing else imports it.
 */
export function stubArt(classId: ClassId): ClassArt {
  const items: Record<string, FC<ArtProps>> = {}
  for (const item of SIGNATURE_ITEMS.filter(i => i.classId === classId)) {
    const n = item.slot.slice(3)
    const wall = SLOT_PLACEMENT[item.slot].kind !== 'floor'
    items[item.id] = ({ palette }) => wall ? (
      <g data-stub={item.id}>
        <rect x={16} y={24} width={88} height={70} rx={4} fill={palette.secondary} {...line} />
        <rect x={24} y={32} width={72} height={54} rx={2} fill={palette.primary} {...line} />
        <text x={60} y={68} textAnchor="middle" fontSize={26} fill={palette.accent}>{n}</text>
      </g>
    ) : (
      <g data-stub={item.id}>
        <FloorShadow r={0.9} />
        <IsoBox x={-0.7} y={-0.7} w={1.4} d={1.4} h={1.6} fill={palette.primary} top={palette.accent} />
        <text x={ITEM_ANCHOR.x} y={ITEM_ANCHOR.y - 36} textAnchor="middle" fontSize={16} fill={TOKENS.paper}>{n}</text>
      </g>
    )
  }
  const Companion: FC<CompanionProps> = ({ palette }) => (
    <g data-stub-companion={classId}>
      <FloorShadow r={0.7} />
      <circle cx={60} cy={74} r={22} fill={palette.primary} stroke={TOKENS.ink} strokeWidth={STROKE} />
      <circle cx={52} cy={70} r={4} fill={TOKENS.paper} /><circle cx={68} cy={70} r={4} fill={TOKENS.paper} />
      <circle cx={52} cy={71} r={2} fill={TOKENS.ink} /><circle cx={68} cy={71} r={2} fill={TOKENS.ink} />
    </g>
  )
  const Background: FC<ArtProps> = () => <g data-stub-background={CLASSES[classId].id} />
  return { Background, Companion, items }
}
