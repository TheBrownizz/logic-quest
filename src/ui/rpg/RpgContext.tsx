import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { hasProgress, type SaveData } from '../../game/progress'
import { buyItem, canBuy, chooseClass, currentClass, equipItem, markSeen, sellItem, unequipSlot, type BuyCheck } from '../../rpg/actions'
import { CLASSES } from '../../rpg/catalog'
import { deriveCoinsEarned, deriveXp, levelBonus, levelFor, rankFor, shownEarned, shownXp, xpFor, type CoinBreakdown, type Rank, type XpBreakdown } from '../../rpg/derive'
import { balance, ownership } from '../../rpg/ownership'
import type { ClassDef, ClassId, SlotId } from '../../rpg/types'
import { uiGet, uiSet } from '../account/uiStorage'
import { parseHash } from '../router'
import { useSave, useSaveInternal } from '../save'

/** Remembered on this device only (spec 5.9.8): the player skipped the class picker. */
export const PICKER_SKIP_KEY = 'lq-ui:class-picker-skipped'
/**
 * Test hook: with `lq-ui:rpg-popups` = `off` the welcome, the class picker and the level-up dialog never open
 * (toasts still do). The e2e suites that are not about the RPG layer set it, so its dialogs don't cover their clicks.
 */
export const POPUPS_KEY = 'lq-ui:rpg-popups'
const popupsOff = () => uiGet(POPUPS_KEY) === 'off'

export interface Toast { id: number; xp: number; coins: number }
/**
 * What the player's last update touching a room gained (the room-solved celebration shows it). `levelUp`:
 * that update raised the level (the header must then show the new level at once, with the level-up dialog).
 */
export interface RoomGain { xp: number; coins: number; at: number; levelUp: boolean }
export interface LevelUp { from: number; to: number; rankFrom: Rank; rankTo: Rank; coins: number }
export interface Welcome { xp: number; coins: number; level: number }

export interface RpgState {
  xp: number
  level: number
  /** XP where the current level starts and where the next one starts. */
  levelStart: number
  nextLevel: number
  rank: Rank
  cls: ClassDef
  classChosen: boolean
  balance: number
  earned: number
  spent: number
  refunded: number
  owned: Set<string>
  /** What selling each owned item refunds: half the price paid for it. */
  refund: (itemId: string) => number
  xpBreakdown: XpBreakdown
  coinBreakdown: CoinBreakdown
}

interface Api {
  state: RpgState
  save: SaveData
  canBuy: (itemId: string) => BuyCheck
  buy: (itemId: string) => void
  sell: (itemId: string) => void
  equip: (itemId: string) => void
  unequip: (slot: SlotId) => void
  choose: (classId: ClassId) => void
  toasts: Toast[]
  levelUp: LevelUp | null
  closeLevelUp: () => void
  welcome: Welcome | null
  closeWelcome: () => void
  /** The class picker: open on the first visit to the map (`first`), or from the profile (`switch`). */
  picker: 'first' | 'switch' | null
  openPicker: () => void
  closePicker: (skipped: boolean) => void
  /** A level-up the tower's companion should still celebrate (cleared once seen). */
  celebrate: number
  /**
   * The XP and coins gained by the player's latest own update that changed this room's saved result
   * (0 and 0 for a solve that improved nothing), or undefined if none happened in this tab yet.
   */
  roomGain: (roomId: string) => RoomGain | undefined
}

const Ctx = createContext<Api | null>(null)

export const levelStartXp = (level: number): number => (level <= 1 ? 0 : xpFor(level))

export function deriveState(save: SaveData): RpgState {
  const xp = shownXp(save)
  const level = levelFor(xp)
  const o = ownership(save.rpg)
  const cls = CLASSES[currentClass(save)]
  return {
    xp, level, levelStart: levelStartXp(level), nextLevel: xpFor(level + 1), rank: rankFor(level), cls, classChosen: save.rpg.classId !== undefined,
    balance: balance(save), earned: shownEarned(save), spent: o.spent, refunded: o.refunded, owned: o.owned, refund: id => Math.floor((o.paid.get(id) ?? 0) / 2),
    xpBreakdown: deriveXp(save), coinBreakdown: deriveCoinsEarned(save),
  }
}

/** True while the room `id` is the current screen (its solve celebration will show the gain). */
const onRoomScreen = (id: string): boolean => {
  const r = parseHash(window.location.hash)
  return r.name === 'room' && r.roomId === id
}

/** How long a toast stays (the toast fades out at the end of it). */
export const TOAST_MS = 3200
const MERGE_MS = 1500

/**
 * The RPG layer's state and its moments (spec 5.6, 5.9.4): toasts and the level-up dialog follow only the
 * player's own updates (useSaveInternal().subscribeLocal), never a sync, an import or a reset; the one-time
 * welcome shows when a save with progress has no seenLevel yet.
 */
export function RpgProvider({ children }: { children: ReactNode }) {
  const [save, update] = useSave()
  const { subscribeLocal } = useSaveInternal()
  const state = useMemo(() => deriveState(save), [save])
  const [toasts, setToasts] = useState<Toast[]>([])
  const [levelUp, setLevelUp] = useState<LevelUp | null>(null)
  const [welcome, setWelcome] = useState<Welcome | null>(null)
  const [picker, setPicker] = useState<'first' | 'switch' | null>(null)
  const [celebrate, setCelebrate] = useState(0)
  const nextId = useRef(1)
  const last = useRef<{ id: number; at: number } | null>(null)
  const gains = useRef(new Map<string, RoomGain>())

  // first load: the welcome summary once, or just mark a new player's level as seen
  useEffect(() => {
    if (save.rpg.seenLevel !== undefined) return
    const s = deriveState(save)
    if (hasProgress(save) && !popupsOff()) setWelcome({ xp: s.xp, coins: s.earned, level: s.level })
    update(d => markSeen(d, deriveState(d).level), { quiet: true })
  }, [save, update])

  useEffect(() => subscribeLocal((before, after) => {
    const xp = shownXp(after) - shownXp(before)
    const coins = shownEarned(after) - shownEarned(before)
    const at = Date.now()
    const levelUp = levelFor(shownXp(after)) > levelFor(shownXp(before))
    let celebrated = false
    for (const id of Object.keys(after.rooms)) {
      if (after.rooms[id] === before.rooms[id]) continue
      gains.current.set(id, { xp: Math.max(0, xp), coins: Math.max(0, coins), at, levelUp })
      if (onRoomScreen(id)) celebrated = true
    }
    // a solve on the room's own screen: its celebration (SolveStars) shows and flies this gain, no toast as well
    if ((xp > 0 || coins > 0) && !celebrated) {
      const now = at
      const l = last.current
      if (l && now - l.at < MERGE_MS) {
        l.at = now
        setToasts(ts => ts.map(t => (t.id === l.id ? { ...t, xp: t.xp + Math.max(0, xp), coins: t.coins + Math.max(0, coins) } : t)))
      } else {
        const id = nextId.current++
        last.current = { id, at: now }
        setToasts(ts => [...ts.slice(-2), { id, xp: Math.max(0, xp), coins: Math.max(0, coins) }])
        setTimeout(() => setToasts(ts => ts.filter(t => t.id !== id)), TOAST_MS)
      }
    }
    const from = before.rpg.seenLevel, to = after.rpg.seenLevel
    if (from !== undefined && to !== undefined && to > from) {
      setCelebrate(c => c + 1)
      if (!popupsOff()) {
        setLevelUp(prev => {
          const start = prev ? prev.from : from
          return { from: start, to, rankFrom: rankFor(start), rankTo: rankFor(to), coins: levelBonus(to) - levelBonus(start) }
        })
      }
    }
  }), [subscribeLocal])

  // the picker opens once on the map for a player without a class who has not skipped it here; a class that
  // arrives by sync closes it
  const chosen = save.rpg.classId !== undefined
  useEffect(() => { if (chosen && picker === 'first') setPicker(null) }, [chosen, picker])

  const act = useCallback((fn: (d: SaveData, now: number) => SaveData) => { update(d => fn(d, Date.now()), { quiet: true }) }, [update])
  const api = useMemo<Api>(() => ({
    state, save,
    canBuy: id => canBuy(save, id),
    buy: id => act((d, now) => buyItem(d, id, now)),
    sell: id => act((d, now) => sellItem(d, id, now)),
    equip: id => act((d, now) => equipItem(d, id, now)),
    unequip: slot => act((d, now) => unequipSlot(d, slot, now)),
    choose: id => act((d, now) => chooseClass(d, id, now)),
    toasts,
    levelUp, closeLevelUp: () => setLevelUp(null),
    welcome, closeWelcome: () => setWelcome(null),
    picker,
    openPicker: () => setPicker('switch'),
    closePicker: skipped => { if (skipped && picker === 'first') uiSet(PICKER_SKIP_KEY, '1'); setPicker(null) },
    celebrate,
    roomGain: id => gains.current.get(id),
  }), [state, save, act, toasts, levelUp, welcome, picker, celebrate])
  return <Ctx.Provider value={api}><FirstPicker set={setPicker} busy={welcome !== null || levelUp !== null} chosen={chosen} open={picker !== null} />{children}</Ctx.Provider>
}

/** Opens the first-visit picker on the map, after the welcome is closed. */
function FirstPicker({ set, busy, chosen, open }: { set: (p: 'first') => void; busy: boolean; chosen: boolean; open: boolean }) {
  const [hash, setHash] = useState(() => window.location.hash)
  useEffect(() => {
    const on = () => setHash(window.location.hash)
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const onMap = hash === '' || hash === '#' || hash === '#/'
  useEffect(() => {
    if (onMap && !busy && !chosen && !open && !popupsOff() && uiGet(PICKER_SKIP_KEY) !== '1') set('first')
  }, [onMap, busy, chosen, open, set])
  return null
}

/** useRpg, or null outside an RpgProvider (components that also render in isolated unit tests). */
export function useRpgMaybe(): Api | null {
  return useContext(Ctx)
}

export function useRpg(): Api {
  const c = useContext(Ctx)
  if (!c) throw new Error('useRpg must be used inside RpgProvider')
  return c
}
