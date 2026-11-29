import { describe, it, expect } from 'vitest'
import { levelUpTimeline } from '../../src/ui/rpg/RpgOverlays'
import { comboScale } from '../../src/ui/run/RunScreen'
import { dur } from '../../src/ui/motion/tokens'

describe('motion Task 2 timing', () => {
  it('the level-up burst stays within the celebration budget, in order', () => {
    for (const rank of [false, true]) for (const coins of [false, true]) {
      const t = levelUpTimeline(rank, coins)
      expect(t.end).toBeLessThanOrEqual(dur.celebrate)
      expect(t.panel).toBeLessThanOrEqual(t.rays)
      expect(t.num).toBeLessThanOrEqual(t.rank)
      expect(t.rank).toBeLessThanOrEqual(t.coins)
    }
  })
  it('the combo grows with the multiplier and rests at 1 for ×1', () => {
    expect(comboScale(1)).toBe(1)
    expect(comboScale(5)).toBeCloseTo(1.24)
    expect(comboScale(3)).toBeGreaterThan(comboScale(2))
  })
})
