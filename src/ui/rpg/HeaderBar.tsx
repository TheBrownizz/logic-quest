import { levelFor, xpFor } from '../../rpg/derive'
import { useFlyTarget } from '../motion/flyBus'
import { useCountUp } from '../motion/CountUp'
import { hrefs } from '../router'
import { levelStartXp, useRpg } from './RpgContext'

/** A coin: an amber disc (decorative). */
export function Coin({ size = 16 }: { size?: number }) {
  return (
    <svg className="rpg-coin" width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="7" fill="var(--amber)" />
      <circle cx="8" cy="8" r="4.6" fill="none" stroke="var(--rpg-on-coin)" strokeWidth="1.2" />
      <path d="M 8 5.4 v 5.2" stroke="var(--rpg-on-coin)" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}

/** Seconds the header counts for (celebrationTimeline's `land`). */
export const HEADER_COUNT = 0.25

/**
 * The header's level badge, XP bar and coins (spec 5.6); a link to the profile. The XP and coins count to
 * their values (CountUp) and are FlyTo targets: while a celebration's "+XP" is in the air they show the old
 * value, then bump and count when it lands. The aria-label always tells the real, current values.
 */
export function HeaderBar() {
  const { state: s } = useRpg()
  const xpT = useFlyTarget('xp')
  const coinsT = useFlyTarget('coins')
  // a short count: the celebration budgets HEADER_COUNT for it after the landing
  const xp = useCountUp(Math.max(0, s.xp - xpT.held), { duration: HEADER_COUNT })
  const coins = useCountUp(s.balance - coinsT.held, { duration: HEADER_COUNT })
  // what is shown follows the counting XP, so the badge and bar never run ahead of the number
  const level = levelFor(xp)
  const start = levelStartXp(level)
  const next = xpFor(level + 1)
  const frac = Math.min(1, Math.max(0, (xp - start) / Math.max(1, next - start)))
  const toNext = s.nextLevel - s.xp
  return (
    <a className="rpg-bar" href={hrefs.profile} data-testid="rpg-bar"
      aria-label={`רמה ${s.level}, עוד ${toNext} ניסיון לרמה ${s.level + 1}, ${s.balance} מטבעות. לפרופיל`}>
      <span className="rpg-level mono" data-testid="rpg-level">{level}</span>
      <span className="rpg-xp" aria-hidden="true" ref={xpT.ref} data-landings={xpT.landings}>
        <span className="rpg-xp-track"><span className="rpg-xp-fill scale" style={{ transform: `scaleX(${frac})` }} /></span>
        <span className="rpg-xp-text"><span className="mono" data-testid="rpg-to-next">{next - xp}</span> לרמה הבאה</span>
      </span>
      <span className={`rpg-coins${s.balance < 0 ? ' negative' : ''}`} aria-hidden="true" ref={coinsT.ref} data-landings={coinsT.landings}>
        <Coin /><span className="mono" data-testid="rpg-coins">{coins}</span>
      </span>
    </a>
  )
}

/** "+30 ניסיון · +5 מטבעות" after the player's own actions (polite live region). */
export function Toasts() {
  const { toasts } = useRpg()
  return (
    <div className="rpg-toasts" aria-live="polite">
      {toasts.map(t => (
        <div key={t.id} className="rpg-toast" data-testid="rpg-toast">
          {t.xp > 0 && <span><span className="mono">+{t.xp}</span> ניסיון</span>}
          {t.xp > 0 && t.coins > 0 && <span className="rpg-toast-sep" aria-hidden="true">·</span>}
          {t.coins > 0 && <span className="rpg-toast-coins"><Coin size={14} /><span className="mono">+{t.coins}</span> מטבעות</span>}
        </div>
      ))}
    </div>
  )
}
