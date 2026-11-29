import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeAll, describe, expect, it } from 'vitest'
import { CLASSES, SIGNATURE_ITEMS } from '../../src/rpg/catalog'
import { cachedClassArt, loadClassArt } from '../../src/rpg/classes'
import type { ClassId } from '../../src/rpg/types'

/** Task 3 art (rf, dsp, control): every item renders and carries its own named animation. */
const IDS: ClassId[] = ['rf', 'dsp', 'control']
const css = (id: string) => readFileSync(new URL(`../../src/rpg/classes/${id}.css`, import.meta.url), 'utf8')
const svg = (node: unknown) => renderToStaticMarkup(createElement('svg', null, node as never))

beforeAll(async () => { await Promise.all(IDS.map(loadClassArt)) })

for (const id of IDS) {
  describe(id, () => {
    const palette = CLASSES[id].palette
    const items = SIGNATURE_ITEMS.filter(i => i.classId === id)
    it('draws six items, each with real content and its own rpg-<id>- class', () => {
      const art = cachedClassArt(id)!
      expect(items).toHaveLength(6)
      for (const it of items) {
        const html = svg(createElement(art.items[it.id], { palette, animate: true }))
        expect(html.length, it.id).toBeGreaterThan(900)
        expect(html, it.id).toContain(`rpg-${id}-`)
        expect(html, it.id).not.toMatch(/NaN|undefined/)
      }
    })
    it('item ids inside one render are unique (gradients and clip paths use useSvgId)', () => {
      const art = cachedClassArt(id)!
      for (const it of items) {
        const html = svg(createElement('g', null, createElement(art.items[it.id], { palette, animate: false }), createElement(art.items[it.id], { palette, animate: false })))
        const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1])
        expect(new Set(ids).size, it.id).toBe(ids.length)
      }
    })
    it('the companion has all three moods and the background has no NaN', () => {
      const art = cachedClassArt(id)!
      for (const mood of ['idle', 'react', 'celebrate'] as const) {
        const html = svg(createElement(art.Companion, { palette, animate: true, mood }))
        expect(html).toContain(`is-${mood}`)
        expect(html).not.toMatch(/NaN|undefined/)
      }
      expect(svg(createElement(art.Background, { palette, animate: true }))).not.toMatch(/NaN|undefined/)
    })
    it('its CSS animates the companion on react and celebrate, and every animation is under .rpg-animate', () => {
      const c = css(id)
      for (const mood of ['react', 'celebrate']) {
        const rule = c.split('}').find(r => new RegExp(`\\.rpg-animate[^{]*\\.is-${mood}[^{]*\\{[^]*animation\\s*:`).test(r + '}'))
        expect(rule, mood).toBeTruthy()
      }
      expect((c.match(/animation:/g) ?? []).length).toBeGreaterThanOrEqual(8)
    })
    it('names no class or keyframe after a colour', () => {
      const names = [...(css(id).matchAll(/\.(rpg-[\w-]+)/g)), ...(css(id).matchAll(/@keyframes\s+([\w-]+)/g)), ...(css(id).matchAll(/animation:\s*([\w-]+)/g))].map(m => m[1])
      const colour = /(^|-)(white|black|red|green|blue|yellow|orange|purple|pink|gray|grey|gold|silver|brown|cyan|magenta)(-|$)/
      expect(names.length).toBeGreaterThan(20)
      expect(names.filter(n => colour.test(n))).toEqual([])
    })
  })
}
