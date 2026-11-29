import { describe, expect, it } from 'vitest'
import { CLASSES, CLASS_LIST, ITEMS, SHARED_ITEMS, SIGNATURE_ITEMS, findItem, itemsForClass } from '../../src/rpg/catalog'
import { CLASS_IDS, SIG_SLOTS } from '../../src/rpg/types'

/**
 * Shipped item ids (spec 5.9.6). An id may be ADDED here; removing or renaming one breaks saved purchases, so this
 * list only grows. Each id is `<classId>.<slug>` or `shared.<slug>`.
 */
const SHIPPED_IDS = [
  'vlsi.layout-screen', 'vlsi.die-shot', 'vlsi.wafer-rack', 'vlsi.stepper', 'vlsi.probe-station', 'vlsi.eda-server',
  'device.band-diagram', 'device.iv-curve', 'device.furnace', 'device.sem', 'device.ingot', 'device.cryostat',
  'power.grid-panel', 'power.breaker-panel', 'power.transformer', 'power.tesla-coil', 'power.generator', 'power.wind-turbine',
  'rf.smith-chart', 'rf.spectrum-analyzer', 'rf.dish', 'rf.yagi', 'rf.radio', 'rf.horn',
  'dsp.spectrogram', 'dsp.acoustic-panel', 'dsp.mixer', 'dsp.monitor-speaker', 'dsp.microphone', 'dsp.synth',
  'control.bode-plot', 'control.block-diagram', 'control.robot-arm', 'control.pendulum', 'control.drone', 'control.conveyor',
  'embedded.pinout-poster', 'embedded.logic-analyzer', 'embedded.oscilloscope', 'embedded.solder-station', 'embedded.dev-board', 'embedded.3d-printer',
  'photonics.spectrum-poster', 'photonics.interference', 'photonics.laser', 'photonics.prism', 'photonics.fiber-spool', 'photonics.optical-table',
  'biomed.ecg-monitor', 'biomed.mri-scan', 'biomed.microscope', 'biomed.dna-model', 'biomed.prosthetic', 'biomed.centrifuge',
  'theorist.chalkboard', 'theorist.astrolabe', 'theorist.books', 'theorist.globe', 'theorist.candle', 'theorist.telescope',
  'shared.desk', 'shared.shelf', 'shared.light', 'shared.rug',
]

describe('catalog (spec 5.4, 5.9.6)', () => {
  it('every shipped id is still in the catalog (ids never change)', () => {
    for (const id of SHIPPED_IDS) expect(findItem(id), id).toBeDefined()
  })
  it('the catalog holds exactly the shipped ids (a new item is added to SHIPPED_IDS too)', () => {
    expect(ITEMS.map(i => i.id).sort()).toEqual([...SHIPPED_IDS].sort())
  })
  it('ids are unique and follow <classId>.<slug> / shared.<slug>', () => {
    expect(new Set(ITEMS.map(i => i.id)).size).toBe(ITEMS.length)
    for (const i of ITEMS) expect(i.id).toMatch(new RegExp(`^${i.classId}\\.[a-z0-9-]+$`))
  })
  it('10 classes, each with 6 signature items, one per slot sig1–sig6', () => {
    expect(CLASS_LIST.map(c => c.id)).toEqual([...CLASS_IDS])
    for (const c of CLASS_IDS) {
      const sig = SIGNATURE_ITEMS.filter(i => i.classId === c)
      expect(sig.map(i => i.slot)).toEqual([...SIG_SLOTS])
      expect(itemsForClass(c)).toHaveLength(10)
    }
    expect(SIGNATURE_ITEMS).toHaveLength(60)
  })
  it('the 4 shared items fill desk, shelf, light and rug', () => {
    expect(SHARED_ITEMS.map(i => i.slot)).toEqual(['desk', 'shelf', 'light', 'rug'])
  })
  it('prices: furniture 40–80, signature 100–400', () => {
    for (const i of SHARED_ITEMS) { expect(i.price).toBeGreaterThanOrEqual(40); expect(i.price).toBeLessThanOrEqual(80) }
    for (const i of SIGNATURE_ITEMS) { expect(i.price).toBeGreaterThanOrEqual(100); expect(i.price).toBeLessThanOrEqual(400) }
  })
  it('every class and item has Hebrew text and palette tokens', () => {
    const he = /[֐-׿]/
    for (const c of CLASS_LIST) {
      for (const t of [c.name, c.specialty, c.tower, c.companion, c.blurb]) expect(t).toMatch(he)
      for (const v of Object.values(c.palette)) expect(v).toMatch(new RegExp(`^var\\(--rpg-${c.id}-[a-z]+\\)$`))
    }
    for (const i of ITEMS) { expect(i.name).toMatch(he); expect(i.desc).toMatch(he) }
    expect(CLASSES.theorist.rankTitle).toBe('חוקר')
  })
})
