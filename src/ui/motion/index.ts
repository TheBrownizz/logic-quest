/**
 * The motion language (spec 5.1). Read MOTION.md before using it.
 * MAIN-CHUNK SAFE ONLY: everything here works in any file. The `m`-based pieces (PathDraw, SignalPulse,
 * bumpProps, motionMath, MotionScope) are deliberately NOT exported: import them by path from lazy-chunk
 * code only. tests/ui/motionChunks.test.ts fails if a main-chunk file reaches them.
 */
export { MotionProvider } from './MotionProvider'
export { lazyWithMotion } from './lazyWithMotion'
export { useMotionReduced } from './reduced'
export * as tokens from './tokens'
export { dur, ease, spring, dist, gap, reducedFade, ms } from './tokens'
export { Reveal } from './Reveal'
export { Stagger, StaggerItem } from './Stagger'
export { Pop } from './Pop'
export { useShake } from './useShake'
export { CountUp, useCountUp } from './CountUp'
export { FlyTo } from './FlyTo'
export { holdFlyTarget, landOnFlyTarget, useFlyTarget, type FlyTargetName } from './flyBus'
export { PageTransition } from './PageTransition'
export { play, enter, pop, shake, bump } from './waapi'
export { useSkippable } from './useSkippable'
export { countUpDuration, countUpValue, easeOutCubic } from './countUpMath'
