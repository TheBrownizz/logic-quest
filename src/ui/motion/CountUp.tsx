import { useEffect, useRef, useState } from 'react'
import { countUpDuration, countUpValue } from './countUpMath'
import { useMotionReduced } from './reduced'
import { ms } from './tokens'

export interface CountUpOptions {
  /** The number shown at mount; the count runs from it to `value`. Default `value` (no count at mount). */
  from?: number
  /** Seconds; default grows with the change (countUpDuration: 0.3–0.6s). */
  duration?: number
  /** Seconds before counting starts. */
  delay?: number
  /** Jump straight to `value` (a skipped celebration). */
  instant?: boolean
}

/**
 * The number to display for `value`, counting toward it whenever it changes (rAF, whole numbers only).
 * A new `value` mid-count retargets from what is on screen. Display only: read the real value for logic,
 * labels and aria. Reduced motion or `instant`: always exactly `value`.
 */
export function useCountUp(value: number, opts: CountUpOptions = {}): number {
  const reduced = useMotionReduced()
  const still = reduced || !!opts.instant
  const [shown, setShown] = useState(opts.from ?? value)
  const shownRef = useRef(shown)
  shownRef.current = shown
  const { duration, delay = 0 } = opts
  useEffect(() => {
    if (still) { setShown(value); return }
    const from = shownRef.current
    if (from === value) return
    const d = duration ?? countUpDuration(value - from)
    const t0 = performance.now() + delay * 1000
    let raf = 0
    const tick = (now: number) => {
      const t = d <= 0 ? 1 : (now - t0) / (d * 1000)
      if (t >= 0) setShown(countUpValue(from, value, t))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    // a hidden tab pauses rAF: make sure the real number is on screen once the count should be over
    const safety = setTimeout(() => setShown(value), ms(delay + d) + 150)
    return () => { cancelAnimationFrame(raf); clearTimeout(safety) }
  }, [value, still, duration, delay])
  return still ? value : shown
}

export interface CountUpProps extends CountUpOptions {
  value: number
  className?: string
  'data-testid'?: string
  /** Text before the number, e.g. "+". */
  prefix?: string
}

/** CountUp: a number that counts to its value (XP, coins, scores). Renders a `.mono` span. */
export function CountUp({ value, className, prefix = '', 'data-testid': testId, ...opts }: CountUpProps) {
  const shown = useCountUp(value, opts)
  return <span className={`mono${className ? ` ${className}` : ''}`} data-testid={testId} data-motion="count" data-value={value}>{prefix}{shown}</span>
}
