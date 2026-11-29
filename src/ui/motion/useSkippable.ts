import { useCallback, useEffect, useState } from 'react'

/**
 * useSkippable: a celebration that ends by itself after `totalMs` and ends at once on any pointer press or key
 * (spec 3: celebrations ≤ 1.6s, skippable by click or key). The listeners are passive and never stop the
 * event, so the click that skips also reaches whatever it was aimed at: input is never blocked.
 * `active` false (reduced motion, nothing to celebrate): already ended.
 *
 *   const { skipped, ended } = useSkippable(1600, !reduced)
 *   …render the final state when `skipped`; stop extra work when `ended`.
 */
export function useSkippable(totalMs: number, active = true): { skipped: boolean; ended: boolean; skip: () => void } {
  const [skipped, setSkipped] = useState(false)
  const [timedOut, setTimedOut] = useState(false)
  const skip = useCallback(() => setSkipped(true), [])
  const ended = !active || skipped || timedOut
  useEffect(() => {
    if (ended) return
    const t = setTimeout(() => setTimedOut(true), totalMs)
    const opts = { capture: true, passive: true } as const
    window.addEventListener('pointerdown', skip, opts)
    window.addEventListener('keydown', skip, opts)
    return () => {
      clearTimeout(t)
      window.removeEventListener('pointerdown', skip, opts)
      window.removeEventListener('keydown', skip, opts)
    }
  }, [ended, totalMs, skip])
  return { skipped: active && skipped, ended, skip }
}
