import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeAll, describe, expect, it } from 'vitest'
import { CLASSES, SIGNATURE_ITEMS } from '../../src/rpg/catalog'
import { cachedClassArt, loadClassArt } from '../../src/rpg/classes'
import type { ClassId } from '../../src/rpg/types'

/** Task 4: embedded, photonics and biomed draw their six items, a background and three companion moods. */
const MINE: ClassId[] = ['embedded', 'photonics', 'biomed']
beforeAll(async () => { await Promise.all(MINE.map(loadClassArt)) })
const svg = (node: ReturnType<typeof createElement>) => renderToStaticMarkup(createElement('svg', null, node))

describe.each(MINE)('%s art', id => {
  const palette = CLASSES[id].palette
  it('renders every catalog item with real drawing (not the stub)', () => {
    const art = cachedClassArt(id)!
    for (const item of SIGNATURE_ITEMS.filter(i => i.classId === id)) {
      const Item = art.items[item.id]
      expect(Item, item.id).toBeTruthy()
      const html = svg(createElement(Item, { palette, animate: true }))
      expect(html, item.id).not.toContain('data-stub')
      expect((html.match(/<(path|polygon|rect|ellipse|circle|line)\b/g) ?? []).length, item.id).toBeGreaterThan(8)
      expect(html, item.id).not.toMatch(/NaN|undefined/)
    }
  })
  it('the background and the three companion moods render without NaN', () => {
    const art = cachedClassArt(id)!
    expect(svg(createElement(art.Background, { palette, animate: false }))).not.toMatch(/NaN|undefined|data-stub/)
    for (const mood of ['idle', 'react', 'celebrate'] as const) {
      const html = svg(createElement(art.Companion, { palette, animate: true, mood }))
      expect(html).toContain(`is-${mood}`)
      expect(html).not.toMatch(/NaN|undefined|data-stub/)
    }
  })
  it('ids for clip paths and gradients are unique per instance', () => {
    const art = cachedClassArt(id)!
    for (const Item of Object.values(art.items)) {
      const html = svg(createElement('g', null, createElement(Item, { palette, animate: false }), createElement(Item, { palette, animate: false })))
      const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1])
      expect(new Set(ids).size).toBe(ids.length)
    }
  })
})
