/**
 * The motion language's tokens (spec 5.1). Every animation in the app takes its duration, curve, spring and
 * distance from here, so the whole site moves the same way. Durations are in seconds (Motion's unit); use
 * `ms()` for timers. Budgets (plan, Global Constraints): feedback 120–250ms, transitions 200–350ms,
 * explanatory widget motion ≤ 900ms in total, celebrations ≤ 1.6s and skippable.
 */

/** Durations, seconds. */
export const dur = {
  /** Feedback: a press, a toggle, a bump (120–250ms band). Also the longest fade allowed under reduced motion. */
  fast: 0.15,
  /** Feedback and small entrances (a pop, a shake). */
  base: 0.24,
  /** Screen and step transitions (200–350ms band). */
  slow: 0.32,
  /** One explanatory segment, e.g. a signal crossing one wire. A whole explanation must stay ≤ `explainMax`. */
  explain: 0.28,
  /** The cap for a whole explanatory sequence in a widget. */
  explainMax: 0.9,
  /** The cap for a whole celebration (skippable). */
  celebrate: 1.6,
} as const

/** Cubic-bezier curves. */
export const ease = {
  /** Things arriving or settling (most entrances, fades, count-ups' visual feel). */
  out: [0.22, 1, 0.36, 1] as [number, number, number, number],
  /** Things travelling from A to B (a pulse along a wire, a fly to the header). */
  inOut: [0.65, 0, 0.35, 1] as [number, number, number, number],
  /** Constant speed (a signal along a wire reads as "travelling", not "easing"). */
  linear: 'linear' as const,
}

/** Springs, as perceptual duration + bounce (Motion's `visualDuration`), so they fit the duration budgets. */
export const spring = {
  /** UI that must feel immediate: a toggle knob, a counter bump. */
  snappy: { type: 'spring' as const, visualDuration: 0.18, bounce: 0.15 },
  /** Panels and screens settling. */
  soft: { type: 'spring' as const, visualDuration: 0.3, bounce: 0.05 },
  /** Rewards: a star popping in. */
  bouncy: { type: 'spring' as const, visualDuration: 0.3, bounce: 0.45 },
}

/** Distances, px. Keep movement small: it should be noticed, not watched. */
export const dist = {
  /** A wrong-answer shake's amplitude. */
  shake: 6,
  /** How far an entering item rises (Reveal, Stagger). */
  rise: 10,
  /** How far a screen slides in (PageTransition). */
  slide: 24,
} as const

/** Gaps between staggered items, seconds. */
export const gap = {
  /** Lists of many small things (table rows, chips). */
  tight: 0.035,
  /** Cards. */
  base: 0.06,
  /** Rewards counted one by one (stars). */
  reward: 0.16,
} as const

/** A fade under reduced motion: opacity only, never longer than this (spec 3). */
export const reducedFade = { duration: dur.fast * 0.8, ease: ease.out }

/** Seconds → milliseconds, for timers. */
export const ms = (s: number): number => Math.round(s * 1000)

/** A curve as CSS/WAAPI easing, for the few primitives that animate with the Web Animations API. */
export const cssEase = (c: readonly [number, number, number, number]): string => `cubic-bezier(${c.join(', ')})`
