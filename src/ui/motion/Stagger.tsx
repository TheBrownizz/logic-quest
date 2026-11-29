import { createElement, useLayoutEffect, useRef, type ReactNode } from 'react'
import { useMotionReduced } from './reduced'
import { dist, gap as gaps } from './tokens'
import { enter } from './waapi'

type Tag = 'div' | 'ul' | 'ol' | 'tbody' | 'span' | 'section'
type ItemTag = 'div' | 'li' | 'tr' | 'span' | 'a' | 'section'

export interface StaggerProps {
  children?: ReactNode
  as?: Tag
  /** Seconds between items: `gap.tight` for rows and chips, `gap.base` for cards. */
  gap?: number
  /** Seconds before the first item. */
  delay?: number
  /** Rise distance in px. */
  y?: number
  instant?: boolean
  className?: string
  'data-testid'?: string
}

/**
 * Stagger: its StaggerItem descendants enter one after another, in document order, once at mount (cards on
 * the map, table rows). Items added later just appear. Keep it short: with more than ~8 items use
 * `gap.tight` so the last one is in by ~350ms. Main-chunk safe (Web Animations).
 * Reduced motion: all items fade in together (≤120ms), no movement.
 */
export function Stagger({ children, as = 'div', gap = gaps.base, delay = 0, y = dist.rise, instant = false, ...rest }: StaggerProps) {
  const ref = useRef<HTMLElement>(null)
  const reduced = useMotionReduced()
  useLayoutEffect(() => {
    if (instant || !ref.current) return
    const items = Array.from(ref.current.querySelectorAll('[data-stagger-item]'))
    const as = items.map((el, i) => enter(el, { delay: reduced ? 0 : delay + i * gap, y, reduced }))
    return () => as.forEach(a => a?.cancel())
  }, [])
  return createElement(as, { ref, 'data-motion': 'stagger', ...rest }, children)
}

export interface StaggerItemProps {
  children?: ReactNode
  as?: ItemTag
  className?: string
  'data-testid'?: string
  href?: string
  [data: `data-${string}`]: string | number | boolean | undefined
}

/** One item of a Stagger: any depth inside it, entering in document order. */
export function StaggerItem({ children, as = 'div', ...rest }: StaggerItemProps) {
  return createElement(as, { 'data-stagger-item': '', ...rest }, children)
}
