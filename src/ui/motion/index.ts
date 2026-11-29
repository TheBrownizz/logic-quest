/**
 * The motion language (spec 5.1). Read MOTION.md before using it. Import from the individual modules in
 * main-chunk code (this barrel also names the m-based primitives; tree-shaking keeps unused ones out, but
 * direct imports make the chunk boundary obvious). MotionScope is deliberately not exported here.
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
export { bumpProps } from './bumpProps'
export { holdFlyTarget, landOnFlyTarget, useFlyTarget, type FlyTargetName } from './flyBus'
export { PathDraw } from './PathDraw'
export { SignalPulse, type Point } from './SignalPulse'
export { PageTransition } from './PageTransition'
export { play, enter, pop, shake, bump } from './waapi'
export { useSkippable } from './useSkippable'
export { countUpDuration, countUpValue, easeOutCubic } from './countUpMath'
export { celebrationTimeline, polylineKeyframes, pulseSchedule, type PulseNet, type PulseSchedule } from './motionMath'
