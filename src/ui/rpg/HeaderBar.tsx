import { hrefs } from '../router'
import { useRpg } from './RpgContext'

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

/** The header's level badge, XP bar and coins (spec 5.6); a link to the profile. */
export function HeaderBar() {
  const { state: s } = useRpg()
  const span = Math.max(1, s.nextLevel - s.levelStart)
  const pct = Math.min(100, Math.max(0, ((s.xp - s.levelStart) / span) * 100))
  const toNext = s.nextLevel - s.xp
  return (
    <a className="rpg-bar" href={hrefs.profile} data-testid="rpg-bar"
      aria-label={`רמה ${s.level}, עוד ${toNext} ניסיון לרמה ${s.level + 1}, ${s.balance} מטבעות. לפרופיל`}>
      <span className="rpg-level mono" data-testid="rpg-level">{s.level}</span>
      <span className="rpg-xp" aria-hidden="true">
        <span className="rpg-xp-track"><span className="rpg-xp-fill" style={{ width: `${pct}%` }} /></span>
        <span className="rpg-xp-text"><span className="mono">{toNext}</span> לרמה הבאה</span>
      </span>
      <span className={`rpg-coins${s.balance < 0 ? ' negative' : ''}`} aria-hidden="true"><Coin /><span className="mono" data-testid="rpg-coins">{s.balance}</span></span>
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
