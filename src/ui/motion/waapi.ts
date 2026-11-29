/**
 * Web Animations helpers. The primitives that screens in the main chunk use (Reveal, Stagger, Pop, useShake,
 * FlyTo, PageTransition, the header's fly targets) animate with these, so the main chunk carries no Motion
 * runtime: Motion's `m` core costs ~8–10 kB gzip wherever it lands (MOTION.md, "Bundle"). Transform and
 * opacity only, like everything else; every helper is a no-op where `el.animate` does not exist.
 */
import { cssEase, dist, dur, ease, ms, reducedFade } from './tokens'

/** Runs `el.animate` where it exists; returns the animation or null. */
export function play(el: Element | null | undefined, frames: Keyframe[], opts: KeyframeAnimationOptions): Animation | null {
  if (!el || typeof (el as HTMLElement).animate !== 'function') return null
  return (el as HTMLElement).animate(frames, opts)
}

/**
 * An entrance: fade and rise from `y` px (no rise under reduced motion, and a ≤120ms fade). `fill: backwards`
 * keeps it hidden during `delay`; once done, no style is left behind.
 */
export function enter(el: Element | null | undefined, o: { delay?: number; y?: number; reduced: boolean; scale?: number }): Animation | null {
  if (o.reduced) return play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: ms(reducedFade.duration), easing: cssEase(ease.out), fill: 'backwards' })
  const from = `translateY(${o.y ?? dist.rise}px)${o.scale !== undefined ? ` scale(${o.scale})` : ''}`
  return play(el, [{ opacity: 0, transform: from }, { opacity: 1, transform: 'none' }], {
    duration: ms(dur.slow), delay: ms(o.delay ?? 0), easing: cssEase(ease.out), fill: 'backwards',
  })
}

/** A reward's pop: scale from `from` with an overshoot (the bouncy spring's shape), opacity in fast. */
export function pop(el: Element | null | undefined, o: { delay?: number; from?: number; reduced: boolean }): Animation | null {
  if (o.reduced) return play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: ms(reducedFade.duration), fill: 'backwards' })
  const s = o.from ?? 0.3
  return play(el, [
    { opacity: 0, transform: `scale(${s})`, offset: 0 },
    { opacity: 1, transform: 'scale(1.18)', offset: 0.45 },
    { opacity: 1, transform: 'scale(0.95)', offset: 0.72 },
    { opacity: 1, transform: 'scale(1)', offset: 1 },
  ], { duration: ms(dur.slow * 1.1), delay: ms(o.delay ?? 0), easing: 'ease-out', fill: 'backwards' })
}

/** A wrong answer's shake (horizontal, small). Nothing under reduced motion. */
export function shake(el: Element | null | undefined, reduced: boolean): Animation | null {
  if (reduced) return null
  const a = dist.shake
  return play(el, [0, -a, a, -a * 0.6, a * 0.6, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: ms(dur.base * 1.4), easing: 'ease-out' })
}

/** A target's "something landed" answer: a quick scale bump. */
export function bump(el: Element | null | undefined): Animation | null {
  return play(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.22)' }, { transform: 'scale(1)' }], { duration: ms(dur.base), easing: cssEase(ease.out) })
}
