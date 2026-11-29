import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react'
import { useMotionReduced } from './reduced'
import { bump } from './waapi'

/**
 * Where FlyTo sends things (the header's XP and coins), and what those targets show meanwhile.
 *
 * A celebration `hold`s an amount on a target the moment the gain is saved: the target keeps showing its old
 * value (real − held) so the gain visibly arrives when the flying chip lands. `release` (on landing, skip,
 * unmount or a safety timeout) drops the hold and counts a landing, which the target answers with a bump.
 * The saved value itself is never delayed: only what the counter displays.
 */
export type FlyTargetName = 'xp' | 'coins'

interface TargetState { held: number; landings: number }
const states = new Map<FlyTargetName, TargetState>()
const elements = new Map<FlyTargetName, HTMLElement>()
const listeners = new Set<() => void>()
const ZERO: TargetState = { held: 0, landings: 0 }

const get = (t: FlyTargetName): TargetState => states.get(t) ?? ZERO
const set = (t: FlyTargetName, s: TargetState) => { states.set(t, s); listeners.forEach(l => l()) }
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }

/** The element a target is drawn in (FlyTo aims at its centre). */
export function flyTargetElement(t: FlyTargetName): HTMLElement | undefined {
  const el = elements.get(t)
  return el && el.isConnected ? el : undefined
}

/**
 * Holds `amount` on a target until the returned release is called (idempotent). Releasing counts a landing
 * unless `{ land: false }` is passed (e.g. the celebration unmounted before anything flew).
 */
export function holdFlyTarget(t: FlyTargetName, amount: number): (opts?: { land?: boolean }) => void {
  if (amount > 0) set(t, { ...get(t), held: get(t).held + amount })
  let done = false
  return (opts = {}) => {
    if (done) return
    done = true
    const s = get(t)
    set(t, { held: Math.max(0, s.held - Math.max(0, amount)), landings: s.landings + (opts.land === false ? 0 : 1) })
  }
}

/** Counts a landing on a target without a hold (something flew in that was already counted). */
export function landOnFlyTarget(t: FlyTargetName): void { set(t, { ...get(t), landings: get(t).landings + 1 }) }

/**
 * For a target (the header): a ref callback to register its element, the amount currently held back, and how
 * many things have landed on it. The element bumps (a quick scale) on every landing, except under reduced motion.
 */
export function useFlyTarget(t: FlyTargetName): { ref: (el: HTMLElement | null) => void; held: number; landings: number } {
  const s = useSyncExternalStore(subscribe, () => get(t), () => ZERO)
  const el = useRef<HTMLElement | null>(null)
  const ref = useCallback((e: HTMLElement | null) => {
    const prev = el.current
    el.current = e
    if (e) elements.set(t, e)
    else if (prev && elements.get(t) === prev) elements.delete(t)
  }, [t])
  const reduced = useMotionReduced()
  const seen = useRef(s.landings)
  useEffect(() => {
    if (s.landings === seen.current) return
    seen.current = s.landings
    if (!reduced) bump(el.current)
  }, [s.landings, reduced])
  return { ref, held: s.held, landings: s.landings }
}

/** A target's current hold and landing count (for tests). */
export const peekFlyTarget = (t: FlyTargetName): TargetState => get(t)

/** Test/debug hook: forget every hold and landing. */
export function resetFlyTargets(): void { states.clear(); listeners.forEach(l => l()) }
