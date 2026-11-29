import { test, expect, type Page } from '@playwright/test'
import { emptySave, type SaveData } from '../../src/game/progress'
import { itemsForClass } from '../../src/rpg/catalog'
import { emptyRpg } from '../../src/rpg/data'
import { SLOT_IDS, type ClassId } from '../../src/rpg/types'
import { seed } from './helpers'

// Task 4: the embedded, photonics and biomed towers (the RPG dialogs are on here, as in rpg.spec.ts).
test.use({ storageState: { cookies: [], origins: [] } })

const SHOTS = process.env.SHOTS_DIR
const CLASSES: ClassId[] = ['embedded', 'photonics', 'biomed']

function fullTower(classId: ClassId): SaveData {
  const items = itemsForClass(classId)
  const equipped = Object.fromEntries(SLOT_IDS.map(sl => [sl, items.find(i => i.slot === sl)!.id])) as SaveData['rpg']['equipped']
  return { ...emptySave(), rpg: { ...emptyRpg(), seenLevel: 30, classId, classAt: 1, purchases: items.map((i, k) => ({ itemId: i.id, at: 10 + k })), equipped, equippedAt: 50 } }
}
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

for (const cls of CLASSES) {
  for (const [width, scheme] of [[1280, 'light'], [400, 'dark']] as const) {
    test(`${cls}: the full tower at ${width}px (${scheme}) draws every item, no overflow`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme })
      await page.setViewportSize({ width, height: 900 })
      await seed(page, fullTower(cls))
      await page.goto('/#/tower')
      for (const i of itemsForClass(cls)) await expect(page.locator(`[data-item="${i.id}"]`)).toHaveCount(1)
      expect(await noOverflow(page)).toBe(true)
      expect(await page.locator('[data-stub-background], [data-stub]').count()).toBe(0)
      await page.waitForTimeout(600)
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/rpg4-${cls}-tower-${width}-${scheme}.png`, fullPage: false })
    })
  }

  test(`${cls}: reduced motion leaves no running animation, and motion animates`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await seed(page, fullTower(cls))
    await page.goto('/#/tower')
    await expect(page.locator('svg.rpg-tower')).toBeVisible()
    await expect(page.locator('svg.rpg-tower.rpg-animate')).toHaveCount(0)
    expect(await page.evaluate(() => document.querySelector('svg.rpg-tower')!.getAnimations({ subtree: true }).length)).toBe(0)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect(page.locator('svg.rpg-tower.rpg-animate')).toHaveCount(1)
    expect(await page.evaluate(() => document.querySelector('svg.rpg-tower')!.getAnimations({ subtree: true }).length)).toBeGreaterThanOrEqual(7)
    // every signature item animates on its own
    for (const i of itemsForClass(cls).filter(i => i.classId !== 'shared')) {
      const n = await page.locator(`[data-item="${i.id}"]`).evaluate(el => el.getAnimations({ subtree: true }).length)
      expect(n, i.id).toBeGreaterThan(0)
    }
  })
}

test('the static wavefronts and tubes (reduced motion, thumbnails) sit inside their item', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const cls of ['photonics', 'biomed'] as const) {
    await seed(page, fullTower(cls))
    await page.goto('/#/tower')
    await page.reload()
    await expect(page.locator('svg.rpg-tower')).toBeVisible()
    const bad = await page.evaluate(() => {
      const out: string[] = []
      for (const el of document.querySelectorAll('.rpg-photonics-wave, .rpg-biomed-tube')) {
        const host = el.closest('[data-item]')!.getBoundingClientRect(), r = el.getBoundingClientRect()
        const cx = r.x + r.width / 2, cy = r.y + r.height / 2
        if (cx < host.x || cx > host.right || cy < host.y || cy > host.bottom) out.push(el.getAttribute('class')!)
      }
      return out
    })
    expect(bad).toEqual([])
  }
})

test('the three companions in the class picker, at 3x', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await seed(page, { ...emptySave(), rpg: { ...emptyRpg(), seenLevel: 30 } })
  await page.goto('/#/')
  const picker = page.getByTestId('class-picker')
  await expect(picker).toBeVisible()
  for (const [cls, name] of [['embedded', 'מהנדס מערכות משובצות'], ['photonics', 'מהנדס אלקטרו־אופטיקה'], ['biomed', 'מהנדס ביו־רפואי']] as const) {
    const card = picker.locator('.rpg-class-card').filter({ hasText: name }).first()
    await expect(card.locator('svg.rpg-companion-art')).toBeVisible()
    if (SHOTS) {
      // the card's companion, cloned at 3x (108 -> 324 px) onto a plain overlay and photographed there
      await card.locator('svg.rpg-companion-art').evaluate((el, key) => {
        const box = document.createElement('div')
        box.id = `shot-${key}`
        box.style.cssText = 'position:fixed;left:8px;top:8px;width:324px;height:324px;z-index:99999;background:var(--bg, #fff)'
        const c = el.cloneNode(true) as SVGElement
        c.style.cssText = 'width:324px;height:324px;display:block'
        box.appendChild(c)
        document.body.appendChild(box)
      }, cls)
      await page.locator(`#shot-${cls}`).screenshot({ path: `${SHOTS}/rpg4-${cls}-companion-3x.png` })
      await page.locator(`#shot-${cls}`).evaluate(el => el.remove())
    }
  }
})
