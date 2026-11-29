import { useEffect, useState } from 'react'
import type { ExamQuestion, World } from '../../content/types'

/** The question bank of each world's boss, loaded on demand (Review M1: it is not in the main chunk). */
const LOADERS: Record<string, () => Promise<ExamQuestion[]>> = {
  switching: () => import('../../content/switching/boss-bank').then(m => m.bossBank),
}

export function loadBossBank(worldId: string): Promise<ExamQuestion[]> {
  const load = LOADERS[worldId]
  return load ? load() : Promise.resolve([])
}

/** The world's bank: its own when it has one (tests), else loaded; null while loading. */
export function useBossBank(world: World | undefined): ExamQuestion[] | null {
  const own = world?.boss?.bank.length ? world.boss.bank : null
  const [loaded, setLoaded] = useState<ExamQuestion[] | null>(null)
  useEffect(() => {
    if (own || !world) return
    let live = true
    void loadBossBank(world.id).then(b => { if (live) setLoaded(b) })
    return () => { live = false }
  }, [own, world])
  return own ?? loaded
}
