/**
 * Count-up math (pure, unit tested in tests/ui/motion.test.ts). Its own module because it ships in the main
 * chunk (the header's counters); the rest of the math is in motionMath.ts, which only lazy chunks need.
 */

// ---------------------------------------------------------------------------------------------------------------
// count-up

/** The count-up's curve: fast at first, settling on the target. */
export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3)

/**
 * The number a count-up shows at progress `t` (0..1) from `from` to `to`: whole numbers only, exactly `from`
 * at t ≤ 0 and exactly `to` at t ≥ 1, and never past the target (it moves monotonically toward `to`).
 */
export function countUpValue(from: number, to: number, t: number): number {
  if (t <= 0) return from
  if (t >= 1) return to
  const v = from + (to - from) * easeOutCubic(t)
  // round toward `from`, so the target only shows once the count is really done
  return to >= from ? Math.min(to, Math.floor(v)) : Math.max(to, Math.ceil(v))
}

/**
 * How long a count-up of `delta` takes, in seconds: 0 for no change, otherwise between `min` and `max`,
 * growing with the size of the change (log scale, so +5 and +500 both feel quick).
 */
export function countUpDuration(delta: number, min = 0.3, max = 0.6): number {
  const d = Math.abs(delta)
  if (d === 0) return 0
  return Math.min(max, Math.max(min, min + Math.log10(d + 1) * 0.12))
}
