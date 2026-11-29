import type { SaveData } from '../game/progress'
import { findItem, refundOf } from './catalog'
import { shownEarned } from './derive'
import type { RpgData, RpgEvent } from './types'

export interface Ownership {
  /** Items owned after each item's last event. Only catalog ids. */
  owned: Set<string>
  /** Coins charged by purchases that took effect. */
  spent: number
  /** Coins refunded by sales that took effect. */
  refunded: number
}

/** The one order of events: by time, a purchase before a sale at the same moment, then by id. */
export function eventOrder(purchases: RpgEvent[], sales: RpgEvent[]): { kind: 'buy' | 'sell'; e: RpgEvent }[] {
  const all = [...purchases.map(e => ({ kind: 'buy' as const, e })), ...sales.map(e => ({ kind: 'sell' as const, e }))]
  return all.sort((a, b) => a.e.at - b.e.at || (a.kind === b.kind ? 0 : a.kind === 'buy' ? -1 : 1) || (a.e.itemId < b.e.itemId ? -1 : a.e.itemId > b.e.itemId ? 1 : 0))
}

/**
 * Ownership by events (spec 5.9.1). Events are taken in time order, per item: buying an item not owned charges
 * its full price; buying one already owned is ignored (two devices bought it); selling an owned item refunds
 * half; selling one not owned is ignored. An id missing from the catalog is never owned or charged.
 */
export function ownership(rpg: Pick<RpgData, 'purchases' | 'sales'>): Ownership {
  const owned = new Set<string>()
  let spent = 0, refunded = 0
  for (const { kind, e } of eventOrder(rpg.purchases, rpg.sales)) {
    const item = findItem(e.itemId)
    if (!item) continue
    if (kind === 'buy' && !owned.has(item.id)) { owned.add(item.id); spent += item.price }
    else if (kind === 'sell' && owned.has(item.id)) { owned.delete(item.id); refunded += refundOf(item) }
  }
  return { owned, spent, refunded }
}

/** Coins to spend: earned (shown, never down) − spent + refunded. May be negative (spec 5.9.2). */
export function balance(save: SaveData): number {
  const o = ownership(save.rpg)
  return shownEarned(save) - o.spent + o.refunded
}
