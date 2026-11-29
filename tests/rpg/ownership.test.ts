import { describe, expect, it } from 'vitest'
import { mergeSaves } from '../../src/game/merge'
import { emptySave, parseSave, type SaveData } from '../../src/game/progress'
import { buyItem, canBuy, chooseClass, currentClass, equipItem, sellItem, unequipSlot } from '../../src/rpg/actions'
import { findItem, refundOf } from '../../src/rpg/catalog'
import { shownEarned } from '../../src/rpg/derive'
import { balance, ownership } from '../../src/rpg/ownership'
import { emptyRpg } from '../../src/rpg/data'
import { shownEquipped } from '../../src/rpg/shown'
import type { RpgData } from '../../src/rpg/types'
import { played } from './fixtures'

const ev = (itemId: string, at: number) => ({ itemId, at })
const price = (id: string) => findItem(id)!.price
const TEL = 'theorist.telescope', GLOBE = 'theorist.globe', DESK = 'shared.desk'
/** A save with plenty of coins (stages 1–4 played) and the given rpg fields. */
const rich = (rpg: Partial<RpgData> = {}): SaveData => {
  const s = played({ upto: 8, stars: true, run: 4000 })
  return parseSave({ ...s, rpg: { ...s.rpg, ...rpg } })!
}

describe('ownership(events) (spec 5.9.1)', () => {
  it('a purchase of an item not owned charges the full price', () => {
    const o = ownership({ purchases: [ev(TEL, 1)], sales: [] })
    expect([...o.owned]).toEqual([TEL])
    expect(o.spent).toBe(price(TEL))
    expect(o.refunded).toBe(0)
  })
  it('a purchase of an item already owned is ignored', () => {
    const o = ownership({ purchases: [ev(TEL, 1), ev(TEL, 2)], sales: [] })
    expect(o.spent).toBe(price(TEL))
  })
  it('a sale of an owned item refunds half; a sale of an item not owned is ignored', () => {
    const o = ownership({ purchases: [ev(TEL, 1)], sales: [ev(TEL, 2), ev(TEL, 3), ev(GLOBE, 4)] })
    expect(o.owned.size).toBe(0)
    expect(o.refunded).toBe(refundOf(findItem(TEL)!))
  })
  it('events are taken in time order, whatever order they are stored in', () => {
    const o = ownership({ purchases: [ev(TEL, 5), ev(TEL, 1)], sales: [ev(TEL, 3)] })
    expect([...o.owned]).toEqual([TEL])
    expect(o.spent).toBe(2 * price(TEL))
    expect(o.refunded).toBe(refundOf(findItem(TEL)!))
  })
  it('a sale before any purchase is ignored, so the item can then be bought', () => {
    const o = ownership({ purchases: [ev(TEL, 5)], sales: [ev(TEL, 1)] })
    expect([...o.owned]).toEqual([TEL])
    expect(o.refunded).toBe(0)
  })
  it('an id missing from the catalog is never owned and never charged (Review Focus 5)', () => {
    const o = ownership({ purchases: [ev('gone.item', 1), ev('theorist.nope', 2)], sales: [ev('gone.item', 3)] })
    expect(o.owned.size).toBe(0)
    expect(o.spent).toBe(0)
    expect(o.refunded).toBe(0)
  })
  it('balance = earned − spent + refunded', () => {
    const s = rich({ purchases: [ev(TEL, 1), ev(GLOBE, 2)], sales: [ev(GLOBE, 3)] })
    expect(balance(s)).toBe(shownEarned(s) - price(TEL) - price(GLOBE) + refundOf(findItem(GLOBE)!))
  })
})

describe('prices are stored with each purchase (ruling R2)', () => {
  it('spending and refunds use the stored price, not the catalog\'s current one', () => {
    const o = ownership({ purchases: [{ itemId: TEL, at: 1, price: 999 }], sales: [ev(TEL, 2)] })
    expect(o.spent).toBe(999)
    expect(o.refunded).toBe(499)
  })
  it('the refund follows the price of the purchase being sold, after a re-purchase at another price', () => {
    const o = ownership({ purchases: [{ itemId: TEL, at: 1, price: 100 }, { itemId: TEL, at: 3, price: 300 }], sales: [ev(TEL, 2), ev(TEL, 4)] })
    expect(o.spent).toBe(400)
    expect(o.refunded).toBe(50 + 150)
  })
  it('an old event without a price falls back to the catalog price', () => {
    expect(ownership({ purchases: [ev(TEL, 1)], sales: [] }).spent).toBe(price(TEL))
  })
  it('a stored price does not make an unknown id chargeable', () => {
    expect(ownership({ purchases: [{ itemId: 'gone.item', at: 1, price: 50 }], sales: [] }).spent).toBe(0)
  })
  it('buying records the price paid', () => {
    const s = buyItem(rich(), TEL, 100)
    expect(s.rpg.purchases).toEqual([{ itemId: TEL, at: 100, price: price(TEL) }])
  })
  it('normalisation keeps a valid price and drops a bad one (the catalog price then applies)', () => {
    const s = parseSave({ ...rich(), rpg: { ...emptyRpg(), purchases: [{ itemId: TEL, at: 1, price: 250 }, { itemId: GLOBE, at: 2, price: -5 }, { itemId: DESK, at: 3, price: 'x' }] } })!
    expect(s.rpg.purchases).toEqual([{ itemId: TEL, at: 1, price: 250 }, { itemId: GLOBE, at: 2 }, { itemId: DESK, at: 3 }])
    expect(ownership(s.rpg).spent).toBe(250 + price(GLOBE) + price(DESK))
  })
})

describe('actions', () => {
  it('buy charges once, equips into an empty slot, and is refused when owned', () => {
    const s0 = rich()
    const s1 = buyItem(s0, TEL, 100)
    expect(balance(s1)).toBe(balance(s0) - price(TEL))
    expect(s1.rpg.equipped.sig6).toBe(TEL)
    expect(canBuy(s1, TEL)).toEqual({ ok: false, reason: 'owned' })
    expect(buyItem(s1, TEL, 200)).toBe(s1)
  })
  it('buy is refused for unknown ids, another class, or too few coins', () => {
    expect(canBuy(rich(), 'nope.x')).toEqual({ ok: false, reason: 'unknown' })
    expect(canBuy(rich(), 'vlsi.stepper')).toEqual({ ok: false, reason: 'other-class' })
    expect(canBuy(emptySave(), DESK)).toEqual({ ok: false, reason: 'funds' })
  })
  it('a negative balance blocks buying, even a cheap item (spec 5.9.2)', () => {
    const s = played({ upto: 1, stars: false, run: 0 })
    const many = ['theorist.telescope', 'theorist.astrolabe', 'theorist.chalkboard', 'theorist.globe', 'theorist.candle'].map((id, i) => ev(id, i + 1))
    const neg = parseSave({ ...s, rpg: { ...s.rpg, purchases: many } })!
    expect(balance(neg)).toBeLessThan(0)
    expect(canBuy(neg, 'shared.rug')).toEqual({ ok: false, reason: 'negative' })
  })
  it('sell refunds half and unequips; selling something not owned does nothing', () => {
    const s1 = buyItem(rich(), TEL, 100)
    const s2 = sellItem(s1, TEL, 200)
    expect(balance(s2)).toBe(balance(s1) + refundOf(findItem(TEL)!))
    expect(s2.rpg.equipped.sig6).toBeNull()
    expect(sellItem(s2, TEL, 300)).toBe(s2)
    expect(balance(buyItem(s2, TEL, 400))).toBe(balance(s2) - price(TEL)) // can buy again
  })
  it('equip only owned items of the current class or shared; unequip empties the slot', () => {
    let s = buyItem(buyItem(rich(), DESK, 1), GLOBE, 2)
    s = unequipSlot(s, 'desk', 3)
    expect(s.rpg.equipped.desk).toBeNull()
    s = equipItem(s, DESK, 4)
    expect(s.rpg.equipped.desk).toBe(DESK)
    expect(equipItem(s, TEL, 5)).toBe(s) // not owned
  })
  it('switching class unequips the old signature items, keeps them owned, keeps the furniture', () => {
    let s = buyItem(buyItem(rich(), DESK, 1), GLOBE, 2)
    expect(currentClass(s)).toBe('theorist')
    s = chooseClass(s, 'rf', 10)
    expect(currentClass(s)).toBe('rf')
    expect(s.rpg.equipped.sig4).toBeNull()
    expect(s.rpg.equipped.desk).toBe(DESK)
    expect(ownership(s.rpg).owned.has(GLOBE)).toBe(true)
    expect(equipItem(s, GLOBE, 11)).toBe(s) // another class's item cannot be equipped
    const sold = sellItem(s, GLOBE, 12) // but it can be sold from the profile
    expect(ownership(sold.rpg).owned.has(GLOBE)).toBe(false)
  })
})

describe('two devices (Review Focus 1)', () => {
  const base = rich()
  it('both buy the same item offline: one charge, owned', () => {
    const a = buyItem(base, TEL, 100), b = buyItem(base, TEL, 105)
    for (const m of [mergeSaves(a, b), mergeSaves(b, a)]) {
      expect(ownership(m.rpg).owned.has(TEL)).toBe(true)
      expect(balance(m)).toBe(balance(base) - price(TEL))
    }
  })
  it('one sells while the other buys it again later: the later buy charges, the item is owned', () => {
    const owned = buyItem(base, TEL, 100)
    const a = sellItem(owned, TEL, 200) // device A sells
    const b = owned // device B still sees it owned and buys nothing; then B buys another item
    const b2 = buyItem(b, GLOBE, 150)
    for (const m of [mergeSaves(a, b2), mergeSaves(b2, a)]) {
      const o = ownership(m.rpg)
      expect(o.owned.has(TEL)).toBe(false)
      expect(o.owned.has(GLOBE)).toBe(true)
      expect(balance(m)).toBe(balance(base) - price(TEL) + refundOf(findItem(TEL)!) - price(GLOBE))
      expect(m.rpg.equipped.sig6).toBeNull() // a sold item is never left equipped
    }
  })
  it('both sell the same item: one refund (no free coins)', () => {
    const owned = buyItem(base, TEL, 100)
    const a = sellItem(owned, TEL, 200), b = sellItem(owned, TEL, 210)
    const m = mergeSaves(a, b)
    expect(balance(m)).toBe(balance(base) - price(TEL) + refundOf(findItem(TEL)!))
    expect(m).toEqual(mergeSaves(b, a))
  })
  it('a sale on one device and a re-purchase on the other after it: owned, charged twice, refunded once', () => {
    const owned = buyItem(base, TEL, 100)
    const a = sellItem(owned, TEL, 200)
    const merged = mergeSaves(a, owned)
    const rebuy = buyItem(merged, TEL, 300)
    const m = mergeSaves(rebuy, a)
    expect(ownership(m.rpg).owned.has(TEL)).toBe(true)
    expect(balance(m)).toBe(balance(base) - 2 * price(TEL) + refundOf(findItem(TEL)!))
  })
  it('spending the same coins on two devices can go negative; nothing is taken back', () => {
    const s = played({ upto: 3, stars: false, run: 0 })
    const coins = balance(s)
    const a = buyItem(buyItem(s, DESK, 1), 'shared.shelf', 2)
    const b = buyItem(buyItem(buyItem(s, 'shared.light', 3), 'shared.rug', 4), 'theorist.books', 5)
    expect(ownership(a.rpg).owned.size).toBe(2)
    expect(ownership(b.rpg).owned.size).toBe(3)
    const m = mergeSaves(a, b)
    expect(ownership(m.rpg).owned.size).toBe(5)
    expect(balance(m)).toBe(coins - 80 - 60 - 50 - 40 - 120)
    expect(balance(m)).toBeLessThan(0)
    expect(canBuy(m, 'shared.rug')).toEqual({ ok: false, reason: 'owned' })
    expect(canBuy(m, 'theorist.globe')).toEqual({ ok: false, reason: 'negative' })
  })
  it('an equipped item id that is missing from the catalog is never shown, not charged, and does not crash', () => {
    const s = parseSave({ ...base, rpg: { ...base.rpg, purchases: [ev('removed.item', 5)], equipped: { ...base.rpg.equipped, desk: 'removed.item', sig1: 'removed.item' } } })!
    expect(shownEquipped(s.rpg, currentClass(s)).desk).toBeNull()
    expect(shownEquipped(s.rpg, currentClass(s)).sig1).toBeNull()
    expect(balance(s)).toBe(shownEarned(s))
    expect(() => mergeSaves(s, base)).not.toThrow()
  })
})

describe('auto-equip on buy after review I-1', () => {
  it('a purchase still goes into its empty slot, also after a class switch', () => {
    let s = chooseClass(rich(), 'rf', 1)
    s = buyItem(s, 'rf.dish', 2)
    expect(s.rpg.equipped.sig3).toBe('rf.dish')
    s = buyItem(s, DESK, 3)
    expect(s.rpg.equipped.desk).toBe(DESK)
    expect(parseSave(s)!.rpg.equipped.sig3).toBe('rf.dish') // survives normalisation
  })
  it('a stored item that does not show (sold elsewhere, another class) does not block auto-equip (review I-1)', () => {
    // the raw register holds a desk the events no longer own, and a theorist item while the class is rf
    const s = rich({ classId: 'rf', classAt: 1, purchases: [ev(DESK, 2), ev(GLOBE, 2), ev('theorist.books', 2)], sales: [ev(DESK, 3)], equipped: { ...emptyRpg().equipped, desk: DESK, sig3: 'theorist.books', sig4: GLOBE }, equippedAt: 4 })
    expect(shownEquipped(s.rpg, 'rf').desk).toBeNull()
    const b = buyItem(buyItem(s, 'rf.dish', 10), DESK, 11)
    expect(shownEquipped(b.rpg, 'rf').sig3).toBe('rf.dish')
    expect(shownEquipped(b.rpg, 'rf').desk).toBe(DESK)
    // and an action writes what is shown, so the hidden ones are gone from the register
    expect(b.rpg.equipped.sig4).toBeNull()
    // equip/unequip decide on what is shown too
    expect(unequipSlot(s, 'desk', 12)).toBe(s)
    expect(equipItem(b, DESK, 13)).toBe(b)
  })
})
