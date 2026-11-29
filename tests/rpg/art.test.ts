import { readFileSync, readdirSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SHARED_ART } from '../../src/rpg/art/shared'
import { CLASSES, SHARED_ITEMS, SIGNATURE_ITEMS } from '../../src/rpg/catalog'
import { CLASS_ART } from '../../src/rpg/classes'
import { CLASS_IDS } from '../../src/rpg/types'

/** The ClassArt contract, checked for every class (the art tasks keep these green for their own files). */
const ROOT = new URL('../../src/rpg/', import.meta.url)
const read = (rel: string) => readFileSync(new URL(rel, ROOT), 'utf8')
const HARDCODED = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/

describe('ClassArt contract', () => {
  for (const id of CLASS_IDS) {
    describe(id, () => {
      const art = CLASS_ART[id]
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
      it('uses no hardcoded colour in its art file', () => {
        expect(read(`classes/${id}.tsx`)).not.toMatch(HARDCODED)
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
    for (const f of readdirSync(new URL('art/', ROOT)).filter(f => f.endsWith('.tsx') || f.endsWith('.ts'))) expect(read(`art/${f}`), f).not.toMatch(HARDCODED)
  })
})
