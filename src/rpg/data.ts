import { DEFAULT_CLASS, findItem, usableBy } from './catalog'
import { MAX_EARNED_FLOOR, MAX_XP_FLOOR } from './derive'
import { ownership } from './ownership'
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
 * Each slot keeps only a catalog item of that slot that `owned` holds and the class can use (its own signature
 * items, or shared ones; `classId` undefined means the default class); anything else becomes null (review I-1).
 */
export function cleanEquipped(v: unknown, owned: Set<string>, classId: ClassId | undefined): Equipped {
  const out = emptyEquipped()
  if (!isObj(v)) return out
  const cls = classId ?? DEFAULT_CLASS
  for (const slot of SLOT_IDS) {
    const id = v[slot]
    const item = typeof id === 'string' ? findItem(id) : undefined
    if (item && item.slot === slot && owned.has(item.id) && usableBy(item, cls)) out[slot as SlotId] = item.id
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
  const owned = ownership({ purchases, sales }).owned
  const r: RpgData = {
    purchases, sales,
    equipped: cleanEquipped(v.equipped, owned, isClass(v.classId) ? v.classId : undefined),
    xpFloor: floor(v.xpFloor, MAX_XP_FLOOR),
    earnedFloor: floor(v.earnedFloor, MAX_EARNED_FLOOR),
  }
  if (isClass(v.classId)) { r.classId = v.classId; if (finite(v.classAt)) r.classAt = v.classAt }
  if (finite(v.equippedAt)) r.equippedAt = v.equippedAt
  if (typeof v.seenLevel === 'number' && Number.isInteger(v.seenLevel) && v.seenLevel >= 1) r.seenLevel = v.seenLevel
  return canonRpg(r)
}
