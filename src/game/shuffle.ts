import { mulberry32 } from './run'

/** FNV-1a, 32 bits: a stable number for a string (a room or step id), to seed a shuffle that survives reloads. */
export function hashString(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) }
  return h >>> 0
}

/** A random order of 0..n-1 (Fisher–Yates). `order[k]` is the source index shown at position k. */
export function shuffledOrder(n: number, rng: () => number): number[] {
  const o = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[o[i], o[j]] = [o[j], o[i]]
  }
  return o
}

/** The same order every time for the same key (a room id, `lesson/step`). */
export const seededOrder = (n: number, key: string): number[] => shuffledOrder(n, mulberry32(hashString(key)))
