import { describe, it, expect } from 'vitest'
import { hashString, seededOrder, shuffledOrder } from '../../src/game/shuffle'
import { mulberry32 } from '../../src/game/run'

describe('seeded shuffles', () => {
  it('shuffledOrder is a permutation, deterministic for a seeded rng', () => {
    for (let seed = 1; seed < 30; seed++) {
      const o = shuffledOrder(6, mulberry32(seed))
      expect([...o].sort()).toEqual([0, 1, 2, 3, 4, 5])
      expect(shuffledOrder(6, mulberry32(seed))).toEqual(o)
    }
    expect(shuffledOrder(0, mulberry32(1))).toEqual([])
    expect(shuffledOrder(1, mulberry32(1))).toEqual([0])
  })
  it('seededOrder is stable per key and differs between keys', () => {
    expect(seededOrder(4, 'sw-6-r2')).toEqual(seededOrder(4, 'sw-6-r2'))
    const firsts = new Set(Array.from({ length: 40 }, (_, i) => seededOrder(4, `k${i}`)[0]))
    expect(firsts.size).toBe(4)
    expect(hashString('a')).not.toBe(hashString('b'))
  })
})
