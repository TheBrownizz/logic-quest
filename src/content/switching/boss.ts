import type { Boss } from '../types'
import { bossBank } from './boss-bank'
import { SWITCHING_BOSS_INFO } from './worldBase'

/** The switching world's boss (spec 6.1): opens by the 60% rule on the last stage; no lessons. */
export const switchingBoss: Boss = { ...SWITCHING_BOSS_INFO, bank: bossBank }
