import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { flyTargetElement, type FlyTargetName } from './flyBus'
import { useMotionReduced } from './reduced'
import { cssEase, ease, ms } from './tokens'
import { play } from './waapi'

export interface FlyToProps {
  /** Where it flies (registered by the target with useFlyTarget). */
  to: FlyTargetName
  /** Becomes true to launch (once). */
  fly: boolean
  /** Seconds in the air. */
  duration?: number
  /** Called once when the ghost lands, or at once when there is nothing to fly (reduced motion, no target). */
  onLand?: () => void
  /** What flies; default `children`. Pass a static copy when `children` is itself animated (a CountUp). */
  ghost?: ReactNode
  children?: ReactNode
  className?: string
  'data-testid'?: string
}

interface Flight { left: number; top: number; width: number; height: number; dx: number; dy: number }

/**
 * FlyTo: its content stays where it is, and a copy (the ghost) flies from it to a target, e.g. "+30 XP" into
 * the header. The ghost is a fixed, pointer-events-none overlay, so nothing under it is blocked.
 * Main-chunk safe (Web Animations). Reduced motion, or no visible target: nothing flies, `onLand` runs at once.
 */
export function FlyTo({ to, fly, duration = 0.4, onLand, ghost, children, className, 'data-testid': testId }: FlyToProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const ghostRef = useRef<HTMLSpanElement>(null)
  const reduced = useMotionReduced()
  const [flight, setFlight] = useState<Flight | null>(null)
  const landRef = useRef(onLand)
  landRef.current = onLand
  /** Landed (or nothing to fly): never launch or land again. */
  const landed = useRef(false)
  /**
   * Mounted right now. Set in an effect body and cleared in its cleanup, so React StrictMode's simulated
   * unmount + remount (dev) leaves it true; a one-way "unmounted" flag would stay set and block every launch.
   */
  const alive = useRef(false)
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])
  const land = () => {
    if (landed.current || !alive.current) return
    landed.current = true
    setFlight(null)
    landRef.current?.()
  }

  useLayoutEffect(() => {
    if (!fly || landed.current) return
    alive.current = true // layout effects run before the alive effect on mount
    const a = ref.current?.getBoundingClientRect()
    const b = flyTargetElement(to)?.getBoundingClientRect()
    if (reduced || !a || !b || !a.width || !b.width) { land(); return }
    setFlight({
      left: a.left, top: a.top, width: a.width, height: a.height,
      dx: b.left + b.width / 2 - (a.left + a.width / 2), dy: b.top + b.height / 2 - (a.top + a.height / 2),
    })
  }, [fly])

  useLayoutEffect(() => {
    if (!flight) return
    const an = play(ghostRef.current, [
      { transform: 'translate(0, 0) scale(1)', opacity: 1 },
      { transform: `translate(${flight.dx * 0.8}px, ${flight.dy * 0.8}px) scale(0.7)`, opacity: 1, offset: 0.8 },
      { transform: `translate(${flight.dx}px, ${flight.dy}px) scale(0.55)`, opacity: 0.2 },
    ], { duration: ms(duration), easing: cssEase(ease.inOut), fill: 'forwards' })
    an?.addEventListener('finish', land)
    // the landing never waits on the animation alone (a paused tab, no Web Animations)
    const t = setTimeout(land, ms(duration) + 120)
    return () => { clearTimeout(t); an?.cancel() }
  }, [flight])

  return (
    <>
      <span ref={ref} className={className} data-testid={testId} data-flying={flight ? 'true' : undefined}>{children}</span>
      {flight && createPortal(
        <span ref={ghostRef} className={`fly-ghost${className ? ` ${className}` : ''}`} aria-hidden="true" data-testid="fly-ghost"
          style={{ left: flight.left, top: flight.top, width: flight.width, height: flight.height }}>
          {ghost ?? children}
        </span>,
        document.body,
      )}
    </>
  )
}
