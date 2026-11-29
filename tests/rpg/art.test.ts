import { readFileSync, readdirSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeAll, describe, expect, it } from 'vitest'
import { isoLyingCylinder } from '../../src/rpg/art/iso'
import { SHARED_ART } from '../../src/rpg/art/shared'
import { CLASSES, SHARED_ITEMS, SIGNATURE_ITEMS } from '../../src/rpg/catalog'
import { cachedClassArt, loadClassArt } from '../../src/rpg/classes'
import { CLASS_IDS } from '../../src/rpg/types'

/** The ClassArt contract, checked for every class (the art tasks keep these green for their own files). */
const ROOT = new URL('../../src/rpg/', import.meta.url)
const read = (rel: string) => readFileSync(new URL(rel, ROOT), 'utf8')
const HARDCODED = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(|\b(?:oklch|oklab|lab|lch|hwb|color)\(/
/** A named colour as an attribute or style value (fill="white", stroke: 'black'); none, currentColor and transparent are fine. */
const NAMED = /\b(?:fill|stroke|stopColor|floodColor|lightingColor|color)\s*[=:]\s*\{?\s*["']([a-zA-Z]+)["']/g
const ALLOWED_NAMES = new Set(['none', 'currentColor', 'transparent', 'inherit'])
const namedColours = (src: string) => [...src.matchAll(NAMED)].map(m => m[1]).filter(n => !ALLOWED_NAMES.has(n))
/** The class CSS without its palette blocks (`:root { … }`): no colour value may appear outside them. */
const outsidePalette = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/:root\s*\{[^}]*\}/g, '')
// a colour name as a value: not part of a longer name (`--rpg-x-red`, `rpg-gold-shine`, `.gold-leaf`, `#blue`; review M-1)
const CSS_NAMED = new RegExp(`:[^;{}]*(?<![-\\w.#])(?:${'white|black|red|green|blue|yellow|orange|purple|pink|gray|grey|gold|silver|brown|cyan|magenta'})(?![-\\w])`, 'i')

beforeAll(async () => { await Promise.all(CLASS_IDS.map(loadClassArt)) })

describe('ClassArt contract', () => {
  for (const id of CLASS_IDS) {
    describe(id, () => {
      const art = new Proxy({} as ReturnType<typeof cachedClassArt> & object, { get: (_t, k) => (cachedClassArt(id) as unknown as Record<string | symbol, unknown>)[k] })
      const palette = CLASSES[id].palette
      it('draws exactly its six catalog items', () => {
        expect(Object.keys(art.items).sort()).toEqual(SIGNATURE_ITEMS.filter(i => i.classId === id).map(i => i.id).sort())
      })
      it('every item, the background and the companion render, still and animated', () => {
        for (const animate of [false, true]) {
          for (const Item of Object.values(art.items)) expect(renderToStaticMarkup(createElement('svg', null, createElement(Item, { palette, animate })))).toContain('<')
          expect(() => renderToStaticMarkup(createElement('svg', null, createElement(art.Background, { palette, animate })))).not.toThrow()
          for (const mood of ['idle', 'react', 'celebrate'] as const) {
            expect(renderToStaticMarkup(createElement('svg', null, createElement(art.Companion, { palette, animate, mood })))).toContain('<')
          }
        }
      })
      it('uses no hardcoded colour in its art file (hex, rgb, hsl, oklch, color(), or a named colour)', () => {
        const src = read(`classes/${id}.tsx`)
        expect(src).not.toMatch(HARDCODED)
        expect(namedColours(src)).toEqual([])
      })
      it('puts colour values in its CSS only inside the palette blocks', () => {
        const rest = outsidePalette(read(`classes/${id}.css`))
        expect(rest).not.toMatch(HARDCODED)
        expect(rest).not.toMatch(CSS_NAMED)
      })
      it('defines its four palette tokens for both themes, and animates only under .rpg-animate', () => {
        const css = read(`classes/${id}.css`)
        for (const k of ['primary', 'secondary', 'accent', 'glow']) expect(css.match(new RegExp(`--rpg-${id}-${k}:`, 'g'))).toHaveLength(2)
        for (const rule of css.split('}')) {
          if (/\banimation\s*:/.test(rule)) expect(rule.slice(0, rule.indexOf('{'))).toContain('.rpg-animate')
        }
        for (const [, name] of css.matchAll(/@keyframes\s+([\w-]+)/g)) expect(name.startsWith(`rpg-${id}-`)).toBe(true)
      })
    })
  }
  it('the shared furniture draws its four items with tokens only', () => {
    expect(Object.keys(SHARED_ART).sort()).toEqual(SHARED_ITEMS.map(i => i.id).sort())
    for (const f of readdirSync(new URL('art/', ROOT)).filter(f => f.endsWith('.tsx') || f.endsWith('.ts'))) {
      expect(read(`art/${f}`), f).not.toMatch(HARDCODED)
      expect(namedColours(read(`art/${f}`)), f).toEqual([])
    }
  })
  it('the checks catch what they should', () => {
    expect('<rect fill="white" />').not.toMatch(HARDCODED)
    expect(namedColours('<rect fill="white" stroke=\'black\' />')).toEqual(['white', 'black'])
    expect(namedColours('<rect fill="none" stroke="currentColor" />')).toEqual([])
    expect('fill: oklch(70% .1 200)').toMatch(HARDCODED)
    expect('color(display-p3 1 0 0)').toMatch(HARDCODED)
    expect('color-mix(in srgb, var(--a), var(--b) 20%)').not.toMatch(HARDCODED)
    expect(outsidePalette(':root { --x: #fff; }\n.a { fill: #000; }')).toMatch(HARDCODED)
    expect(outsidePalette('@media (x) { :root { --x: #fff; } }')).not.toMatch(HARDCODED)
    expect('.a { stroke: white; }').toMatch(CSS_NAMED)
    expect('fill:RED').toMatch(CSS_NAMED)
    expect('fill: red !important').toMatch(CSS_NAMED)
    expect('stroke: var(--x, black)').toMatch(CSS_NAMED)
    // the false positives of the old `\b` check (review M-1)
    expect('.a { fill: var(--rpg-photonics-s-red); }').not.toMatch(CSS_NAMED)
    expect('.a { animation: rpg-gold-shine 2s; }').not.toMatch(CSS_NAMED)
    expect('.a:hover .gold-leaf { opacity: 1; }').not.toMatch(CSS_NAMED)
    expect('.a { fill: url(#blue); }').not.toMatch(CSS_NAMED)
  })
  it('isoLyingCylinder: a closed body that contains its end cap', () => {
    const c = isoLyingCylinder('gx', 0, 0, 1, 0.4, 2)
    const xs = (p: string) => p.split(' ').map(q => Number(q.split(',')[0]))
    expect(xs(c.body).length).toBeGreaterThan(8)
    expect(Math.min(...xs(c.cap))).toBeGreaterThanOrEqual(Math.min(...xs(c.body)) - 0.01)
    expect(Math.max(...xs(c.cap))).toBeLessThanOrEqual(Math.max(...xs(c.body)) + 0.01)
  })
})
