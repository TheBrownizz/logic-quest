import { MotionConfig } from 'motion/react'
import type { ReactNode } from 'react'

/**
 * The app's motion root (spec 5.1): `MotionConfig reducedMotion="user"` around the whole app, so every
 * `m.*` component and useMotionReduced follow the user's OS setting.
 *
 * Motion's runtime (LazyMotion + the `m` core) is NOT here: a LazyMotion at the root costs the main chunk
 * ~10 kB gzip on its own (Motion keeps its feature registry inside VisualElement.mjs, so the root would pull
 * the whole VisualElement into the main chunk). It lives in MotionScope instead, which comes with every lazily
 * loaded screen (lazyWithMotion), so Motion's features still arrive by dynamic import. See MOTION.md, "Bundle".
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>
}
