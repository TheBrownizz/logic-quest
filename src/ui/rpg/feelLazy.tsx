/**
 * Game-feel helpers for Task 2's LAZY screens only (exam results, profile, shop, RPG dialogs): kept out of
 * feel.tsx so the main chunk does not carry them. Web Animations, transform and opacity only; reduced motion
 * shows the final state. Main-chunk files must not import this module (they would pull it into the main chunk).
 */
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { useMotionReduced } from '../motion/reduced'
import { cssEase, dur, ease, gap as gaps, ms } from '../motion/tokens'
import { enter, play } from '../motion/waapi'
import { Coin } from './HeaderBar'

/**
 * A bar that shows `frac` (0–1) with a transform (`scaleX`), never a width. It grows from 0 at mount (after
 * `delay` seconds) and from its old value when `frac` changes. The resting transform is inline, so the
 * final state never depends on the animation. Reduced motion: the final length at once.
 */
export function GrowBar({ frac, delay = 0, className, fillClassName, 'data-testid': testId }: {
  frac: number; delay?: number; className?: string; fillClassName?: string; 'data-testid'?: string
}) {
  const f = Math.min(1, Math.max(0, Number.isFinite(frac) ? frac : 0))
  const ref = useRef<HTMLSpanElement>(null)
  const reduced = useMotionReduced()
  const prev = useRef<number | null>(null)
  useLayoutEffect(() => {
    const from = prev.current ?? 0
    const first = prev.current === null
    prev.current = f
    if (reduced || from === f) return
    const a = play(ref.current, [{ transform: `scaleX(${from})` }, { transform: `scaleX(${f})` }], {
      duration: ms(dur.slow), delay: first ? ms(delay) : 0, easing: cssEase(ease.out), fill: 'backwards',
    })
    return () => a?.cancel()
  }, [f, reduced])
  // StrictMode re-runs the effect after a cleanup that cancelled the first run: start over from 0
  useEffect(() => () => { prev.current = null }, [])
  return (
    <span className={`grow-bar${className ? ` ${className}` : ''}`} aria-hidden="true" data-testid={testId} data-frac={f.toFixed(3)}>
      <span ref={ref} className={`grow-fill${fillClassName ? ` ${fillClassName}` : ''}`} style={{ transform: `scaleX(${f})` }} />
    </span>
  )
}

export interface Burst { id: number; x: number; y: number }

const BURST_COINS = 7

/**
 * Coins scattering from a point (a purchase). A fixed, pointer-events-none overlay in document.body, so it
 * blocks nothing and survives the row re-rendering under it. Each burst removes itself after ~0.6s.
 * Reduced motion: nothing (the balance already shows the price paid).
 */
export function CoinBurst({ burst }: { burst: Burst | null }) {
  const reduced = useMotionReduced()
  const [shown, setShown] = useState<Burst | null>(null)
  useEffect(() => {
    if (!burst || reduced) return
    setShown(burst)
    const t = setTimeout(() => setShown(s => (s?.id === burst.id ? null : s)), ms(dur.slow * 2) + 80)
    return () => clearTimeout(t)
  }, [burst, reduced])
  if (!shown || typeof document === 'undefined') return null
  return createPortal(<BurstCoins key={shown.id} b={shown} />, document.body)
}

function BurstCoins({ b }: { b: Burst }) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const coins = Array.from(ref.current?.children ?? [])
    const as = coins.map((el, i) => {
      // an upward fan, -160°..-20°, alternating distances so it reads as a scatter, not a ring
      const ang = (-160 + (140 * i) / (BURST_COINS - 1)) * (Math.PI / 180)
      const d = i % 2 ? 46 : 64
      const dx = Math.cos(ang) * d, dy = Math.sin(ang) * d
      return play(el, [
        { transform: 'translate(0, 0) scale(.6) rotate(0deg)', opacity: 1 },
        { transform: `translate(${dx}px, ${dy}px) scale(1) rotate(${i % 2 ? 90 : -90}deg)`, opacity: 1, offset: 0.6 },
        { transform: `translate(${dx * 1.1}px, ${dy * 1.1 + 18}px) scale(.8) rotate(${i % 2 ? 140 : -140}deg)`, opacity: 0 },
      ], { duration: ms(dur.slow * 2), delay: i * 12, easing: cssEase(ease.out), fill: 'both' })
    })
    return () => as.forEach(a => a?.cancel())
  }, [])
  return (
    <span ref={ref} className="coin-burst" aria-hidden="true" data-testid="coin-burst" style={{ left: b.x, top: b.y }}>
      {Array.from({ length: BURST_COINS }, (_, i) => <span key={i} className="coin-burst-coin"><Coin size={14} /></span>)}
    </span>
  )
}

/**
 * Stagger for an element that cannot be a `<Stagger>` (a dialog panel with its own ref, role and focus): its
 * `[data-stagger-item]` descendants enter one after another, once at mount, exactly like Stagger's items.
 * Reduced motion: they fade in together (≤120ms), no movement.
 */
export function useStaggerIn(ref: RefObject<Element>, o: { gap?: number; delay?: number; y?: number } = {}) {
  const reduced = useMotionReduced()
  useLayoutEffect(() => {
    const items = Array.from(ref.current?.querySelectorAll('[data-stagger-item]') ?? [])
    const as = items.map((el, i) => enter(el, { delay: reduced ? 0 : (o.delay ?? 0) + i * (o.gap ?? gaps.base), y: o.y, reduced }))
    return () => as.forEach(a => a?.cancel())
  }, [])
}
