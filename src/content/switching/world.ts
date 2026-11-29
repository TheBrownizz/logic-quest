import type { World } from '../types'
import { switchingBoss } from './boss'
import { switchingMapWorld } from './worldBase'

/** The switching world with its boss's full question bank (content checks, tests, the exam once loaded). */
export const switchingWorld: World = { ...switchingMapWorld, boss: switchingBoss }
