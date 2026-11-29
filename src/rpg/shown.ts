import { DEFAULT_CLASS, findItem, usableBy } from './catalog'
import { emptyEquipped } from './data'
import { ownership } from './ownership'
import { SLOT_IDS, type ClassId, type Equipped, type RpgData } from './types'

/**
 * What each slot shows (spec 5.3, review I-1). The stored `equipped` is a raw last-writer-wins register, so the
 * merge stays associative; ownership and class are applied here, when it is read, never at merge or parse time.
 * A slot shows an item only when it is a catalog item of that slot, owned by the events, and usable by the
 * class (shared, or the class's own). Everything that reads `equipped` goes through this.
 */
export type EquipSource = Pick<RpgData, 'purchases' | 'sales' | 'equipped'>

export function shownEquipped(rpg: EquipSource, classId: ClassId | undefined): Equipped {
  const out = emptyEquipped()
  const owned = ownership(rpg).owned
  const cls = classId ?? DEFAULT_CLASS
  for (const slot of SLOT_IDS) {
    const id = rpg.equipped[slot]
    const item = id ? findItem(id) : undefined
    if (item && item.slot === slot && owned.has(item.id) && usableBy(item, cls)) out[slot] = item.id
  }
  return out
}
