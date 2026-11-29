/**
 * Pure helpers of the motion language (unit tested in tests/ui/motion.test.ts). No React, no DOM.
 * Count-up math lives in countUpMath.ts (main chunk); this module is for lazy chunks only, keep it out of
 * anything the main chunk imports.
 */
import { dur, gap } from './tokens'
export { countUpDuration, countUpValue, easeOutCubic } from './countUpMath'

// ---------------------------------------------------------------------------------------------------------------
// signal pulses

/** A netlist for pulse timing: node ids and directed wires between them (from a driver to a reader). */
export interface PulseNet {
  nodes: readonly string[]
  wires: readonly { id: string; from: string; to: string }[]
}
export interface PulseTimingOptions {
  /** Seconds a pulse takes to cross one wire. Default `dur.explain`. */
  wire?: number
  /** Seconds a gate "thinks" between its last input arriving and its output leaving. Default 0.06. */
  gate?: number
  /** Scale the whole schedule down so it ends by this time (seconds). Default `dur.explainMax`. */
  maxTotal?: number
}
export interface PulseSchedule {
  /** When each wire's pulse leaves its driver, and how long it travels (seconds). */
  wires: Record<string, { start: number; duration: number }>
  /** When the last pulse reaches each node (inputs: 0). This is when a node may show its new value. */
  arrival: Record<string, number>
  /** Wire ids in departure order (ties keep netlist order). */
  order: string[]
  /** When the last pulse arrives anywhere. */
  total: number
}

/**
 * Signal-pulse timing in topological order (plan: "Signal pulses travel inputs → output in topological order").
 * A node with no incoming wire is an input and fires at 0. A wire leaves its driver once every pulse into that
 * driver has arrived (plus the gate delay), so a gate's output never moves before all its inputs got there.
 * Combinational only: a cycle throws (a latch's feedback loop needs its own, repeating schedule).
 */
export function pulseSchedule(net: PulseNet, opts: PulseTimingOptions = {}): PulseSchedule {
  const wireDur = opts.wire ?? dur.explain
  const gateDur = opts.gate ?? 0.06
  const maxTotal = opts.maxTotal ?? dur.explainMax
  const incoming = new Map<string, { id: string; from: string }[]>()
  for (const n of net.nodes) incoming.set(n, [])
  for (const w of net.wires) {
    if (!incoming.has(w.from) || !incoming.has(w.to)) throw new Error(`pulseSchedule: wire ${w.id} names an unknown node`)
    incoming.get(w.to)!.push(w)
  }
  const arrival: Record<string, number> = {}
  const state = new Map<string, 'busy' | 'done'>()
  const visit = (n: string): number => {
    if (state.get(n) === 'done') return arrival[n]
    if (state.get(n) === 'busy') throw new Error(`pulseSchedule: cycle through ${n}`)
    state.set(n, 'busy')
    const ins = incoming.get(n)!
    arrival[n] = ins.length === 0 ? 0 : Math.max(...ins.map(w => departure(w.from) + wireDur))
    state.set(n, 'done')
    return arrival[n]
  }
  const departure = (n: string): number => visit(n) + (incoming.get(n)!.length === 0 ? 0 : gateDur)
  for (const n of net.nodes) visit(n)
  const total = Math.max(0, ...Object.values(arrival))
  const k = total > maxTotal && total > 0 ? maxTotal / total : 1
  const wires: PulseSchedule['wires'] = {}
  for (const w of net.wires) wires[w.id] = { start: departure(w.from) * k, duration: wireDur * k }
  for (const n of Object.keys(arrival)) arrival[n] *= k
  const order = net.wires.map(w => w.id).sort((a, b) => wires[a].start - wires[b].start)
  return { wires, arrival, order, total: total * k }
}

/**
 * Keyframes for a dot travelling a polyline at constant speed: x and y lists plus Motion's `times` (0..1, by
 * distance along the line). Feed them to `animate={{ x, y }}` with `transition={{ times }}`.
 */
export function polylineKeyframes(points: readonly (readonly [number, number])[]): { x: number[]; y: number[]; times: number[]; length: number } {
  if (points.length === 0) return { x: [0], y: [0], times: [0], length: 0 }
  const seg = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]))
  const length = seg.reduce((a, b) => a + b, 0)
  let acc = 0
  const times = [0, ...seg.map(s => { acc += s; return length === 0 ? 1 : acc / length })]
  if (points.length === 1) times[0] = 0
  return { x: points.map(p => p[0]), y: points.map(p => p[1]), times, length }
}

// ---------------------------------------------------------------------------------------------------------------
// celebrations

export interface CelebrationTimeline {
  /** When each earned star starts popping (seconds). */
  stars: number[]
  /** When the XP/coin deltas start counting, and for how long. */
  countAt: number
  countFor: number
  /** When the deltas fly to the header, and how long the flight takes. */
  flyAt: number
  flyFor: number
  /** When everything has settled (≤ dur.celebrate). */
  end: number
}

/**
 * The room-solved celebration's timeline: earned stars pop one by one, then (if anything was gained) the
 * deltas count up, then fly to the header. Always ends by `dur.celebrate` (1.6s), counting the header's
 * own count-up after the landing (`land` seconds).
 */
export function celebrationTimeline(earned: number, gained: boolean, land = 0.25): CelebrationTimeline {
  const stars = Array.from({ length: Math.max(0, earned) }, (_, i) => 0.1 + i * gap.reward)
  const starsDone = stars.length ? stars[stars.length - 1] + 0.3 : 0.1
  const countAt = Math.max(0.3, starsDone - 0.15)
  const countFor = gained ? 0.3 : 0
  const flyAt = countAt + countFor + 0.05
  const flyFor = gained ? 0.38 : 0
  const end = gained ? flyAt + flyFor + land : starsDone
  // more stars than the design's three: squeeze the whole timeline into the budget
  const k = end > dur.celebrate ? dur.celebrate / end : 1
  return { stars: stars.map(t => t * k), countAt: countAt * k, countFor: countFor * k, flyAt: flyAt * k, flyFor: flyFor * k, end: end * k }
}
