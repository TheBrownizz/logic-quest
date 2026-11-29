import { findItem } from './catalog'
import { MAX_EARNED_FLOOR, MAX_XP_FLOOR } from './derive'
import { CLASS_IDS, SLOT_IDS, type ClassId, type Equipped, type PurchaseEvent, type RpgData, type RpgEvent, type SlotId } from './types'

/** Normalisation of SaveData.rpg (spec 5.3): every stored value is checked, and the result is canonical. */

export const emptyEquipped = (): Equipped => Object.fromEntries(SLOT_IDS.map(s => [s, null])) as Equipped
export const emptyRpg = (): RpgData => ({ purchases: [], sales: [], equipped: emptyEquipped(), xpFloor: 0, earnedFloor: 0 })

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isClass = (v: unknown): v is ClassId => typeof v === 'string' && (CLASS_IDS as readonly string[]).includes(v)

/** Events united by (itemId, at), sorted by at then itemId. Unknown ids are kept (a newer app may know them); they never count. */
export function unionEvents<E extends PurchaseEvent>(...lists: E[][]): E[] {
  const seen = new Map<string, PurchaseEvent>()
  for (const e of lists.flat()) {
    const k = `${e.at}\u0000${e.itemId}`
    const prev = seen.get(k)
    // the same purchase seen twice: a stored price beats none, then the lower one (deterministic either way round)
    const price = prev === undefined ? e.price : prev.price === undefined ? e.price : e.price === undefined ? prev.price : Math.min(prev.price, e.price)
    seen.set(k, { itemId: e.itemId, at: e.at, ...(price !== undefined ? { price } : {}) })
  }
  return [...seen.values()].sort((a, b) => a.at - b.at || (a.itemId < b.itemId ? -1 : a.itemId > b.itemId ? 1 : 0)) as E[]
}

/** Valid events only; a purchase keeps its price when it is a finite number ≥ 0 (otherwise the catalog price applies). */
function events(v: unknown, withPrice: boolean): PurchaseEvent[] {
  if (!Array.isArray(v)) return []
  return unionEvents(v.filter((e): e is Record<string, unknown> & RpgEvent => isObj(e) && typeof e.itemId === 'string' && finite(e.at))
    .map(e => ({ itemId: e.itemId, at: e.at, ...(withPrice && finite(e.price) && e.price >= 0 ? { price: e.price } : {}) })))
}

/**
 * The stored shape of `equipped`, and nothing more: per known slot a string or null. A catalog id in the wrong
 * slot is dropped (that never becomes valid). Ownership and class are not checked here: they depend on state a
 * later merge may change, so they are applied when the register is read (shownEquipped, review I-1).
 */
export function shapeEquipped(v: unknown): Equipped {
  const out = emptyEquipped()
  if (!isObj(v)) return out
  for (const slot of SLOT_IDS) {
    const id = v[slot]
    if (typeof id !== 'string' || id === '') continue
    const item = findItem(id)
    if (item && item.slot !== slot) continue
    out[slot as SlotId] = id
  }
  return out
}

const floor = (v: unknown, max: number): number => (finite(v) && v > 0 ? Math.min(v, max) : 0)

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
  const purchases = events(v.purchases, true), sales: RpgEvent[] = events(v.sales, false)
  const r: RpgData = {
    purchases, sales,
    equipped: shapeEquipped(v.equipped),
    xpFloor: floor(v.xpFloor, MAX_XP_FLOOR),
    earnedFloor: floor(v.earnedFloor, MAX_EARNED_FLOOR),
  }
  if (isClass(v.classId)) { r.classId = v.classId; if (finite(v.classAt)) r.classAt = v.classAt }
  if (finite(v.equippedAt)) r.equippedAt = v.equippedAt
  if (typeof v.seenLevel === 'number' && Number.isInteger(v.seenLevel) && v.seenLevel >= 1) r.seenLevel = v.seenLevel
  return canonRpg(r)
}
