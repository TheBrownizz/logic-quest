import type { FC } from 'react'

/**
 * The RPG layer's pinned types (spec 5.4–5.9). `ClassArt` is the contract every class file in src/rpg/classes
 * implements; the art tasks change only their own files, never these types or the catalog.
 */

export const CLASS_IDS = ['vlsi', 'device', 'power', 'rf', 'dsp', 'control', 'embedded', 'photonics', 'biomed', 'theorist'] as const
export type ClassId = typeof CLASS_IDS[number]

export const SIG_SLOTS = ['sig1', 'sig2', 'sig3', 'sig4', 'sig5', 'sig6'] as const
export const SHARED_SLOTS = ['desk', 'shelf', 'light', 'rug'] as const
export type SigSlot = typeof SIG_SLOTS[number]
export type SharedSlot = typeof SHARED_SLOTS[number]
export type SlotId = SigSlot | SharedSlot
export const SLOT_IDS: readonly SlotId[] = [...SIG_SLOTS, ...SHARED_SLOTS]

/**
 * A catalog item. `id` is `<classId>.<slug>` or `shared.<slug>` and never changes once shipped (a snapshot test
 * enforces it). Signature items (classId = a class) go in sig1–sig6; shared furniture (classId 'shared') goes in
 * desk, shelf, light or rug and is tinted with the current class's palette.
 */
export interface ItemDef {
  id: string
  classId: ClassId | 'shared'
  slot: SlotId
  /** In coins. Selling refunds ⌊price / 2⌋. */
  price: number
  /** Hebrew, with an English technical name where natural (e.g. "אנטנת Yagi"). */
  name: string
  /** One short Hebrew line for the shop: what the object is. The art follows it. */
  desc: string
}

/**
 * A class's colours, as CSS custom properties (`var(--rpg-<id>-primary)` and so on), defined for dark and light
 * themes in src/rpg/classes/<id>.css. Art uses only these and the shared art tokens (src/rpg/art/STYLE.md).
 */
export interface ClassPalette {
  /** The main material of the room and the items (stone, metal, plastic...). */
  primary: string
  /** The second material (wood, trim, cloth). */
  secondary: string
  /** A bright detail colour (brass, a label, an LED). */
  accent: string
  /** Light that the class emits (a flame, a laser, a screen). */
  glow: string
}

export interface ClassDef {
  id: ClassId
  /** Hebrew class name, e.g. "חוקר תאורטי". */
  name: string
  /** English name, e.g. "Theorist". */
  nameEn: string
  /** The specialty, e.g. "יסודות ומתמטיקה". */
  specialty: string
  /** The tower, e.g. "ספרייה עתיקה ומגדל תצפית". */
  tower: string
  /** The companion, e.g. "ינשוף ספרן". */
  companion: string
  /** One short line for the class picker. */
  blurb: string
  /**
   * The noun of the rank titles when it is not "מהנדס" (the theorist's is "חוקר": "חוקר בכיר"). מתלמד and עמית
   * stay as they are.
   */
  rankTitle?: string
  palette: ClassPalette
  /** A glyph for compact places (the profile, the picker). */
  emblem: string
}

/** What every piece of class art receives. `animate` is false under reduced motion and in thumbnails: draw it still. */
export interface ArtProps { palette: ClassPalette; animate: boolean }

export type CompanionMood = 'idle' | 'react' | 'celebrate'
/** `idle` loops; `react` plays after a click (about 1.2 s); `celebrate` plays on a level-up. */
export interface CompanionProps extends ArtProps { mood: CompanionMood }

/**
 * A class's art, in src/rpg/classes/<id>.tsx. All three are SVG fragments (`<g>`), drawn in the coordinates that
 * src/rpg/art/iso.ts fixes:
 * - `Background`: room coordinates (ROOM_VIEWBOX), drawn over the shared room shell and under everything else.
 * - `Companion`: an ITEM_BOX × ITEM_BOX local box, standing on ITEM_ANCHOR.
 * - `items`: one component per signature item id of the class, in the same local box (wall slots draw a flat,
 *   frontal picture that the frame shears onto the wall; floor slots draw an isometric object on ITEM_ANCHOR).
 */
export interface ClassArt {
  Background: FC<ArtProps>
  Companion: FC<CompanionProps>
  items: Record<string, FC<ArtProps>>
}

/** A purchase or a sale (spec 5.3). `at` is ms since epoch; (itemId, at) identifies the event across devices. */
export interface RpgEvent { itemId: string; at: number }
/**
 * A purchase, with the price paid (ruling R2), so a later catalog price change does not rewrite what was spent
 * or what a sale refunds. Events saved before prices were stored have none: the catalog price applies.
 */
export interface PurchaseEvent extends RpgEvent { price?: number }

export type Equipped = Record<SlotId, string | null>

/** SaveData.rpg (spec 5.3, 5.9). XP and earned coins are derived, never stored; only these are. */
export interface RpgData {
  classId?: ClassId
  classAt?: number
  purchases: PurchaseEvent[]
  sales: RpgEvent[]
  equipped: Equipped
  equippedAt?: number
  /** High-water mark of the derived XP: the XP shown is max(derived, floor), so it never goes down. */
  xpFloor: number
  /** High-water mark of the derived coins earned. */
  earnedFloor: number
  /** The highest level the player has been shown. Absent until the one-time welcome. */
  seenLevel?: number
}
