import { useEffect, useRef, useState } from 'react'
import { itemsForClass } from '../../rpg/catalog'
import type { CompanionMood, SlotId } from '../../rpg/types'
import { useReducedMotion } from '../lessons/useReducedMotion'
import { hrefs } from '../router'
import { Coin } from './HeaderBar'
import { useRpg } from './RpgContext'
import { ShopDrawer } from './ShopDrawer'
import { TowerView, visibleItems } from './TowerView'
import './rpg.css'

/** #/tower (spec 5.5): the class's isometric room, the companion, and the shop. */
export function TowerScreen() {
  const { state, save, celebrate } = useRpg()
  const animate = !useReducedMotion()
  const [shop, setShop] = useState<{ slot: SlotId | null } | null>(null)
  const [mood, setMood] = useState<CompanionMood>('idle')
  const timer = useRef<ReturnType<typeof setTimeout>>()
  const play = (m: CompanionMood, ms: number) => { clearTimeout(timer.current); setMood(m); timer.current = setTimeout(() => setMood('idle'), ms) }
  const seen = useRef(celebrate)
  useEffect(() => { if (celebrate !== seen.current) { seen.current = celebrate; play('celebrate', 3000) } }, [celebrate])
  useEffect(() => () => clearTimeout(timer.current), [])
  const cls = state.cls
  const shown = Object.keys(visibleItems(cls.id, save.rpg.equipped)).length
  const total = itemsForClass(cls.id).length
  return (
    <section className="rpg-tower-screen">
      <a className="back" href={hrefs.map}>→ למפה</a>
      <div className="rpg-tower-head">
        <div>
          <h1 className="title">המגדל שלי</h1>
          <p className="muted">{cls.tower} · {cls.name} · <span className="mono">{shown}/{total}</span> פריטים</p>
        </div>
        <div className="row">
          <span className={`rpg-balance${state.balance < 0 ? ' negative' : ''}`}><Coin size={18} /><span className="mono" data-testid="tower-balance">{state.balance}</span><span className="sr-only">מטבעות</span></span>
          <button className="btn primary rpg-shop-btn" onClick={() => setShop({ slot: null })} data-testid="open-shop">חנות</button>
        </div>
      </div>
      <div className="rpg-tower-stage">
        <TowerView classId={cls.id} equipped={save.rpg.equipped} animate={animate} mood={mood} showEmpty
          onSlot={slot => setShop({ slot })} onCompanion={() => play('react', 1300)}
          label={`${cls.tower}: ${shown} מתוך ${total} פריטים`} />
      </div>
      <p className="muted rpg-tower-tip">לחיצה על מקום ריק פותחת את הפריטים שמתאימים לו. לחיצה על {cls.companion} מעוררת אותו.</p>
      {shop && <ShopDrawer slot={shop.slot} onSlot={slot => setShop({ slot })} onClose={() => setShop(null)} />}
    </section>
  )
}
