import type { Chip, Circuit } from '../logic/circuit'
import { emptyRpg, normalizeRpg } from '../rpg/data'
import { raiseFloors } from '../rpg/derive'
import type { RpgData } from '../rpg/types'

export interface RoomResult { solved: boolean; optimal: boolean; noHints: boolean }
/**
 * A lesson's progress. `stepId` is the step the player is on (an id, not an index, so editing a lesson can't
 * shift it; an unknown id resumes at the start). `done`: the end was reached or the skip quiz passed.
 * `skipped`: done through the skip quiz only. `quizFailedAt`: when the skip quiz last failed (ms since epoch).
 */
export interface LessonProgress { stepId: string; done: boolean; skipped?: boolean; quizFailedAt?: number }
/**
 * One finished mock exam: when it ended (ms since epoch), the score out of 100 (short mode already scaled), and
 * the points of each topic 1–4 out of 25 (-1 for a topic the exam did not ask). `mode` is optional (older entries).
 */
export interface ExamAttempt { at: number; score: number; perTopic: number[]; mode?: 'full' | 'short' }
/** Mock-exam results, the last 20 attempts oldest first. Optional in stored saves; loaded as { attempts: [] }. */
export interface ExamRecord { attempts: ExamAttempt[] }
export interface SaveData {
  version: 1
  rooms: Record<string, RoomResult>
  chips: Record<string, Chip>
  drafts: Record<string, Circuit>
  knowledge: string[]
  bestRun: Record<string, number>
  flagged: string[]
  /** Rooms where help (a hint, autofill, a retry after seeing the answer) was used since the player last started the room over. A solve keeps it. */
  helped: Record<string, true>
  /** Lesson progress by lesson id. Optional in stored saves (older v1 saves have none); loaded as {}. */
  lessons: Record<string, LessonProgress>
  /**
   * Stages whose rooms and run were opened by finishing their lessons. Kept so the unlock is permanent even if
   * lessons are added to the stage later. Optional in stored saves; loaded as [].
   */
  openStages: string[]
  /** Mock-exam attempts (see ExamAttempt). */
  exams: ExamRecord
  /** When this save was last written (ms since epoch); 0 if unknown. Set by `LocalProgressStore.save`. Used to pick the newer side when merging. */
  savedAt?: number
  /**
   * Reset generation, 0 by default. An explicit reset while signed in bumps it; merging two saves with different
   * generations takes the higher one wholesale, so a reset reaches every device and old progress can't flow back.
   */
  resetGen?: number
  /**
   * The RPG layer (src/rpg, spec 5.3 and 5.9): the class, purchase and sale events, equipped items and the
   * high-water marks. XP and earned coins are derived from the fields above, never stored. Optional in stored
   * saves; loaded as emptyRpg(), with the floors raised to what the save shows.
   */
  rpg: RpgData
}
export interface ProgressStore {
  /** The storage key of a local store (per-owner), when it has one; used to react to other tabs' writes. */
  readonly storageKey?: string
  load(): SaveData
  /** The stored save if another writer (another tab) changed it since this store last read or wrote it; else `fallback`. */
  latest(fallback: SaveData): SaveData
  save(d: SaveData): void
  /** The save as a downloadable JSON file (the caller passes its in-memory save). */
  exportJSON(d: SaveData): string
  /** Parses and validates an exported file. It does not write: the caller loads `data` into its save. */
  importJSON(s: string): { ok: true; data: SaveData } | { ok: false; error: string }
}

export const SAVE_KEY = 'logic-quest-save'
export const BACKUP_KEY = 'logic-quest-save-backup'

export function emptySave(): SaveData {
  return { version: 1, rooms: {}, chips: {}, drafts: {}, knowledge: [], bestRun: {}, flagged: [], helped: {}, lessons: {}, openStages: [], exams: { attempts: [] }, savedAt: 0, resetGen: 0, rpg: emptyRpg() }
}

/** Fields that say nothing about what the player did (so they never count as progress). */
const META_FIELDS: (keyof SaveData)[] = ['version', 'savedAt', 'resetGen',
  // the class, the high-water marks and seenLevel are not progress; coins to buy anything come from fields that are
  'rpg']

function nonEmpty(v: unknown): boolean {
  if (Array.isArray(v)) return v.length > 0
  if (typeof v === 'object' && v !== null) return Object.values(v).some(nonEmpty)
  return v !== undefined && v !== null
}

/**
 * True when the save holds anything the player earned or made. Derived from the save's own fields (every key of
 * `emptySave()` except the metadata ones), so a field added later (e.g. exam attempts) counts without a list to update.
 */
export function hasProgress(d: SaveData): boolean {
  const rec = d as unknown as Record<string, unknown>
  return Object.keys(rec).filter(k => !META_FIELDS.includes(k as keyof SaveData)).some(k => nonEmpty(rec[k]))
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isStrArr = (v: unknown): v is string[] => Array.isArray(v) && v.every(x => typeof x === 'string')

const validCircuit = (v: unknown): v is Circuit =>
  isObj(v) && Array.isArray(v.nodes) && Array.isArray(v.wires) &&
  v.nodes.every(n => isObj(n) && typeof n.id === 'string') &&
  v.wires.every(w => isObj(w) && isObj(w.from) && isObj(w.to))

const validChip = (v: unknown): v is Chip =>
  isObj(v) && typeof v.name === 'string' && isStrArr(v.inputs) && isStrArr(v.outputs) && validCircuit(v.circuit)

function filterEntries<T>(o: Record<string, unknown>, ok: (v: unknown, key: string) => v is T): Record<string, T> {
  return Object.fromEntries(Object.entries(o).filter(([k, x]) => ok(x, k))) as Record<string, T>
}

const canonLesson = (l: LessonProgress): LessonProgress => (l.done && l.skipped === true || l.skipped === undefined ? l : (({ skipped: _s, ...rest }) => rest)(l))
const uniq = (a: string[]): string[] => [...new Set(a)]

const validLesson = (v: unknown): v is LessonProgress =>
  isObj(v) && typeof v.stepId === 'string' && typeof v.done === 'boolean' &&
  (v.skipped === undefined || typeof v.skipped === 'boolean') &&
  (v.quizFailedAt === undefined || (typeof v.quizFailedAt === 'number' && Number.isFinite(v.quizFailedAt)))

/** A chip is stored under its own name; an entry under another key is dropped. */
const validChipEntry = (v: unknown, key: string): v is Chip => validChip(v) && v.name === key

/** Attempts kept in SaveData.exams. */
export const MAX_EXAM_ATTEMPTS = 20

const validAttempt = (v: unknown): v is ExamAttempt =>
  isObj(v) && typeof v.at === 'number' && Number.isFinite(v.at) &&
  typeof v.score === 'number' && v.score >= 0 && v.score <= 100 &&
  Array.isArray(v.perTopic) && v.perTopic.length === 4 && v.perTopic.every(n => typeof n === 'number' && n >= -1 && n <= 25) &&
  (v.mode === undefined || v.mode === 'full' || v.mode === 'short')

/** A canonical copy (fixed key order, own perTopic array), so JSON comparison and storage are stable. */
const copyAttempt = (a: ExamAttempt): ExamAttempt => ({ at: a.at, score: a.score, perTopic: [...a.perTopic], ...(a.mode ? { mode: a.mode } : {}) })

/**
 * The one tie rule for two attempts with the same `at` (the same exam, seen twice): the higher score wins, then
 * the smaller JSON, so the result never depends on which side or which order they came in.
 */
export function betterAttempt(x: ExamAttempt, y: ExamAttempt): ExamAttempt {
  if (x.score !== y.score) return x.score > y.score ? x : y
  return JSON.stringify(copyAttempt(x)) <= JSON.stringify(copyAttempt(y)) ? x : y
}

/**
 * `base` plus `add`, one attempt per `at` (betterAttempt), oldest first, the newest MAX_EXAM_ATTEMPTS kept.
 * Used to load (normalizeExams), to record (recordExam) and to merge two devices (merge.ts). Returns copies.
 */
export function upsertAttempts(base: ExamAttempt[], add: ExamAttempt[]): ExamAttempt[] {
  const byAt = new Map<number, ExamAttempt>()
  for (const a of [...base, ...add]) { const b = byAt.get(a.at); byAt.set(a.at, b ? betterAttempt(b, a) : a) }
  return [...byAt.values()].sort((a, b) => a.at - b.at).slice(-MAX_EXAM_ATTEMPTS).map(copyAttempt)
}

/** Valid attempts only, one per `at`, oldest first, the last MAX_EXAM_ATTEMPTS. */
export function normalizeExams(v: unknown): ExamRecord {
  if (!isObj(v) || !Array.isArray(v.attempts)) return { attempts: [] }
  return { attempts: upsertAttempts([], v.attempts.filter(validAttempt)) }
}

/** Validates a parsed value as a version-1 save, filling missing fields with empty defaults. */
export function parseSave(v: unknown): SaveData | null { return normalize(v) }

function normalize(v: unknown): SaveData | null {
  if (!isObj(v) || v.version !== 1) return null
  const e = emptySave()
  const rooms = v.rooms ?? e.rooms
  const chips = v.chips ?? e.chips
  const drafts = v.drafts ?? e.drafts
  const knowledge = v.knowledge ?? e.knowledge
  const bestRun = v.bestRun ?? e.bestRun
  const flagged = v.flagged ?? e.flagged
  if (!isObj(rooms) || !Object.values(rooms).every(r => isObj(r) && typeof r.solved === 'boolean' && typeof r.optimal === 'boolean' && typeof r.noHints === 'boolean')) return null
  if (!isObj(chips) || !isObj(drafts)) return null
  if (!isStrArr(knowledge) || !isStrArr(flagged)) return null
  const helped = isObj(v.helped) ? filterEntries(v.helped, (x): x is true => x === true) : {}
  const lessons = isObj(v.lessons) ? Object.fromEntries(Object.entries(filterEntries(v.lessons, validLesson)).map(([k, l]) => [k, canonLesson(l)])) : {}
  const openStages = Array.isArray(v.openStages) ? [...new Set(v.openStages.filter((x): x is string => typeof x === 'string'))] : []
  if (!isObj(bestRun) || !Object.values(bestRun).every(n => typeof n === 'number' && Number.isFinite(n))) return null
  const savedAt = typeof v.savedAt === 'number' && Number.isFinite(v.savedAt) ? v.savedAt : 0
  const resetGen = typeof v.resetGen === 'number' && Number.isInteger(v.resetGen) && v.resetGen >= 0 ? v.resetGen : 0
  return raiseFloors({ ...v, version: 1, savedAt, resetGen, rooms: rooms as SaveData['rooms'], chips: filterEntries(chips, validChipEntry), drafts: filterEntries(drafts, validCircuit), knowledge: uniq(knowledge), bestRun: bestRun as SaveData['bestRun'], flagged: uniq(flagged), helped, lessons, openStages, exams: normalizeExams(v.exams), rpg: normalizeRpg(v.rpg) })
}

export interface LocalStoreOptions { key?: string; storage?: Storage }

export class LocalProgressStore implements ProgressStore {
  /** The raw value this store last read or successfully wrote; a different stored value came from elsewhere. */
  private lastRaw: string | null | undefined
  private storage?: Storage
  private key: string
  get storageKey(): string { return this.key }
  /** `new LocalProgressStore()` is today's guest store. A per-owner store passes its own `key`; its backup lives under `<key>-backup`. */
  constructor(opts: LocalStoreOptions | Storage = {}) {
    const o: LocalStoreOptions = typeof (opts as Storage).getItem === 'function' ? { storage: opts as Storage } : opts as LocalStoreOptions
    this.storage = o.storage
    this.key = o.key ?? SAVE_KEY
  }

  private store(): Storage | undefined {
    if (this.storage) return this.storage
    try { return globalThis.localStorage } catch { return undefined }
  }

  load(): SaveData {
    let raw: string | null | undefined
    try {
      raw = this.store()?.getItem(this.key)
      this.lastRaw = raw
      if (!raw) return emptySave()
      const d = normalize(JSON.parse(raw))
      if (d) return d
    } catch { /* fall through to backup */ }
    if (raw) this.backup(raw)
    return emptySave()
  }

  private get backupKey(): string { return this.key === SAVE_KEY ? BACKUP_KEY : `${this.key}-backup` }

  /** Keeps the unreadable raw save once, so a later save() can't destroy the user's data. */
  private backup(raw: string): void {
    try {
      const st = this.store()
      if (st && !st.getItem(this.backupKey)) st.setItem(this.backupKey, raw)
    } catch { /* ignore */ }
  }

  latest(fallback: SaveData): SaveData {
    let raw: string | null | undefined
    try { raw = this.store()?.getItem(this.key) } catch { return fallback }
    if (!raw || raw === this.lastRaw) return fallback
    let d: SaveData | null = null
    try { d = normalize(JSON.parse(raw)) } catch { /* unreadable */ }
    if (!d) { this.backup(raw); return fallback }
    this.lastRaw = raw
    return d
  }

  save(d: SaveData): void {
    const raw = JSON.stringify(d)
    try {
      const st = this.store()
      if (!st) return
      st.setItem(this.key, raw)
      this.lastRaw = raw
    } catch { /* quota or blocked storage: ignore */ }
  }

  exportJSON(d: SaveData): string {
    return JSON.stringify(d, null, 2)
  }

  importJSON(s: string): { ok: true; data: SaveData } | { ok: false; error: string } {
    let parsed: unknown
    try { parsed = JSON.parse(s) } catch { return { ok: false, error: 'invalid JSON' } }
    const d = normalize(parsed)
    if (!d) return { ok: false, error: 'invalid save data' }
    return { ok: true, data: d }
  }
}

/**
 * One update of the save: read the latest stored save (another tab may have written it), apply fn, persist.
 * `current` is this tab's in-memory save, used when storage has nothing newer (or can't be read).
 */
export function applyUpdate(store: ProgressStore, current: SaveData, fn: (d: SaveData) => SaveData): SaveData {
  // the RPG high-water marks follow every write (spec 5.9.3), so the XP shown never goes down mid-session
  const next = raiseFloors({ ...fn(store.latest(current)), savedAt: Date.now() })
  store.save(next)
  return next
}
