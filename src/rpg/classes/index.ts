import { useEffect, useState } from 'react'
import type { ClassArt, ClassId } from '../types'
import '../art/art.css'

/**
 * Every class's art (the ClassArt contract, src/rpg/types.ts), loaded per class on first use (review M-7): the map
 * card and the tower fetch only the current class; the class picker fetches all ten. Each class file keeps its
 * default export.
 */
export const CLASS_LOADERS: Record<ClassId, () => Promise<{ default: ClassArt }>> = {
  vlsi: () => import('./vlsi'),
  device: () => import('./device'),
  power: () => import('./power'),
  rf: () => import('./rf'),
  dsp: () => import('./dsp'),
  control: () => import('./control'),
  embedded: () => import('./embedded'),
  photonics: () => import('./photonics'),
  biomed: () => import('./biomed'),
  theorist: () => import('./theorist'),
}

const cache = new Map<ClassId, ClassArt>()
const pending = new Map<ClassId, Promise<ClassArt>>()

export function loadClassArt(id: ClassId): Promise<ClassArt> {
  const hit = cache.get(id)
  if (hit) return Promise.resolve(hit)
  let p = pending.get(id)
  if (!p) {
    p = CLASS_LOADERS[id]().then(m => { cache.set(id, m.default); pending.delete(id); return m.default })
    p.catch(() => pending.delete(id)) // a failed chunk load can be retried on the next render
    pending.set(id, p)
  }
  return p
}

/** The class's art once loaded (synchronously when it already is), else null while it loads. */
export const cachedClassArt = (id: ClassId): ClassArt | undefined => cache.get(id)

export function useClassArt(id: ClassId): ClassArt | null {
  const [, setLoaded] = useState(0)
  const art = cache.get(id) ?? null
  useEffect(() => {
    if (cache.has(id)) return
    let live = true
    loadClassArt(id).then(() => { if (live) setLoaded(n => n + 1) }, () => {})
    return () => { live = false }
  }, [id])
  return art
}
