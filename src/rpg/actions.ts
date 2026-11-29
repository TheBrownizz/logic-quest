import type { SaveData } from '../game/progress'
import { DEFAULT_CLASS, findItem, usableBy } from './catalog'
import { balance, ownership } from './ownership'
import { SIG_SLOTS, type ClassId, type RpgData, type SlotId } from './types'

/** The player's actions on SaveData.rpg. Pure: each returns the same save when the action is not allowed. */

export const currentClass = (s: SaveData): ClassId => s.rpg.classId ?? DEFAULT_CLASS

/** A time for a new event: `now`, or just after the newest event, so (itemId, at) stays unique and ordered. */
function nextAt(r: RpgData, now: number): number {
  const last = Math.max(0, ...r.purchases.map(e => e.at), ...r.sales.map(e => e.at), r.equippedAt ?? 0, r.classAt ?? 0)
  return Math.max(now, last + 1)
}

export type BuyCheck = { ok: true } | { ok: false; reason: 'unknown' | 'owned' | 'other-class' | 'negative' | 'funds' }

export function canBuy(s: SaveData, itemId: string): BuyCheck {
  const item = findItem(itemId)
  if (!item) return { ok: false, reason: 'unknown' }
  if (!usableBy(item, currentClass(s))) return { ok: false, reason: 'other-class' }
  if (ownership(s.rpg).owned.has(itemId)) return { ok: false, reason: 'owned' }
  const b = balance(s)
  if (b < 0) return { ok: false, reason: 'negative' }
  if (b < item.price) return { ok: false, reason: 'funds' }
  return { ok: true }
}

/** Buys the item; it goes into its slot when the slot is empty. */
export function buyItem(s: SaveData, itemId: string, now: number): SaveData {
  if (!canBuy(s, itemId).ok) return s
  const item = findItem(itemId)!
  const at = nextAt(s.rpg, now)
  const rpg: RpgData = { ...s.rpg, purchases: [...s.rpg.purchases, { itemId, at, price: item.price }] }
  if (s.rpg.equipped[item.slot] === null) { rpg.equipped = { ...s.rpg.equipped, [item.slot]: itemId }; rpg.equippedAt = at }
  return { ...s, rpg }
}

/** Sells an owned item (of any class) for half its price; it leaves its slot. */
export function sellItem(s: SaveData, itemId: string, now: number): SaveData {
  const item = findItem(itemId)
  if (!item || !ownership(s.rpg).owned.has(itemId)) return s
  const at = nextAt(s.rpg, now)
  const rpg: RpgData = { ...s.rpg, sales: [...s.rpg.sales, { itemId, at }] }
  if (s.rpg.equipped[item.slot] === itemId) { rpg.equipped = { ...s.rpg.equipped, [item.slot]: null }; rpg.equippedAt = at }
  return { ...s, rpg }
}

/** Puts an owned item of the current class (or shared) into its slot. */
export function equipItem(s: SaveData, itemId: string, now: number): SaveData {
  const item = findItem(itemId)
  if (!item || !usableBy(item, currentClass(s)) || !ownership(s.rpg).owned.has(itemId) || s.rpg.equipped[item.slot] === itemId) return s
  return { ...s, rpg: { ...s.rpg, equipped: { ...s.rpg.equipped, [item.slot]: itemId }, equippedAt: nextAt(s.rpg, now) } }
}

export function unequipSlot(s: SaveData, slot: SlotId, now: number): SaveData {
  if (s.rpg.equipped[slot] === null) return s
  return { ...s, rpg: { ...s.rpg, equipped: { ...s.rpg.equipped, [slot]: null }, equippedAt: nextAt(s.rpg, now) } }
}

/**
 * Chooses a class (spec 5.9.5). The previous class's signature items leave their slots but stay owned (the
 * profile can sell them); shared furniture stays where it is.
 */
export function chooseClass(s: SaveData, classId: ClassId, now: number): SaveData {
  if (s.rpg.classId === classId) return s
  const at = nextAt(s.rpg, now)
  const equipped = { ...s.rpg.equipped }
  let cleared = false
  for (const slot of SIG_SLOTS) if (equipped[slot] !== null) { equipped[slot] = null; cleared = true }
  return { ...s, rpg: { ...s.rpg, classId, classAt: at, equipped, ...(cleared ? { equippedAt: at } : {}) } }
}

/** Records that the player has been shown `level` (the welcome, a level-up). */
export const markSeen = (s: SaveData, level: number): SaveData =>
  s.rpg.seenLevel !== undefined && s.rpg.seenLevel >= level ? s : { ...s, rpg: { ...s.rpg, seenLevel: level } }
