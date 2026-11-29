import { dur, ease } from './tokens'

/**
 * For `m.*` elements (lazy chunks only): a bump keyed by a counter. Spread on the element; each time `n`
 * changes it scales 1 → 1.22 → 1. n = 0 is at rest. Reduced motion: Motion skips the scale.
 */
export function bumpProps(n: number) {
  return {
    initial: false as const,
    animate: n === 0 ? 'rest' : n % 2 ? 'a' : 'b',
    variants: {
      rest: { scale: 1 },
      a: { scale: [1, 1.22, 1], transition: { duration: dur.base, ease: ease.out } },
      b: { scale: [1, 1.22, 1], transition: { duration: dur.base, ease: ease.out } },
    },
  }
}
