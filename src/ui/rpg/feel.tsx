/**
 * Game-feel helpers local to Task 2's screens (map, run, exam, RPG). Built on the motion language's Web
 * Animations helpers (`play`, tokens), never on `m`, so main-chunk screens (run/*, Collection, the toasts)
 * may use them (MOTION.md, "Bundle"). Transform and opacity only; reduced motion shows the final state.
 * They live here rather than in src/ui/motion because they are specific to these screens. Main-chunk code
 * only: helpers that only lazy screens need are in feelLazy.tsx, so the main chunk does not carry them.
 */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { uiGet, uiSet } from '../account/uiStorage'
import { useMotionReduced } from '../motion/reduced'
import { cssEase, dur, ease, ms, reducedFade } from '../motion/tokens'
import { play } from '../motion/waapi'

/**
 * Calls `run(el)` with the ref's element whenever `dep` changes after the first render (a counter, a score);
 * a change mid-animation cancels the previous one (new input wins). Skipped under reduced motion.
 */
export function useAnimateOn<T extends Element>(dep: unknown, run: (el: T) => Animation | null) {
  const ref = useRef<T>(null)
  const reduced = useMotionReduced()
  const last = useRef<Animation | null>(null)
  const seen = useRef(dep)
  useLayoutEffect(() => {
    if (Object.is(seen.current, dep)) return
    seen.current = dep
    last.current?.cancel()
    last.current = reduced || !ref.current ? null : run(ref.current)
  }, [dep, reduced])
  useEffect(() => () => last.current?.cancel(), [])
  return ref
}

/** A card turning over to show its face (rotateY 80° → 0), e.g. a new knowledge card. */
export function flipIn(el: Element | null, o: { delay?: number; reduced: boolean }): Animation | null {
  if (o.reduced) return play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: ms(reducedFade.duration), fill: 'backwards' })
  return play(el, [
    { transform: 'perspective(700px) rotateY(80deg) scale(.96)', opacity: 0.4 },
    { transform: 'perspective(700px) rotateY(-8deg) scale(1)', opacity: 1, offset: 0.7 },
    { transform: 'perspective(700px) rotateY(0deg)', opacity: 1 },
  ], { duration: ms(dur.slow * 1.4), delay: ms(o.delay ?? 0), easing: cssEase(ease.out), fill: 'backwards' })
}

/** A short scale pulse to `peak` and back to `rest` (a score, a ticking clock). */
export function pulse(el: Element | null, peak = 1.18, rest = 1, duration: number = dur.base): Animation | null {
  return play(el, [{ transform: `scale(${rest})` }, { transform: `scale(${peak})`, offset: 0.35 }, { transform: `scale(${rest})` }], {
    duration: ms(duration), easing: cssEase(ease.out),
  })
}

/**
 * A number that floats up from where it is and fades ("+200" over the score). Remount it with a new `key`
 * for every gain; under reduced motion it is not drawn at all (its final state is invisible).
 */
export function FloatUp({ children, className, 'data-testid': testId }: { children: ReactNode; className?: string; 'data-testid'?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const reduced = useMotionReduced()
  useLayoutEffect(() => {
    if (reduced) return
    const a = play(ref.current, [
      { opacity: 0, transform: 'translateY(4px) scale(.8)' },
      { opacity: 1, transform: 'translateY(-6px) scale(1.05)', offset: 0.25 },
      { opacity: 0, transform: 'translateY(-26px) scale(1)' },
    ], { duration: ms(dur.slow * 2.5), easing: cssEase(ease.out), fill: 'forwards' })
    return () => a?.cancel()
  }, [reduced])
  if (reduced) return null
  return <span ref={ref} className={`float-up${className ? ` ${className}` : ''}`} aria-hidden="true" data-testid={testId} style={{ opacity: 0 }}>{children}</span>
}

/** Unlock keys this device has already seen open (`stage:<id>`, `boss:<world>`, `rooms:<stage>`); per browser. */
export const SEEN_UNLOCKS_KEY = 'lq-ui:seen-unlocks'

function readSeen(): Set<string> | null {
  const raw = uiGet(SEEN_UNLOCKS_KEY)
  if (raw === null) return null
  try {
    const a: unknown = JSON.parse(raw)
    return new Set(Array.isArray(a) ? a.filter((x): x is string => typeof x === 'string') : [])
  } catch { return new Set() }
}

/**
 * Which of the `open` unlock keys are newly open: open now and never seen open on this device. Decided once,
 * at mount; everything open is then remembered (uiStorage), so an unlock animates once. A device that has
 * never recorded anything (first visit, or before this existed) remembers silently, except the `flagged`
 * keys (a lesson that just opened the rooms says so in the URL).
 */
export function useFreshUnlocks(open: string[], flagged: string[] = []): Set<string> {
  const [fresh] = useState(() => {
    const seen = readSeen()
    return new Set(open.filter(k => !seen?.has(k) && (seen !== null || flagged.includes(k))))
  })
  const sig = open.join('|')
  useEffect(() => {
    const prev = readSeen()
    const seen = prev ?? new Set<string>()
    if (prev !== null && open.every(k => seen.has(k))) return
    open.forEach(k => seen.add(k))
    uiSet(SEEN_UNLOCKS_KEY, JSON.stringify([...seen]))
  }, [sig])
  return fresh
}

/**
 * The "it just opened" moment on a stage node: the circle pops (its lock already replaced by the number) and a
 * ring of light expands from it and fades. Rendered inside the `.node`, which it animates; once, at mount.
 * Reduced motion: nothing moves (the node is already shown open).
 */
export function UnlockRing({ delay = 0 }: { delay?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const reduced = useMotionReduced()
  useLayoutEffect(() => {
    if (reduced) return
    const node = ref.current?.parentElement
    const a = play(node, [
      { transform: 'scale(.55) rotate(-20deg)' }, { transform: 'scale(1.2) rotate(4deg)', offset: 0.55 }, { transform: 'scale(1)' },
    ], { duration: ms(dur.slow * 1.5), delay: ms(delay), easing: cssEase(ease.out), fill: 'backwards' })
    const b = play(ref.current, [{ opacity: 0.9, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.9)' }],
      { duration: ms(dur.slow * 2), delay: ms(delay + dur.slow * 0.6), easing: cssEase(ease.out), fill: 'both' })
    return () => { a?.cancel(); b?.cancel() }
  }, [reduced])
  return <span ref={ref} className="unlock-ring" aria-hidden="true" data-testid="unlock-ring" style={{ opacity: 0 }} />
}

/** A room row's glow as the stage's rooms open: an outline of light fades in and out over the row. Once, at mount. */
export function UnlockGlow({ delay = 0 }: { delay?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const reduced = useMotionReduced()
  useLayoutEffect(() => {
    if (reduced) return
    const a = play(ref.current, [{ opacity: 0 }, { opacity: 1, offset: 0.4 }, { opacity: 0 }],
      { duration: ms(dur.slow * 2.5), delay: ms(delay), easing: cssEase(ease.out), fill: 'both' })
    return () => a?.cancel()
  }, [reduced])
  return <span ref={ref} className="unlock-glow" aria-hidden="true" data-testid="unlock-glow" style={{ opacity: 0 }} />
}
