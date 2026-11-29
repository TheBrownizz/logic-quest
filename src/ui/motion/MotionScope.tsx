import { domAnimation, LazyMotion } from 'motion/react'
import type { ReactNode } from 'react'

/**
 * Motion's runtime for one lazily loaded screen: LazyMotion with `domAnimation` (animations, variants, exit,
 * hover/tap/focus, inView; no `layout`, no drag) in `strict` mode, so a full `motion.*` component throws:
 * use `m.*`. This module is only ever reached through a dynamic import (lazyWithMotion), so domAnimation and
 * the `m` core load with the screen's chunk, never with the main chunk. Its features are already loaded
 * when the screen first renders: no frame of `m.*` elements frozen at their `initial`.
 */
export function MotionScope({ children }: { children: ReactNode }) {
  return <LazyMotion features={domAnimation} strict>{children}</LazyMotion>
}
