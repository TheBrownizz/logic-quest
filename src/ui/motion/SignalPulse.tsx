import { m } from 'motion/react'
import { polylineKeyframes } from './motionMath'
import { useMotionReduced } from './reduced'

export type Point = readonly [number, number]
const pathOf = (pts: readonly Point[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ')

export interface SignalPulseProps {
  /** The wire, from its driver to its reader, as a polyline in SVG user units. */
  points: readonly Point[]
  /** The wire's value before and after the change. */
  from: 0 | 1
  to: 0 | 1
  /** When the pulse leaves the driver and how long it travels (seconds): take both from pulseSchedule. */
  start: number
  duration: number
  /** Pulse head radius. */
  r?: number
  /** Show the final state only (no head, no travel). */
  instant?: boolean
  className?: string
  'data-testid'?: string
}

/**
 * SignalPulse: a change travelling along one wire. A head (a dot coloured by the new value) moves from the
 * driver to the reader; behind it the wire takes its new value (a 1 lights up behind the head, a 0 goes dark
 * behind it). Before the head passes, the wire still shows its old value, so the picture never runs ahead of
 * the signal. Draw the plain, unlit wire yourself underneath; this draws only the lit part and the head.
 *
 * Retarget on new input by remounting it with a new `key` (the wire jumps to its current `from` and the new
 * pulse starts). Reduced motion or `instant`: the wire shows `to` at once, no head.
 */
export function SignalPulse({ points, from, to, start, duration, r = 5, instant = false, className, ...rest }: SignalPulseProps) {
  const reduced = useMotionReduced()
  const d = pathOf(points)
  const cls = `sig${className ? ` ${className}` : ''}`
  if (reduced || instant || points.length < 2) {
    return <g className={cls} data-motion="pulse" data-pulse="still" {...rest}>{to === 1 && <path className="sig-lit" d={d} />}</g>
  }
  const kf = polylineKeyframes(points)
  const travel = { delay: start, duration, ease: 'linear' as const }
  return (
    <g className={cls} data-motion="pulse" data-pulse="run" {...rest}>
      {from === 0 && to === 1 && (
        <m.path className="sig-lit" d={d} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={travel} />
      )}
      {from === 1 && to === 0 && (
        // the lit part's start follows the head, so it goes dark from the driver onwards
        <m.path className="sig-lit" d={d} initial={{ pathLength: 1, pathOffset: 0 }} animate={{ pathLength: 0, pathOffset: 1 }} transition={travel} />
      )}
      {from === 1 && to === 1 && <path className="sig-lit" d={d} />}
      <m.circle className={`sig-head v${to}`} cx={0} cy={0} r={r} data-testid="sig-head"
        initial={{ x: kf.x[0], y: kf.y[0], opacity: 0 }}
        animate={{ x: kf.x, y: kf.y, opacity: [0, 1, 1, 0] }}
        transition={{ x: { ...travel, times: kf.times }, y: { ...travel, times: kf.times }, opacity: { ...travel, times: [0, 0.12, 0.85, 1] } }} />
    </g>
  )
}
