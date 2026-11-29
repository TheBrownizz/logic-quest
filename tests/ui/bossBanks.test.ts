import { describe, it, expect } from 'vitest'
import { worlds } from '../../src/ui/worlds'
import { loadBossBank } from '../../src/ui/exam/bossBanks'
import { switchingWorld } from '../../src/content/switching/world'

describe('Review M1: the boss bank is loaded on demand', () => {
  it('the map world has the boss without its bank, and the same stages as the full world', () => {
    const w = worlds.find(x => x.id === 'switching')!.world!
    expect(w.boss).toEqual({ id: switchingWorld.boss!.id, title: switchingWorld.boss!.title, bank: [] })
    expect(w.stages).toBe(switchingWorld.stages)
  })
  it('loadBossBank gives the full bank; an unknown world has none', async () => {
    expect(await loadBossBank('switching')).toBe(switchingWorld.boss!.bank)
    expect(await loadBossBank('physics1')).toEqual([])
  })
})
