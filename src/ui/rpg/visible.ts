import { findItem, usableBy } from '../../rpg/catalog'
import { SLOT_IDS, type ClassId, type Equipped, type SlotId } from '../../rpg/types'

/** The item id shown in each slot: equipped, in the catalog, and usable by `classId` (another class's items stay off). */
export function visibleItems(classId: ClassId, equipped: Equipped): Partial<Record<SlotId, string>> {
  const out: Partial<Record<SlotId, string>> = {}
  for (const slot of SLOT_IDS) {
    const id = equipped[slot]
    const item = id ? findItem(id) : undefined
    if (item && item.slot === slot && usableBy(item, classId)) out[slot] = item.id
  }
  return out
}

export const visibleCount = (classId: ClassId, equipped: Equipped): number => Object.keys(visibleItems(classId, equipped)).length
