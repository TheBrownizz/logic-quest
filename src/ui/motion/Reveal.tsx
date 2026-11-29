import { createElement, useLayoutEffect, useRef, type ReactNode } from 'react'
import { useMotionReduced } from './reduced'
import { dist } from './tokens'
import { enter } from './waapi'

type Tag = 'div' | 'span' | 'li' | 'section' | 'p'

export interface RevealProps {
  children?: ReactNode
  as?: Tag
  /** Seconds before it starts (ignored under reduced motion). */
  delay?: number
  /** Rise distance in px (0 for a pure fade). */
  y?: number
  /** Start when it scrolls into view instead of on mount. */
  inView?: boolean
  /** Show the final state at once (a skipped celebration, a step the player came back to). */
  instant?: boolean
  className?: string
  'data-testid'?: string
  'aria-hidden'?: boolean
}

/**
 * Reveal: one element fades and rises into place, once, when it mounts (or scrolls into view).
 * Main-chunk safe (Web Animations). Reduced motion: a ≤120ms fade, no movement.
 */
export function Reveal({ children, as = 'div', delay = 0, y = dist.rise, inView = false, instant = false, ...rest }: RevealProps) {
  const ref = useRef<HTMLElement>(null)
  const reduced = useMotionReduced()
  useLayoutEffect(() => {
    const el = ref.current
    if (instant || !el) return
    const a = enter(el, { delay: reduced ? 0 : delay, y, reduced })
    if (!a || !inView || typeof IntersectionObserver !== 'function') return () => a?.cancel()
    a.pause()
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { a.play(); io.disconnect() } }, { threshold: 0.2 })
    io.observe(el)
    return () => { io.disconnect(); a.cancel() }
  }, [])
  return createElement(as, { ref, 'data-motion': 'reveal', ...rest }, children)
}
