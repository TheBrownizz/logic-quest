import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { celebrationTimeline, countUpDuration, countUpValue, easeOutCubic, polylineKeyframes, pulseSchedule } from '../../src/ui/motion/motionMath'
import { dur, ms } from '../../src/ui/motion/tokens'
import { holdFlyTarget, landOnFlyTarget, peekFlyTarget, resetFlyTargets } from '../../src/ui/motion/flyBus'
import { SignalPulse } from '../../src/ui/motion/SignalPulse'
import { navDirection, parseHash, routeDepth, routeKey } from '../../src/ui/router'

describe('count-up math', () => {
  it('starts and ends exactly, whole numbers in between', () => {
    expect(countUpValue(10, 40, 0)).toBe(10)
    expect(countUpValue(10, 40, -1)).toBe(10)
    expect(countUpValue(10, 40, 1)).toBe(40)
    expect(countUpValue(10, 40, 2)).toBe(40)
    for (let t = 0; t <= 1; t += 0.05) expect(Number.isInteger(countUpValue(10, 40, t))).toBe(true)
  })
  it('is monotonic and never shows the target before the end', () => {
    let prev = -Infinity
    for (let i = 0; i < 100; i++) {
      const v = countUpValue(0, 30, i / 100)
      expect(v).toBeGreaterThanOrEqual(prev)
      expect(v).toBeLessThan(30)
      prev = v
    }
  })
  it('counts down too', () => {
    expect(countUpValue(50, 20, 0.5)).toBeGreaterThan(20)
    expect(countUpValue(50, 20, 0.5)).toBeLessThan(50)
    expect(countUpValue(50, 20, 0.999)).toBeGreaterThan(20)
    expect(countUpValue(50, 20, 1)).toBe(20)
  })
  it('the ease is 0 at 0, 1 at 1 and front-loaded', () => {
    expect(easeOutCubic(0)).toBe(0)
    expect(easeOutCubic(1)).toBe(1)
    expect(easeOutCubic(0.5)).toBeGreaterThan(0.5)
  })
  it('the duration is 0 for no change and stays inside the band', () => {
    expect(countUpDuration(0)).toBe(0)
    for (const d of [1, 5, 30, 500, 100000, -40]) {
      expect(countUpDuration(d)).toBeGreaterThanOrEqual(0.3)
      expect(countUpDuration(d)).toBeLessThanOrEqual(0.6)
    }
    expect(countUpDuration(500)).toBeGreaterThan(countUpDuration(5))
  })
})

describe('pulseSchedule', () => {
  const gate2 = { nodes: ['A', 'B', 'gate', 'lamp'], wires: [{ id: 'in-A', from: 'A', to: 'gate' }, { id: 'in-B', from: 'B', to: 'gate' }, { id: 'out', from: 'gate', to: 'lamp' }] }
  it('inputs leave together at 0; the output leaves after the gate got every input', () => {
    const s = pulseSchedule(gate2, { wire: 0.3, gate: 0.05 })
    expect(s.wires['in-A']).toEqual({ start: 0, duration: 0.3 })
    expect(s.wires['in-B']).toEqual({ start: 0, duration: 0.3 })
    expect(s.arrival.gate).toBeCloseTo(0.3)
    expect(s.wires.out.start).toBeCloseTo(0.35)
    expect(s.arrival.lamp).toBeCloseTo(0.65)
    expect(s.total).toBeCloseTo(0.65)
    expect(s.order).toEqual(['in-A', 'in-B', 'out'])
  })
  it('follows the longest path (topological order), not the netlist order', () => {
    // A → g1 → g2 → out, and B straight into g2: g2 waits for g1
    const net = {
      nodes: ['out', 'g2', 'g1', 'B', 'A'],
      wires: [{ id: 'w3', from: 'g2', to: 'out' }, { id: 'w2', from: 'B', to: 'g2' }, { id: 'w1b', from: 'g1', to: 'g2' }, { id: 'w1', from: 'A', to: 'g1' }],
    }
    const s = pulseSchedule(net, { wire: 0.1, gate: 0, maxTotal: 10 })
    expect(s.arrival.A).toBe(0)
    expect(s.arrival.B).toBe(0)
    expect(s.arrival.g1).toBeCloseTo(0.1)
    expect(s.arrival.g2).toBeCloseTo(0.2)
    expect(s.arrival.out).toBeCloseTo(0.3)
    expect(s.wires.w2.start).toBe(0)
    expect(s.wires.w1b.start).toBeCloseTo(0.1)
    expect(s.wires.w3.start).toBeCloseTo(0.2)
    expect(s.order.indexOf('w1')).toBeLessThan(s.order.indexOf('w1b'))
    expect(s.order[s.order.length - 1]).toBe('w3')
    // every wire leaves no earlier than its driver's arrival
    for (const w of net.wires) expect(s.wires[w.id].start).toBeGreaterThanOrEqual(s.arrival[w.from])
  })
  it('scales down to fit the explanation budget', () => {
    const chain = { nodes: ['a', 'b', 'c', 'd', 'e'], wires: [['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'e']].map(([from, to], i) => ({ id: `w${i}`, from, to })) }
    const s = pulseSchedule(chain)
    expect(s.total).toBeLessThanOrEqual(dur.explainMax + 1e-9)
    expect(s.arrival.e).toBeCloseTo(s.total)
    expect(s.wires.w3.start + s.wires.w3.duration).toBeCloseTo(s.total)
  })
  it('the GateToy default fits the budget unscaled', () => {
    const s = pulseSchedule(gate2)
    expect(s.total).toBeCloseTo(dur.explain * 2 + 0.06)
    expect(s.total).toBeLessThanOrEqual(dur.explainMax)
  })
  it('throws on a cycle or an unknown node', () => {
    expect(() => pulseSchedule({ nodes: ['a', 'b'], wires: [{ id: 'x', from: 'a', to: 'b' }, { id: 'y', from: 'b', to: 'a' }] })).toThrow(/cycle/)
    expect(() => pulseSchedule({ nodes: ['a'], wires: [{ id: 'x', from: 'a', to: 'z' }] })).toThrow(/unknown/)
  })
})

describe('polylineKeyframes', () => {
  it('times follow distance, at constant speed', () => {
    const k = polylineKeyframes([[0, 0], [30, 0], [30, 10]])
    expect(k.x).toEqual([0, 30, 30])
    expect(k.y).toEqual([0, 0, 10])
    expect(k.times).toEqual([0, 0.75, 1])
    expect(k.length).toBe(40)
  })
  it('handles degenerate lines', () => {
    expect(polylineKeyframes([]).times).toEqual([0])
    expect(polylineKeyframes([[1, 1]]).times).toEqual([0])
    expect(polylineKeyframes([[1, 1], [1, 1]]).times).toEqual([0, 1])
  })
})

describe('celebrationTimeline', () => {
  it('stays inside 1.6s for every star count, with or without a gain', () => {
    for (let n = 0; n <= 3; n++) for (const g of [true, false]) {
      const t = celebrationTimeline(n, g, 0.25)
      expect(t.end).toBeLessThanOrEqual(dur.celebrate)
      expect(t.stars).toHaveLength(n)
    }
    expect(celebrationTimeline(12, true).end).toBeLessThanOrEqual(dur.celebrate + 1e-9)
  })
  it('stars pop in order, then the count, then the flight', () => {
    const t = celebrationTimeline(3, true, 0.25)
    expect(t.stars[0]).toBeLessThan(t.stars[1])
    expect(t.stars[1]).toBeLessThan(t.stars[2])
    expect(t.countAt).toBeGreaterThan(t.stars[2])
    expect(t.flyAt).toBeGreaterThanOrEqual(t.countAt + t.countFor)
    expect(t.end).toBeCloseTo(t.flyAt + t.flyFor + 0.25)
  })
  it('no gain: nothing counts or flies', () => {
    const t = celebrationTimeline(2, false)
    expect(t.countFor).toBe(0)
    expect(t.flyFor).toBe(0)
  })
  it('ms converts seconds', () => expect(ms(1.6)).toBe(1600))
})

describe('flyBus', () => {
  it('holds add up, a release drops its own hold once and counts a landing', () => {
    resetFlyTargets()
    const a = holdFlyTarget('xp', 30)
    const b = holdFlyTarget('xp', 5)
    expect(peekFlyTarget('xp')).toEqual({ held: 35, landings: 0 })
    a(); a()
    expect(peekFlyTarget('xp')).toEqual({ held: 5, landings: 1 })
    b({ land: false })
    expect(peekFlyTarget('xp')).toEqual({ held: 0, landings: 1 })
    landOnFlyTarget('xp')
    expect(peekFlyTarget('xp').landings).toBe(2)
    expect(peekFlyTarget('coins')).toEqual({ held: 0, landings: 0 })
  })
})

describe('SignalPulse (static render)', () => {
  const props = { points: [[0, 0], [10, 0]] as [number, number][], start: 0, duration: 0.3 }
  it('instant: only the final value, no head', () => {
    const on = renderToStaticMarkup(createElement(SignalPulse, { ...props, from: 0, to: 1, instant: true }))
    expect(on).toContain('sig-lit')
    expect(on).not.toContain('sig-head')
    const off = renderToStaticMarkup(createElement(SignalPulse, { ...props, from: 1, to: 0, instant: true }))
    expect(off).not.toContain('sig-lit')
  })
  it('running: a head coloured by the new value', () => {
    const html = renderToStaticMarkup(createElement(SignalPulse, { ...props, from: 0, to: 1 }))
    expect(html).toContain('sig-head v1')
    expect(html).toContain('data-pulse="run"')
  })
})

describe('page transition routing', () => {
  it('a lesson step is not a new screen', () => {
    expect(routeKey(parseHash('#/lesson/a/s1'))).toBe(routeKey(parseHash('#/lesson/a/s2')))
    expect(navDirection(parseHash('#/lesson/a/s1'), parseHash('#/lesson/a'))).toBe(0)
  })
  it('deeper is forward, shallower is back, siblings go forward', () => {
    expect(navDirection(parseHash('#/'), parseHash('#/world/w'))).toBe(1)
    expect(navDirection(parseHash('#/world/w/stage/s'), parseHash('#/room/r'))).toBe(1)
    expect(navDirection(parseHash('#/room/r'), parseHash('#/world/w/stage/s'))).toBe(-1)
    expect(navDirection(parseHash('#/room/r1'), parseHash('#/room/r2'))).toBe(1)
    expect(navDirection(parseHash('#/collection'), parseHash('#/'))).toBe(-1)
    expect(routeDepth(parseHash('#/exam/full'))).toBeGreaterThan(routeDepth(parseHash('#/boss')))
  })
})
