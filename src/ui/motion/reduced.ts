import { useReducedMotionConfig } from 'motion/react'

/**
 * True when motion should show final states at once, exactly as Motion decides it for `m.*` components:
 * MotionConfig `reducedMotion` is "always", or "user" (the app's setting) and the OS asks for reduced motion
 * (Playwright: `reducedMotion: 'reduce'`). Use it for everything Motion's own reduced mode does not cover:
 * count-ups, pathLength, WAAPI and timers you schedule yourself.
 */
export function useMotionReduced(): boolean {
  return !!useReducedMotionConfig()
}
