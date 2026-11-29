import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { useMotionReduced } from './reduced'
import { pop } from './waapi'

export interface PopProps {
  children?: ReactNode
  /** Seconds before it pops (ignored under reduced motion). */
  delay?: number
  /** Show the final state at once (e.g. the celebration was skipped). */
  instant?: boolean
  /** Starting scale. */
  from?: number
  className?: string
  'data-testid'?: string
  [data: `data-${string}`]: string | number | boolean | undefined
}

/**
 * Pop: a reward appears with a bouncy scale, once, at mount (a star, a badge, a new chip). An inline-block
 * span. Main-chunk safe (Web Animations). Reduced motion: a ≤120ms fade, no scale.
 */
export function Pop({ children, delay = 0, instant = false, from = 0.3, className, ...rest }: PopProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const reduced = useMotionReduced()
  useLayoutEffect(() => {
    if (instant) return
    const a = pop(ref.current, { delay: reduced ? 0 : delay, from, reduced })
    return () => a?.cancel()
  }, [])
  return <span ref={ref} className={className} data-motion="pop" style={{ display: 'inline-block' }} {...rest}>{children}</span>
}
