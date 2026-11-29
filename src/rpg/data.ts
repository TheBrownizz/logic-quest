import { findItem } from './catalog'
import { ownership } from './ownership'
import { CLASS_IDS, SLOT_IDS, type ClassId, type Equipped, type RpgData, type RpgEvent, type SlotId } from './types'

/** Normalisation of SaveData.rpg (spec 5.3): every stored value is checked, and the result is canonical. */

export const emptyEquipped = (): Equipped => Object.fromEntries(SLOT_IDS.map(s => [s, null])) as Equipped
export const emptyRpg = (): RpgData => ({ purchases: [], sales: [], equipped: emptyEquipped(), xpFloor: 0, earnedFloor: 0 })

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isClass = (v: unknown): v is ClassId => typeof v === 'string' && (CLASS_IDS as readonly string[]).includes(v)

/** Events united by (itemId, at), sorted by at then itemId. Unknown ids are kept (a newer app may know them); they never count. */
export function unionEvents(...lists: RpgEvent[][]): RpgEvent[] {
  const seen = new Map<string, RpgEvent>()
  for (const e of lists.flat()) seen.set(`${e.at}\u0000${e.itemId}`, { itemId: e.itemId, at: e.at })
  return [...seen.values()].sort((a, b) => a.at - b.at || (a.itemId < b.itemId ? -1 : a.itemId > b.itemId ? 1 : 0))
}

const events = (v: unknown): RpgEvent[] =>
  Array.isArray(v) ? unionEvents(v.filter((e): e is RpgEvent => isObj(e) && typeof e.itemId === 'string' && finite(e.at))) : []

/** Each slot keeps only a catalog item of that slot that `owned` holds; anything else becomes null. */
export function cleanEquipped(v: unknown, owned: Set<string>): Equipped {
  const out = emptyEquipped()
  if (!isObj(v)) return out
  for (const slot of SLOT_IDS) {
    const id = v[slot]
    if (typeof id === 'string' && findItem(id)?.slot === slot && owned.has(id)) out[slot as SlotId] = id
  }
  return out
}

/** Builds the canonical object (fixed key order, no undefined keys). */
export function canonRpg(r: RpgData): RpgData {
  const out: RpgData = { purchases: r.purchases, sales: r.sales, equipped: r.equipped, xpFloor: r.xpFloor, earnedFloor: r.earnedFloor }
  if (r.classId !== undefined) { out.classId = r.classId; if (r.classAt !== undefined) out.classAt = r.classAt }
  if (r.equippedAt !== undefined) out.equippedAt = r.equippedAt
  if (r.seenLevel !== undefined) out.seenLevel = r.seenLevel
  return canonOrder(out)
}

const ORDER: (keyof RpgData)[] = ['classId', 'classAt', 'purchases', 'sales', 'equipped', 'equippedAt', 'xpFloor', 'earnedFloor', 'seenLevel']
const canonOrder = (r: RpgData): RpgData => Object.fromEntries(ORDER.filter(k => r[k] !== undefined).map(k => [k, r[k]])) as unknown as RpgData

/** A stored rpg value, checked: bad fields are dropped or reset, never the whole save. */
export function normalizeRpg(v: unknown): RpgData {
  if (!isObj(v)) return emptyRpg()
  const purchases = events(v.purchases), sales = events(v.sales)
  const owned = ownership({ purchases, sales }).owned
  const r: RpgData = {
    purchases, sales,
    equipped: cleanEquipped(v.equipped, owned),
    xpFloor: finite(v.xpFloor) && v.xpFloor > 0 ? v.xpFloor : 0,
    earnedFloor: finite(v.earnedFloor) && v.earnedFloor > 0 ? v.earnedFloor : 0,
  }
  if (isClass(v.classId)) { r.classId = v.classId; if (finite(v.classAt)) r.classAt = v.classAt }
  if (finite(v.equippedAt)) r.equippedAt = v.equippedAt
  if (typeof v.seenLevel === 'number' && Number.isInteger(v.seenLevel) && v.seenLevel >= 1) r.seenLevel = v.seenLevel
  return canonRpg(r)
}
