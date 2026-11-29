import { useLayoutEffect, useRef } from 'react'
import { levelFor, xpFor } from '../../rpg/derive'
import { useMotionReduced } from '../motion/reduced'
import { cssEase, dist, dur, ease, ms, reducedFade } from '../motion/tokens'
import { bump, play } from '../motion/waapi'
import { useFlyTarget } from '../motion/flyBus'
import { useCountUp } from '../motion/CountUp'
import { hrefs } from '../router'
import { levelStartXp, TOAST_MS, useRpg, type Toast } from './RpgContext'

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
      {toasts.map(t => <ToastView key={t.id} t={t} />)}
    </div>
  )
}

/**
 * One toast, in the motion language: it rises in, bumps when a gain merges into it, and fades out just before
 * RpgContext removes it (TOAST_MS). Reduced motion: short fades only.
 */
function ToastView({ t }: { t: Toast }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = useMotionReduced()
  useLayoutEffect(() => {
    const el = ref.current
    const fade = ms(reduced ? reducedFade.duration : dur.base)
    const a = reduced
      ? play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: fade, fill: 'backwards' })
      : play(el, [{ opacity: 0, transform: `translateY(${dist.rise + 4}px) scale(.92)` }, { opacity: 1, transform: 'none' }], { duration: ms(dur.base), easing: cssEase(ease.out), fill: 'backwards' })
    const out = play(el, [{ opacity: 1 }, { opacity: 0 }], { duration: fade, delay: Math.max(0, TOAST_MS - fade - 40), fill: 'forwards' })
    return () => { a?.cancel(); out?.cancel() }
  }, [])
  // a gain merged into this toast: a quick bump (new input wins: the previous bump is cancelled)
  const total = t.xp + t.coins
  const seen = useRef(total)
  const last = useRef<Animation | null>(null)
  useLayoutEffect(() => {
    if (seen.current === total) return
    seen.current = total
    last.current?.cancel()
    last.current = reduced ? null : bump(ref.current)
  }, [total, reduced])
  return (
    <div ref={ref} className="rpg-toast" data-testid="rpg-toast">
      {t.xp > 0 && <span><span className="mono">+{t.xp}</span> ניסיון</span>}
      {t.xp > 0 && t.coins > 0 && <span className="rpg-toast-sep" aria-hidden="true">·</span>}
      {t.coins > 0 && <span className="rpg-toast-coins"><Coin size={14} /><span className="mono">+{t.coins}</span> מטבעות</span>}
    </div>
  )
}
