import { m } from 'motion/react'
import { useMotionReduced } from './reduced'
import { dur, ease } from './tokens'

export interface PathDrawProps {
  /** SVG path data. For a straight wire use `M x1 y1 L x2 y2`. */
  d: string
  /** Seconds before it starts drawing. */
  delay?: number
  duration?: number
  /** Draw (true) or hide (false) the line; switching animates either way. */
  show?: boolean
  instant?: boolean
  className?: string
  'data-testid'?: string
}

/**
 * PathDraw: a line draws itself along its path (a K-map group outline, a wire lighting up, a graph edge).
 * Animates `pathLength` only. Reduced motion or `instant`: the final line at once.
 */
export function PathDraw({ d, delay = 0, duration = dur.slow, show = true, instant = false, className, ...rest }: PathDrawProps) {
  const reduced = useMotionReduced()
  const still = reduced || instant
  return (
    <m.path d={d} className={className} data-motion="draw" {...rest} fill="none"
      initial={still ? false : { pathLength: 0 }}
      animate={{ pathLength: show ? 1 : 0, opacity: show ? 1 : 0 }}
      transition={still ? { duration: 0 } : { pathLength: { duration, ease: ease.out, delay }, opacity: { duration: 0.01, delay: show ? delay : delay + duration } }} />
  )
}
