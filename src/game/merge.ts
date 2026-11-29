import { gateCount, type Chip } from '../logic/circuit'
import { emptySave, parseSave, upsertAttempts, type LessonProgress, type RoomResult, type SaveData } from './progress'
import { canonRpg, cleanEquipped, unionEvents } from '../rpg/data'
import { raiseFloors } from '../rpg/derive'
import { ownership } from '../rpg/ownership'
import { SLOT_IDS, type Equipped, type RpgData } from '../rpg/types'

/** What a rule may need besides its own field: which side is newer (by savedAt), and whether they tie. */
export interface MergeCtx { localNewer: boolean; tie: boolean }

type Req = Required<SaveData>
/**
 * How each SaveData field is merged (spec 5.3 and 5.7.1), as code. `mergeSaves` is built from exactly these
 * functions, so a field added to SaveData without one does not compile, and a field cannot have "a rule" that
 * is not implemented. Both sides arrive normalised (parseSave), so every field is present.
 */
export const MERGE_RULES: { [K in keyof SaveData]-?: (local: Req[K], remote: Req[K], ctx: MergeCtx) => Req[K] } = {
  /** stays 1. Unknown fields (outside SaveData): from the newer save by savedAt, local wins a tie (see mergeSaves). */
  version: () => 1,
  /** per room, each flag is OR-ed */
  rooms: (l, r) => mergeRooms(l, r),
  /** union by name; the chip with fewer gates wins */
  chips: (l, r) => mergeChips(l, r),
  /** union; for the same room the local (current device) draft wins */
  drafts: (l, r) => ({ ...r, ...l }),
  knowledge: (l, r) => union(l, r),
  /** max per stage */
  bestRun: (l, r) => {
    const out: Record<string, number> = { ...l }
    for (const [k, v] of Object.entries(r)) out[k] = k in out ? Math.max(out[k], v) : v
    return out
  },
  flagged: (l, r) => union(l, r),
  /** union: help coming back from another device only costs a star, never hides one */
  helped: (l, r) => ({ ...r, ...l }),
  /** done is OR-ed; stepId from the save with the higher savedAt (a tie takes the larger stepId by string comparison) */
  lessons: (l, r, c) => mergeLessons(l, r, c),
  openStages: (l, r) => union(l, r),
  /** attempts united by `at` (one per `at`, progress.betterAttempt), oldest first, the newest MAX_EXAM_ATTEMPTS kept */
  exams: (l, r) => ({ attempts: upsertAttempts(l.attempts, r.attempts) }),
  savedAt: (l, r) => Math.max(l, r),
  /** a different generation wins wholesale before any rule runs (see mergeSaves); equal generations stay */
  resetGen: (l, r) => Math.max(l, r),
  /** field by field, by RPG_MERGE_RULES */
  rpg: (l, r) => mergeRpg(l, r),
}

/**
 * How each SaveData.rpg field is merged (spec 5.3, 5.9), as code. Typed over RpgData, so a field added there
 * without a rule does not compile. Each rule sees both sides whole (the class and its time go together).
 */
export const RPG_MERGE_RULES: { [K in keyof RpgData]-?: (local: RpgData, remote: RpgData) => RpgData[K] } = {
  /** the later classAt wins; the same moment takes the larger id (deterministic) */
  classId: (l, r) => classWinner(l, r).classId,
  classAt: (l, r) => classWinner(l, r).classAt,
  /** union by (itemId, at); ownership replays them in time order (rpg/ownership.ts) */
  purchases: (l, r) => unionEvents(l.purchases, r.purchases),
  sales: (l, r) => unionEvents(l.sales, r.sales),
  /** the later equippedAt wins (a tie: per slot, the larger id); an item the merged events don't own becomes null */
  equipped: (l, r) => mergeEquipped(l, r),
  equippedAt: (l, r) => maxOpt(l.equippedAt, r.equippedAt),
  /** high-water marks: max */
  xpFloor: (l, r) => Math.max(l.xpFloor, r.xpFloor),
  earnedFloor: (l, r) => Math.max(l.earnedFloor, r.earnedFloor),
  seenLevel: (l, r) => maxOpt(l.seenLevel, r.seenLevel),
}

const maxOpt = (a: number | undefined, b: number | undefined): number | undefined => (a === undefined ? b : b === undefined ? a : Math.max(a, b))

function classWinner(l: RpgData, r: RpgData): Pick<RpgData, 'classId' | 'classAt'> {
  const tl = l.classAt ?? -1, tr = r.classAt ?? -1
  const w = tl !== tr ? (tl > tr ? l : r) : ((l.classId ?? '') >= (r.classId ?? '') ? l : r)
  return { classId: w.classId, classAt: w.classId === undefined ? undefined : w.classAt }
}

function mergeEquipped(l: RpgData, r: RpgData): Equipped {
  const owned = ownership({ purchases: unionEvents(l.purchases, r.purchases), sales: unionEvents(l.sales, r.sales) }).owned
  // Unowned items are dropped from both sides first, so merging the result again changes nothing.
  // ... and so is any signature item of a class other than the merged one (a switch on one device, an equip on
  // another; review I-1)
  const cls = classWinner(l, r).classId
  const a = cleanEquipped(l.equipped, owned, cls), b = cleanEquipped(r.equipped, owned, cls)
  const tl = l.equippedAt ?? -1, tr = r.equippedAt ?? -1
  if (tl !== tr) return tl > tr ? a : b
  const out = { ...a }
  for (const s of SLOT_IDS) { const x = a[s], y = b[s]; out[s] = x === null ? y : y === null ? x : x >= y ? x : y }
  return out
}

function mergeRpg(l: RpgData, r: RpgData): RpgData {
  const out = {} as Record<string, unknown>
  for (const [k, rule] of Object.entries(RPG_MERGE_RULES)) out[k] = (rule as (a: RpgData, b: RpgData) => unknown)(l, r)
  return canonRpg(out as unknown as RpgData)
}

const union = (a: string[], b: string[]): string[] => [...new Set([...a, ...b])]

function mergeRooms(a: Record<string, RoomResult>, b: Record<string, RoomResult>): Record<string, RoomResult> {
  const out: Record<string, RoomResult> = {}
  for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[id], y = b[id]
    out[id] = {
      solved: !!(x?.solved || y?.solved),
      optimal: !!(x?.optimal || y?.optimal),
      noHints: !!(x?.noHints || y?.noHints),
    }
  }
  return out
}

/** Real gate count with nested chips expanded, each resolved against its own side's chips. Unresolvable: Infinity (loses). */
function realGates(c: Chip, chips: Record<string, Chip>): number {
  try { return gateCount(c.circuit, chips, [c.name]) } catch { return Infinity }
}

/** Fewer gates wins; on a tie the smaller JSON wins, so the result doesn't depend on the argument order. */
function betterChip(x: Chip, y: Chip, xChips: Record<string, Chip>, yChips: Record<string, Chip>): Chip {
  const gx = realGates(x, xChips), gy = realGates(y, yChips)
  if (gx !== gy) return gx < gy ? x : y
  return JSON.stringify(x) <= JSON.stringify(y) ? x : y
}

function mergeChips(a: Record<string, Chip>, b: Record<string, Chip>): Record<string, Chip> {
  const out: Record<string, Chip> = { ...a }
  for (const [n, c] of Object.entries(b)) out[n] = n in a ? betterChip(a[n], c, a, b) : c
  return out
}

function mergeLesson(x: LessonProgress, y: LessonProgress, xNewer: boolean, tie: boolean): LessonProgress {
  const newer = tie ? (x.stepId >= y.stepId ? x : y) : xNewer ? x : y
  const done = x.done || y.done
  const out: LessonProgress = { stepId: newer.stepId, done }
  const doneSides = [x, y].filter(l => l.done)
  if (done && doneSides.every(l => l.skipped)) out.skipped = true
  if (x.quizFailedAt !== undefined || y.quizFailedAt !== undefined) out.quizFailedAt = Math.max(x.quizFailedAt ?? 0, y.quizFailedAt ?? 0)
  return out
}

function mergeLessons(a: Record<string, LessonProgress>, b: Record<string, LessonProgress>, c: MergeCtx): Record<string, LessonProgress> {
  const out: Record<string, LessonProgress> = {}
  for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[id], y = b[id]
    out[id] = x && y ? mergeLesson(x, y, c.localNewer, c.tie) : { ...(x ?? y) }
  }
  return out
}

/**
 * Merges two saves of the same player (this device and the server) without ever losing progress.
 * Pure; does not mutate its arguments. Symmetric except `drafts`, where `local` wins (spec 5.7.1).
 */
export function mergeSaves(localIn: SaveData, remoteIn: SaveData): SaveData {
  const l = parseSave(localIn), r = parseSave(remoteIn)
  if (!l || !r) return l ?? r ?? emptySave() // a malformed side is ignored; the valid side is kept as is
  const gl = l.resetGen ?? 0, gr = r.resetGen ?? 0
  if (gl !== gr) return gl > gr ? l : r // a reset happened on one side: nothing from the older generation survives
  // the merged progress can show more than either side did: the RPG high-water marks follow it (spec 5.9.3)
  return raiseFloors(mergeValid(l, r))
}

function mergeValid(local: SaveData, remote: SaveData): SaveData {
  const ta = local.savedAt ?? 0, tb = remote.savedAt ?? 0
  const ctx: MergeCtx = { localNewer: ta > tb, tie: ta === tb }
  const newer = tb > ta ? remote : local
  const older = newer === remote ? local : remote
  // Fields outside SaveData (written by a newer app version): the newer save wins, older-only ones are kept.
  const out: Record<string, unknown> = { ...older, ...newer }
  const rules = MERGE_RULES as Record<string, (l: unknown, r: unknown, c: MergeCtx) => unknown>
  const l = local as unknown as Record<string, unknown>, r = remote as unknown as Record<string, unknown>
  for (const key of Object.keys(rules)) out[key] = rules[key](l[key], r[key], ctx)
  return out as unknown as SaveData
}
