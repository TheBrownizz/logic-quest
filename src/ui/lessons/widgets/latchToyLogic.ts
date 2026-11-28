import type { Bit } from '../../../logic/boolean'

/**
 * LatchToy (spec 6.4): a latch built from two cross-coupled gates (or a gated latch) with animated feedback.
 * The player flips the inputs and watches Q "catch" the value, hold it, and (SR) hit the forbidden input.
 * Pure: no DOM, so the lesson validator can run it in node. Task 3 may refine the logic but keeps these types.
 *
 * Inputs by kind (the state's `inputs` holds exactly these keys, plus E when `enable`):
 * - 'SR-NOR':  S, R active high. 10 set, 01 reset, 00 hold, 11 forbidden (Q = Q' = 0).
 * - 'SR-NAND': S, R active low (drawn S', R'). 01 set, 10 reset, 11 hold, 00 forbidden (Q = Q' = 1).
 *              With `enable` it is the gated latch (two extra NAND gates in front): S, R are then ACTIVE HIGH,
 *              gated by E (E = 1: 10 set, 01 reset, 00 hold, 11 forbidden; E = 0: hold).
 * Leaving the forbidden input (11 to 00 for NOR, 00 to 11 for NAND, or E falling) is indeterminate in reality:
 * the state gets `indeterminate: true` until the next set or reset.
 * - 'D':       D (and E): Q follows D while enabled. Always has an enable (E).
 * - 'JK':      J, K (and E): 10 set, 01 reset, 00 hold, 11 toggles once per change into 11 while enabled
 *              (the real level-sensitive JK latch races; the widget shows one toggle and says so).
 */
export type LatchKind = 'SR-NOR' | 'SR-NAND' | 'D' | 'JK'

export interface LatchToyConfig {
  kind: LatchKind
  /** Add an enable input E (gated latch). Implied for 'D' and 'JK'. */
  enable?: boolean
  /** Q before the first change (default 0). */
  q0?: Bit
  /** Show the inner gates and the feedback wires (default true). */
  showGates?: boolean
}
export interface LatchToyState {
  /** Input values by name (S, R, D, J, K, E). */
  inputs: Record<string, Bit>
  q: Bit
  /** Q' as the gates drive it: equal to Q only in the forbidden state. */
  qn: Bit
  /** Times Q changed since the start. */
  changes: number
  /** The forbidden input was applied at least once. */
  sawForbidden: boolean
  /** Times a JK latch toggled. */
  toggles: number
  /** Left the forbidden input: the real latch settles to 0 or 1 unpredictably. Cleared by a set or reset. */
  indeterminate?: boolean
}
export type LatchToyGoal =
  /** Reach Q = value. */
  | { kind: 'q'; value: Bit }
  /** Store `value` and then hold it: Q = value with the inputs at "hold" (and/or E = 0). */
  | { kind: 'hold'; value: Bit }
  /** Apply the forbidden SR input (Q = Q'). */
  | { kind: 'forbidden' }
  /** Make a JK latch toggle at least `count` times. */
  | { kind: 'toggle'; count: number }

/** NAND latch whose S, R are active high (the gated version). */
const activeHigh = (c: LatchToyConfig): boolean => c.kind === 'SR-NAND' && c.enable === true
/** The input value that means "inactive" for S and R. */
export const idleOf = (c: LatchToyConfig): Bit => (c.kind === 'SR-NAND' && !c.enable ? 1 : 0)

/** A level-sensitive JK latch with J = K = E = 1 does not settle: Q races (oscillates) while E stays 1. */
export const isRacing = (c: LatchToyConfig, inputs: Record<string, Bit>): boolean =>
  c.kind === 'JK' && inputs.J === 1 && inputs.K === 1 && inputs.E === 1

export const hasEnable = (c: LatchToyConfig): boolean => c.enable === true || c.kind === 'D' || c.kind === 'JK'

/** The input names of a configuration, in display order. */
export function inputNames(c: LatchToyConfig): string[] {
  const base = c.kind === 'D' ? ['D'] : c.kind === 'JK' ? ['J', 'K'] : ['S', 'R']
  return hasEnable(c) ? [...base, 'E'] : base
}

/** The inputs at rest: hold for SR (NAND inputs idle at 1), E = 0. */
export function initial(c: LatchToyConfig): LatchToyState {
  const idle = idleOf(c)
  const inputs = Object.fromEntries(inputNames(c).map(n => [n, n === 'E' ? 0 : idle])) as Record<string, Bit>
  const q = c.q0 ?? 0
  return { inputs, q, qn: (q ^ 1) as Bit, changes: 0, sawForbidden: false, toggles: 0 }
}

/** Whether the latch's inputs are the forbidden SR combination (only while enabled). */
export function isForbiddenInput(c: LatchToyConfig, inputs: Record<string, Bit>): boolean {
  if (hasEnable(c) && inputs.E === 0) return false
  if (c.kind === 'SR-NOR') return inputs.S === 1 && inputs.R === 1
  if (c.kind === 'SR-NAND') return activeHigh(c) ? inputs.S === 1 && inputs.R === 1 : inputs.S === 0 && inputs.R === 0
  return false
}

/** Whether the inputs hold the stored value (E = 0, or the SR/JK hold combination). */
export function isHolding(c: LatchToyConfig, inputs: Record<string, Bit>): boolean {
  if (hasEnable(c) && inputs.E === 0) return true
  if (c.kind === 'SR-NOR' || c.kind === 'JK') return (c.kind === 'JK' ? inputs.J === 0 && inputs.K === 0 : inputs.S === 0 && inputs.R === 0)
  if (c.kind === 'SR-NAND') return inputs.S === idleOf(c) && inputs.R === idleOf(c)
  return false
}

/** The state after setting input `name` to `v`. */
export const setInput = (s: LatchToyState, c: LatchToyConfig, name: string, v: Bit): LatchToyState => setInputs(s, c, { [name]: v })

/**
 * The state after changing several inputs at the very same moment. Releasing both S and R out of the forbidden
 * input together is the only way to leave it unpredictably; releasing one first leaves a defined set or reset.
 */
export function setInputs(s: LatchToyState, c: LatchToyConfig, changes: Record<string, Bit>): LatchToyState {
  const inputs = { ...s.inputs, ...changes }
  const enabled = !hasEnable(c) || inputs.E === 1
  let q = s.q, qn = s.qn, toggles = s.toggles, sawForbidden = s.sawForbidden
  let indeterminate = s.indeterminate === true
  const wasForbidden = s.q === s.qn
  if (isForbiddenInput(c, inputs)) {
    const both: Bit = c.kind === 'SR-NOR' ? 0 : 1
    q = both; qn = both; sawForbidden = true; indeterminate = false
  } else if (enabled) {
    const i = inputs
    let next: Bit | null = null
    if (c.kind === 'SR-NOR') next = i.S ? 1 : i.R ? 0 : null
    else if (c.kind === 'SR-NAND') next = activeHigh(c) ? (i.S ? 1 : i.R ? 0 : null) : (i.S === 0 ? 1 : i.R === 0 ? 0 : null)
    else if (c.kind === 'D') next = i.D
    else if (i.J && i.K) {
      const entered = !(s.inputs.J && s.inputs.K && (s.inputs.E ?? 1))
      if (entered) { next = (s.q ^ 1) as Bit; toggles++ }
    } else next = i.J ? 1 : i.K ? 0 : null
    if (next !== null) { q = next; qn = (next ^ 1) as Bit; indeterminate = false }
    else if (wasForbidden) { qn = (q ^ 1) as Bit; indeterminate = true }
  } else if (wasForbidden) { qn = (q ^ 1) as Bit; indeterminate = true } // E fell while both outputs were equal
  if (isRacing(c, inputs)) indeterminate = true // a level-sensitive JK latch with J = K = E = 1 oscillates: Q is not defined
  return { inputs, q, qn, toggles, sawForbidden, indeterminate, changes: s.changes + (q !== s.q ? 1 : 0) }
}

export function isGoalMet(s: LatchToyState, g: LatchToyGoal, c: LatchToyConfig): boolean {
  switch (g.kind) {
    case 'q': return s.q === g.value && s.qn !== s.q && !s.indeterminate
    case 'hold': return s.q === g.value && s.qn !== s.q && !s.indeterminate && isHolding(c, s.inputs) && s.changes > 0
    case 'forbidden': return s.sawForbidden && s.q === s.qn
    case 'toggle': return c.kind === 'JK' && s.toggles >= g.count
    default: return false
  }
}

/** One gate in front of the cross-coupled pair, with the value on each of its inputs. */
export interface DrawnGate { kind: 'AND' | 'NAND'; inputs: Array<{ src: string; v: Bit }>; out: Bit }
/**
 * What LatchToy draws, computed from the state (the component and its tests share it).
 * The core is a pair of cross-coupled gates: the TOP gate outputs Q and takes `a`, the BOTTOM gate outputs Q' and takes `b`.
 * - NOR core: a = the reset side (R, K, or D'·E), b = the set side (S, J, or D·E). Q = NOR(a, Q'), Q' = NOR(b, Q).
 * - NAND core: a = the S' side, b = the R' side. Q = NAND(a, Q'), Q' = NAND(b, Q).
 * `top` and `bottom` are the gates in front of a and b (absent for the plain SR latches, where a and b are the switches).
 * Sources: S, R, D, J, K, E, '~D' (D through an inverter), Q, Qn.
 */
export function drawn(c: LatchToyConfig, s: LatchToyState): { core: 'NOR' | 'NAND'; a: Bit; b: Bit; top?: DrawnGate; bottom?: DrawnGate } {
  const i = s.inputs
  const val = (src: string): Bit => (src === '~D' ? ((i.D ^ 1) as Bit) : src === 'Q' ? s.q : src === 'Qn' ? s.qn : i[src])
  const gate = (kind: 'AND' | 'NAND', srcs: string[]): DrawnGate => {
    const inputs = srcs.map(src => ({ src, v: val(src) }))
    const all = inputs.every(x => x.v === 1) ? 1 : 0
    return { kind, inputs, out: (kind === 'NAND' ? all ^ 1 : all) as Bit }
  }
  if (c.kind === 'SR-NAND') {
    if (!hasEnable(c)) return { core: 'NAND', a: i.S, b: i.R }
    const top = gate('NAND', ['S', 'E']), bottom = gate('NAND', ['R', 'E'])
    return { core: 'NAND', a: top.out, b: bottom.out, top, bottom }
  }
  if (c.kind === 'SR-NOR') {
    if (!hasEnable(c)) return { core: 'NOR', a: i.R, b: i.S }
    const top = gate('AND', ['R', 'E']), bottom = gate('AND', ['S', 'E'])
    return { core: 'NOR', a: top.out, b: bottom.out, top, bottom }
  }
  if (c.kind === 'D') {
    const top = gate('AND', ['~D', 'E']), bottom = gate('AND', ['D', 'E'])
    return { core: 'NOR', a: top.out, b: bottom.out, top, bottom }
  }
  const top = gate('AND', ['Q', 'K', 'E']), bottom = gate('AND', ['J', 'E', 'Qn'])
  return { core: 'NOR', a: top.out, b: bottom.out, top, bottom }
}
