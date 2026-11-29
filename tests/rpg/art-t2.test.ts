import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeAll, describe, expect, it } from 'vitest'
import { CLASSES, SIGNATURE_ITEMS } from '../../src/rpg/catalog'
import { cachedClassArt, loadClassArt } from '../../src/rpg/classes'
import type { ClassId } from '../../src/rpg/types'

/** Task 2: the vlsi, device and power art. Every item, the background and the companion draw; ids are unique per instance. */
const IDS: ClassId[] = ['vlsi', 'device', 'power']
beforeAll(async () => { await Promise.all(IDS.map(loadClassArt)) })
const svg = (el: ReturnType<typeof createElement>) => renderToStaticMarkup(createElement('svg', null, el))

for (const id of IDS) {
  describe(`${id} art`, () => {
    const palette = CLASSES[id].palette
    it('draws every catalog item with real artwork (no stub)', () => {
      for (const item of SIGNATURE_ITEMS.filter(i => i.classId === id)) {
        const Item = cachedClassArt(id)!.items[item.id]
        const html = svg(createElement(Item, { palette, animate: true }))
        expect(html.length, item.id).toBeGreaterThan(800)
        expect(html, item.id).not.toContain('data-stub')
      }
    })
    it('the background and the three companion moods draw', () => {
      const art = cachedClassArt(id)!
      expect(svg(createElement(art.Background, { palette, animate: true }))).not.toContain('data-stub')
      for (const mood of ['idle', 'react', 'celebrate'] as const) {
        const html = svg(createElement(art.Companion, { palette, animate: true, mood }))
        expect(html).toContain(`is-${mood}`)
        expect(html).not.toContain('data-stub')
      }
    })
    it('two instances of an item never share an svg id', () => {
      for (const Item of Object.values(cachedClassArt(id)!.items)) {
        const ids = (h: string) => [...h.matchAll(/ id="([^"]+)"/g)].map(m => m[1])
        const a = ids(svg(createElement('g', null, createElement(Item, { palette, animate: false }), createElement(Item, { palette, animate: false }))))
        expect(new Set(a).size).toBe(a.length)
      }
    })
  })
}
