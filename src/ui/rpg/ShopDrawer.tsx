import { m } from 'motion/react'
import { useEffect, useState, type MouseEvent } from 'react'
import { findItem, itemsForClass } from '../../rpg/catalog'
import type { ItemDef, SlotId } from '../../rpg/types'
import { useDialog } from '../account/useDialog'
import { Coin } from './HeaderBar'
import { shownEquipped } from '../../rpg/shown'
import { useRpg } from './RpgContext'
import { ItemPreview, SLOT_LABEL } from './TowerView'
import { useMotionReduced } from '../motion/reduced'
import { spring } from '../motion/tokens'
import { pulse, useAnimateOn } from './feel'
import { CoinBurst, type Burst } from './feelLazy'

/**
 * The drawer's entrance: a spring from the screen's edge (the drawer sits at the inline end, the left in RTL).
 * spring.soft with a little more bounce, so the panel visibly settles; Motion (reducedMotion="user") turns
 * the movement off under reduced motion and keeps only the fade.
 */
const DRAWER_SPRING = { ...spring.soft, bounce: 0.18 }
/** Where the drawer starts: a little off its edge (the inline end: left in RTL, right in LTR). */
const drawerFrom = () => (typeof document !== 'undefined' && document.documentElement.dir === 'ltr' ? 1 : -1) * 64

/** Selling asks first (review M-8). */
export const confirmSale = (name: string, refund: number): boolean => window.confirm(`למכור את ${name} ב-${refund} מטבעות?`)

const WHY: Record<string, string> = { funds: 'חסרים מטבעות', negative: 'היתרה שלילית', 'other-class': 'של מחלקה אחרת', unknown: 'לא זמין' }

/** The shop (spec 5.5): every item of the class and the shared furniture, or only those of one slot. */
export function ShopDrawer({ slot, onSlot, onClose }: { slot: SlotId | null; onSlot: (s: SlotId | null) => void; onClose: () => void }) {
  const panel = useDialog(onClose)
  const { state, save, canBuy, buy, sell, equip, unequip } = useRpg()
  const [msg, setMsg] = useState<string | null>(null)
  // after an action the row's buttons change: focus stays in the row, on its first enabled button (review M-2)
  const [focusItem, setFocusItem] = useState<string | null>(null)
  useEffect(() => {
    if (!focusItem || !panel.current) return
    const row = panel.current.querySelector<HTMLElement>(`li[data-item="${focusItem}"]`)
    ;(row?.querySelector<HTMLElement>('.rpg-shop-actions button:not([disabled])') ?? row)?.focus()
    setFocusItem(null)
  }, [save, focusItem, panel])
  const done = (id: string, text: string) => { setMsg(text); setFocusItem(id) }
  // a purchase: coins scatter from the buy button (decoration; the purchase is saved by then)
  const [burst, setBurst] = useState<Burst | null>(null)
  const scatter = (e: MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    setBurst(b => ({ id: (b?.id ?? 0) + 1, x: r.left + r.width / 2, y: r.top + r.height / 2 }))
  }
  const reduced = useMotionReduced()
  const balanceRef = useAnimateOn<HTMLSpanElement>(state.balance, el => pulse(el, 1.15))
  // what the slots show (owned, usable by the class), never the raw register (review I-1)
  const shown = shownEquipped(save.rpg, state.cls.id)
  const items = itemsForClass(state.cls.id).filter(i => slot === null || i.slot === slot)
  const row = (i: ItemDef) => {
    const owned = state.owned.has(i.id)
    const equipped = shown[i.slot] === i.id
    const check = canBuy(i.id)
    return (
      <li key={i.id} tabIndex={-1} className={`rpg-shop-item${owned ? ' owned' : ''}${equipped ? ' equipped' : ''}`} data-item={i.id}>
        <div className="rpg-shop-preview"><ItemPreview itemId={i.id} classId={state.cls.id} /></div>
        <div className="rpg-shop-body">
          <p className="rpg-shop-name">{i.name}</p>
          <p className="muted rpg-shop-desc">{i.desc}</p>
          <p className="rpg-shop-meta">
            <span className="rpg-price"><Coin size={14} /><span className="mono">{i.price}</span></span>
            <span className="muted">· {SLOT_LABEL[i.slot]}</span>
            {equipped ? <span className="rpg-tag on">מוצב</span> : owned ? <span className="rpg-tag">בבעלותך</span> : null}
          </p>
          <div className="row rpg-shop-actions">
            {!owned && (
              <button className="btn" disabled={!check.ok} onClick={e => { buy(i.id); done(i.id, `נקנה: ${i.name}`); scatter(e) }}
                aria-label={`קנייה: ${i.name}, ${i.price} מטבעות${check.ok ? '' : ` (לא זמין: ${WHY[check.reason] ?? ''})`}`}>
                {check.ok ? 'קנייה' : WHY[check.reason] ?? 'קנייה'}
              </button>
            )}
            {owned && !equipped && <button className="btn" onClick={() => { equip(i.id); done(i.id, `הוצב: ${i.name}`) }} aria-label={`הצבה: ${i.name}`}>הצבה</button>}
            {equipped && <button className="btn ghost" onClick={() => { unequip(i.slot); done(i.id, `הורד: ${i.name}`) }} aria-label={`הורדה: ${i.name}`}>הורדה</button>}
            {owned && <button className="btn ghost danger" onClick={() => {
              const refund = state.refund(i.id)
              if (!confirmSale(i.name, refund)) return
              sell(i.id); done(i.id, `נמכר: ${i.name} (+${refund})`)
            }} aria-label={`מכירה: ${i.name}, ${state.refund(i.id)} מטבעות בחזרה`}>מכירה <span className="mono">+{state.refund(i.id)}</span></button>}
          </div>
        </div>
      </li>
    )
  }
  const filterName = slot ? (findItem(shown[slot] ?? '')?.name ?? SLOT_LABEL[slot]) : null
  return (
    <div className="overlay rpg-drawer-overlay" onClick={onClose}>
      <m.aside className="rpg-drawer" ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="shop-title" data-testid="shop" onClick={e => e.stopPropagation()}
        initial={{ x: reduced ? 0 : drawerFrom(), opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ x: DRAWER_SPRING, opacity: { duration: 0.15 } }}>
        <header className="rpg-drawer-head">
          <h2 id="shop-title">חנות</h2>
          <span className={`rpg-balance${state.balance < 0 ? ' negative' : ''}`} ref={balanceRef}><Coin size={16} /><span className="mono" data-testid="shop-balance">{state.balance}</span><span className="sr-only">מטבעות</span></span>
          <button className="btn ghost rpg-close" onClick={onClose} aria-label="סגירת החנות">✕</button>
        </header>
        {slot && (
          <p className="rpg-filter">מציג: <strong>{SLOT_LABEL[slot]}</strong>{filterName && filterName !== SLOT_LABEL[slot] ? ` (${filterName})` : ''} <button className="btn ghost" onClick={() => onSlot(null)}>הכול</button></p>
        )}
        {state.balance < 0 && <p className="err rpg-neg">היתרה שלילית (קניות בשני מכשירים). אפשר לקנות שוב כשתרוויח מטבעות.</p>}
        <p role="status" className="ok rpg-shop-msg">{msg}</p>
        <ul className="rpg-shop-list">{items.map(row)}</ul>
        <CoinBurst burst={burst} />
      </m.aside>
    </div>
  )
}
