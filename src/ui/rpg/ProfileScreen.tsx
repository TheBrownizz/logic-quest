import type { CSSProperties } from 'react'
import { CLASSES, findItem, usableBy } from '../../rpg/catalog'
import { rankTitle } from '../../rpg/derive'
import type { ClassId, ItemDef } from '../../rpg/types'
import { useReducedMotion } from '../lessons/useReducedMotion'
import { hrefs } from '../router'
import { Coin } from './HeaderBar'
import { shownEquipped } from '../../rpg/shown'
import { useRpg } from './RpgContext'
import { CompanionArt } from './RpgOverlays'
import { confirmSale } from './ShopDrawer'
import { GrowBar } from './feelLazy'
import { gap } from '../motion/tokens'
import './rpg.css'

const XP_SOURCES: [key: 'rooms' | 'stars' | 'lessons' | 'knowledge' | 'runs' | 'examBest' | 'examPasses', label: string][] = [
  ['rooms', 'חדרים שנפתרו'], ['stars', 'כוכבים נוספים'], ['lessons', 'שיעורים'], ['knowledge', 'קלפי ידע'],
  ['runs', 'שיאים בצינוקים'], ['examBest', 'השיא במבחן הדמה'], ['examPasses', 'מבחני דמה שעברת'],
]

/** #/profile (spec 5.6): class, rank, level, XP and its sources, coins, the inventory and "החלף מחלקה". */
export function ProfileScreen() {
  const { state: s, save, equip, unequip, sell, openPicker } = useRpg()
  const animate = !useReducedMotion()
  const cls = s.cls
  const owned = [...s.owned].map(findItem).filter((i): i is ItemDef => i !== undefined)
  const usable = owned.filter(i => usableBy(i, cls.id))
  const others = owned.filter(i => !usableBy(i, cls.id))
  const shown = shownEquipped(save.rpg, cls.id)
  const pct = Math.round(((s.xp - s.levelStart) / Math.max(1, s.nextLevel - s.levelStart)) * 100)
  const maxSource = Math.max(1, ...XP_SOURCES.map(([k]) => s.xpBreakdown[k]))
  const item = (i: ItemDef, canEquip: boolean) => {
    const on = shown[i.slot] === i.id
    return (
      <li key={i.id} className="rpg-inv-item" data-item={i.id}>
        <span className="rpg-inv-name">{i.name}{i.classId !== 'shared' && i.classId !== cls.id && <span className="muted"> · {CLASSES[i.classId as ClassId].name}</span>}</span>
        {on && <span className="rpg-tag on">מוצב</span>}
        <span className="row">
          {canEquip && !on && <button className="btn" onClick={() => equip(i.id)} aria-label={`הצבה: ${i.name}`}>הצבה</button>}
          {canEquip && on && <button className="btn ghost" onClick={() => unequip(i.slot)} aria-label={`הורדה: ${i.name}`}>הורדה</button>}
          <button className="btn ghost danger" onClick={() => { if (confirmSale(i.name, s.refund(i.id))) sell(i.id) }} aria-label={`מכירה: ${i.name}, ${s.refund(i.id)} מטבעות בחזרה`}>מכירה <span className="mono">+{s.refund(i.id)}</span></button>
        </span>
      </li>
    )
  }
  return (
    <section className="rpg-profile">
      <a className="back" href={hrefs.map}>→ למפה</a>
      <div className="rpg-profile-hero" style={{ '--hero-accent': cls.palette.accent } as CSSProperties}>
        <div className="rpg-profile-companion"><CompanionArt classId={cls.id} animate={animate} /></div>
        <div className="rpg-profile-id">
          <p className="muted rpg-profile-kicker">{s.classChosen ? cls.specialty : 'עוד לא בחרת מחלקה'}</p>
          <h1 className="title" data-testid="profile-title">{cls.name} · {rankTitle(s.rank, cls)} · רמה <span className="mono">{s.level}</span></h1>
          <div className="rpg-profile-xp">
            <GrowBar frac={pct / 100} className="rpg-xp-track big" fillClassName="rpg-xp-fill scale" data-testid="profile-xp-bar" />
            <span className="muted"><span className="mono">{s.xp}</span> ניסיון · עוד <span className="mono">{s.nextLevel - s.xp}</span> לרמה <span className="mono">{s.level + 1}</span></span>
          </div>
          <div className="row">
            <button className="btn" onClick={openPicker} data-testid="switch-class">החלף מחלקה</button>
            <a className="btn ghost" href={hrefs.tower}>למגדל</a>
          </div>
        </div>
      </div>

      <div className="rpg-profile-grid">
        <div className="rpg-card">
          <h2 className="sub">מקורות הניסיון</h2>
          <ul className="rpg-sources">
            {XP_SOURCES.map(([k, label], i) => (
              <li key={k}>
                <span>{label}</span>
                <GrowBar frac={s.xpBreakdown[k] / maxSource} delay={0.1 + i * gap.tight} className="rpg-source-bar" />
                <span className="mono">{s.xpBreakdown[k]}</span>
              </li>
            ))}
            {s.xp > s.xpBreakdown.total && <li className="muted"><span>נשמר מהשיא</span><span /><span className="mono">{s.xp - s.xpBreakdown.total}</span></li>}
          </ul>
        </div>
        <div className="rpg-card">
          <h2 className="sub">מטבעות</h2>
          <p className={`rpg-balance big${s.balance < 0 ? ' negative' : ''}`}><Coin size={22} /><span className="mono" data-testid="profile-balance">{s.balance}</span> <span className="muted">ביתרה</span></p>
          <dl className="rpg-coin-stats">
            <dt>הרווחת</dt><dd className="mono">{s.earned}</dd>
            <dt>מתוכם בונוס רמות</dt><dd className="mono">{s.coinBreakdown.levels}</dd>
            <dt>הוצאת</dt><dd className="mono">{s.spent}</dd>
            <dt>קיבלת ממכירות</dt><dd className="mono">{s.refunded}</dd>
          </dl>
        </div>
      </div>

      <div className="rpg-card">
        <h2 className="sub">המלאי שלך</h2>
        {owned.length === 0 && <p className="muted">עוד אין פריטים. <a className="accent" href={hrefs.tower}>לחנות במגדל</a></p>}
        {usable.length > 0 && <ul className="rpg-inv" data-testid="inventory">{usable.map(i => item(i, true))}</ul>}
        {others.length > 0 && (
          <>
            <h3 className="rpg-inv-sub">ממחלקות קודמות</h3>
            <p className="muted">לא מוצגים במגדל של המחלקה הנוכחית. אפשר למכור אותם, או לחזור למחלקה שלהם.</p>
            <ul className="rpg-inv" data-testid="inventory-other">{others.map(i => item(i, false))}</ul>
          </>
        )}
      </div>
    </section>
  )
}
