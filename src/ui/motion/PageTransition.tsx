import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { useMotionReduced } from './reduced'
import { cssEase, dist, dur, ease, ms, reducedFade } from './tokens'
import { play } from './waapi'

export interface PageTransitionProps {
  /** Changes when the screen changes (remounts the page). */
  routeKey: string
  /** 1 forward (deeper), -1 back, 0 no transition (first load). */
  direction: 1 | -1 | 0
  children?: ReactNode
}

/** The x a forward page starts at: in RTL forward moves toward the left (spec 3), so it starts on the right. */
export const forwardSign = (): 1 | -1 => (typeof document !== 'undefined' && document.documentElement.dir === 'ltr' ? -1 : 1)

/**
 * PageTransition: the new screen slides in from the side its direction implies and fades up (enter only).
 * There is deliberately no exit animation: the old screen is gone at once, so its buttons can't be clicked
 * twice and its test ids never coexist with the new screen's; nothing waits for a transition.
 * While it moves, the page box clips horizontally so the slide never adds a scrollbar.
 * It lives in the main chunk, so it animates with the Web Animations API (no `m` core there; MOTION.md).
 * Reduced motion: a ≤120ms fade only.
 */
export function PageTransition({ routeKey, direction, children }: PageTransitionProps) {
  const reduced = useMotionReduced()
  const box = useRef<HTMLDivElement>(null)
  const page = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (direction === 0) return
    const x = dist.slide * direction * forwardSign()
    const frames: Keyframe[] = reduced
      ? [{ opacity: 0 }, { opacity: 1 }]
      : [{ opacity: 0, transform: `translateX(${x}px)` }, { opacity: 1, transform: 'translateX(0)' }]
    const a = play(page.current, frames, { duration: ms(reduced ? reducedFade.duration : dur.slow), easing: cssEase(ease.out) })
    if (!a) return
    const b = box.current
    if (b && !reduced) b.style.overflowX = 'clip'
    const done = () => { if (b) b.style.overflowX = '' }
    a.addEventListener('finish', done)
    a.addEventListener('cancel', done)
    return () => { a.cancel(); done() }
  }, [routeKey])
  return (
    <div className="page-tx" ref={box}>
      <div key={routeKey} ref={page} className="page" data-motion="page" data-direction={direction}>{children}</div>
    </div>
  )
}
