import type { World } from '../types'
import { stage1 } from './stage1'
import { stage2 } from './stage2'
import { stage3 } from './stage3'
import { stage4 } from './stage4'
import { stage5 } from './stage5'
import { stage6 } from './stage6'
import { stage7 } from './stage7'
import { stage8 } from './stage8'

/** The boss's name and id, without its question bank (the map needs only these; Review M1). */
export const SWITCHING_BOSS_INFO = { id: 'sw-boss', title: 'מבחן הדמה' } as const

/**
 * The switching world as the app's map uses it: every stage, and the boss without its bank (`bank: []`). The
 * exam screens load the bank on demand (ui/exam/bossBanks.ts), so it stays out of the main chunk. Content
 * checks and tests use `switchingWorld` (world.ts), which carries the full bank.
 */
export const switchingMapWorld: World = {
  id: 'switching',
  title: 'מיתוג ותכנון לוגי',
  icon: '🔲',
  stages: [stage1, stage2, stage3, stage4, stage5, stage6, stage7, stage8],
  boss: { ...SWITCHING_BOSS_INFO, bank: [] },
}
