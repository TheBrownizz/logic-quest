import { useCallback, useRef, type RefObject } from 'react'
import { useMotionReduced } from './reduced'
import { shake as play } from './waapi'

/**
 * useShake: a gentle horizontal shake for a wrong answer (spec 5.2: no shouting red). Put `ref` on the
 * element and call `shake()` right after grading it wrong; calling it again restarts it (never queues).
 * Grading stays instant: the shake is decoration after the fact. Reduced motion: nothing moves.
 * Main-chunk safe (Web Animations).
 *
 *   const [ref, shake] = useShake<HTMLDivElement>()
 *   <div ref={ref}>…</div>
 */
export function useShake<T extends Element = HTMLElement>(): [RefObject<T>, () => void] {
  const ref = useRef<T>(null)
  const last = useRef<Animation | null>(null)
  const reduced = useMotionReduced()
  const shake = useCallback(() => {
    last.current?.cancel()
    last.current = play(ref.current, reduced)
  }, [reduced])
  return [ref, shake]
}
