import { describe, it, expect } from 'vitest'
import { switchingWorld } from '../../src/content/switching/world'
import type { Claim } from '../../src/content/types'

/** Review I1: "pick the longest reason" must not work. Length without bidi isolates and with plain spaces. */
const len = (s: string) => s.replace(/[⁦-⁩]/g, '').replace(/ /g, ' ').trim().length
const rightIsLongest = (c: Claim) => c.reasons.every((r, i) => i === c.correctReason || len(r) < len(c.reasons[c.correctReason]))
const share = (cs: Claim[]) => cs.filter(rightIsLongest).length / cs.length

describe('Review I1: the right reason is not usually the strictly longest', () => {
  for (const st of switchingWorld.stages) {
    it(`${st.id}: at most half of its claims`, () => {
      const claims = st.cards.filter((c): c is Claim => c.kind === 'claim')
      expect(claims.length).toBeGreaterThan(0)
      expect(share(claims), claims.filter(rightIsLongest).map(c => c.id).join(', ')).toBeLessThanOrEqual(0.5)
    })
  }
  it('nor is it never the longest (stages 6–8 and the boss together): "skip the longest" must not work either', () => {
    const claims = [...switchingWorld.stages.filter(s => s.order >= 6).flatMap(s => s.cards.filter((c): c is Claim => c.kind === 'claim')), ...switchingWorld.boss!.bank.map(q => q.b)]
    expect(share(claims)).toBeGreaterThanOrEqual(0.15)
  })
  it('boss part ב: at most half of the claims', () => {
    const claims = switchingWorld.boss!.bank.map(q => q.b)
    expect(share(claims), claims.filter(rightIsLongest).map(c => c.id).join(', ')).toBeLessThanOrEqual(0.5)
  })
})

describe('Review I2: boss part ב is not solved by elimination', () => {
  it('every boss claim has a wrong reason tagged agreesWithVerdict', () => {
    for (const q of switchingWorld.boss!.bank) {
      const tags = q.b.agreesWithVerdict ?? []
      expect(tags.length, q.id).toBeGreaterThan(0)
      for (const i of tags) {
        expect(i, q.id).not.toBe(q.b.correctReason)
        expect(q.b.reasons[i], q.id).toBeDefined()
      }
    }
  })
})
