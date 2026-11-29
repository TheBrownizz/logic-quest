import { lazy, type ComponentType } from 'react'

/**
 * React.lazy for a screen that may use `m.*`: loads the screen and MotionScope (Motion's runtime) together,
 * and renders the screen inside it. Use it for every lazily loaded screen in App.tsx.
 *
 *   const LabRoom = lazyWithMotion(() => import('./lab/LabRoom').then(m => m.LabRoom))
 */
export function lazyWithMotion<P extends object>(load: () => Promise<ComponentType<P>>) {
  return lazy(async () => {
    const [Screen, { MotionScope }] = await Promise.all([load(), import('./MotionScope')])
    const Scoped = (props: P) => <MotionScope><Screen {...props} /></MotionScope>
    return { default: Scoped }
  })
}
