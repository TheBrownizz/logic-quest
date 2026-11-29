import type { SaveData } from '../game/progress'
import { findItem, refundOf } from './catalog'
import { shownEarned } from './derive'
import type { PurchaseEvent, RpgData, RpgEvent } from './types'

export interface Ownership {
  /** Items owned after each item's last event. Only catalog ids. */
  owned: Set<string>
  /** Coins charged by purchases that took effect. */
  spent: number
  /** Coins refunded by sales that took effect. */
  refunded: number
  /** For each owned item, the price paid for it (a sale refunds half of this). */
  paid: Map<string, number>
}

/** The one order of events: by time, a purchase before a sale at the same moment, then by id. */
export function eventOrder(purchases: PurchaseEvent[], sales: RpgEvent[]): { kind: 'buy' | 'sell'; e: PurchaseEvent }[] {
  const all = [...purchases.map(e => ({ kind: 'buy' as const, e })), ...sales.map(e => ({ kind: 'sell' as const, e }))]
  return all.sort((a, b) => a.e.at - b.e.at || (a.kind === b.kind ? 0 : a.kind === 'buy' ? -1 : 1) || (a.e.itemId < b.e.itemId ? -1 : a.e.itemId > b.e.itemId ? 1 : 0))
}

/**
 * Ownership by events (spec 5.9.1). Events are taken in time order, per item: buying an item not owned charges
 * its full price; buying one already owned is ignored (two devices bought it); selling an owned item refunds
 * half; selling one not owned is ignored. An id missing from the catalog is never owned or charged.
 */
export function ownership(rpg: Pick<RpgData, 'purchases' | 'sales'>): Ownership {
  // item id → the price paid for the copy owned now (the stored price, or the catalog's for an old event)
  const paid = new Map<string, number>()
  let spent = 0, refunded = 0
  for (const { kind, e } of eventOrder(rpg.purchases, rpg.sales)) {
    const item = findItem(e.itemId)
    if (!item) continue
    if (kind === 'buy' && !paid.has(item.id)) { const p = e.price ?? item.price; paid.set(item.id, p); spent += p }
    else if (kind === 'sell' && paid.has(item.id)) { refunded += refundOf({ price: paid.get(item.id)! }); paid.delete(item.id) }
  }
  return { owned: new Set(paid.keys()), spent, refunded, paid }
}

/** Coins to spend: earned (shown, never down) − spent + refunded. May be negative (spec 5.9.2). */
export function balance(save: SaveData): number {
  const o = ownership(save.rpg)
  return shownEarned(save) - o.spent + o.refunded
}
