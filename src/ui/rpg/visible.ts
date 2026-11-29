import { shownEquipped, type EquipSource } from '../../rpg/shown'
import { SLOT_IDS, type ClassId, type SlotId } from '../../rpg/types'

/** The item id shown in each slot (rpg/shown.ts): a catalog item of that slot, owned, and usable by `classId`. */
export function visibleItems(classId: ClassId, rpg: EquipSource): Partial<Record<SlotId, string>> {
  const eq = shownEquipped(rpg, classId)
  const out: Partial<Record<SlotId, string>> = {}
  for (const slot of SLOT_IDS) { const id = eq[slot]; if (id !== null) out[slot] = id }
  return out
}

export const visibleCount = (classId: ClassId, rpg: EquipSource): number => Object.keys(visibleItems(classId, rpg)).length
