import { test, expect, type Page } from '@playwright/test'
import { emptySave, type SaveData } from '../../src/game/progress'
import { itemsForClass } from '../../src/rpg/catalog'
import { emptyRpg } from '../../src/rpg/data'
import { SLOT_IDS, type ClassId } from '../../src/rpg/types'
import { switchingWorld } from '../../src/content/switching/world'
import { seed, withLessonsDone } from './helpers'

test.use({ storageState: { cookies: [], origins: [] } })

const SHOTS = process.env.SHOTS_DIR
const CLASSES: ClassId[] = ['rf', 'dsp', 'control']

function fullTower(classId: ClassId): SaveData {
  const s = withLessonsDone(emptySave())
  const rooms = Object.fromEntries(switchingWorld.stages.flatMap(st => st.rooms).map(r => [r.id, { solved: true, optimal: true, noHints: true }]))
  const base = { ...s, rooms, bestRun: { 'sw-1-numbers': 4000, 'sw-2-arith': 4000, 'sw-3-boolean': 4000, 'sw-4-minimize': 4000, 'sw-5-blocks': 3000, 'sw-6-latches': 2400 }, rpg: { ...emptyRpg(), seenLevel: 7 } }
  const items = itemsForClass(classId)
  const equipped = Object.fromEntries(SLOT_IDS.map(sl => [sl, items.find(i => i.slot === sl)!.id])) as SaveData['rpg']['equipped']
  return { ...base, rpg: { ...base.rpg, classId, classAt: 1, purchases: items.map((i, k) => ({ itemId: i.id, at: 10 + k })), equipped, equippedAt: 50 } }
}
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

for (const id of CLASSES) {
  for (const width of [1280, 400]) {
    test(`${id} tower at ${width}px: every item drawn, no overflow`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await seed(page, fullTower(id))
      await page.goto('/#/tower')
      for (const i of itemsForClass(id)) await expect(page.locator(`[data-item="${i.id}"]`)).toHaveCount(1)
      expect(await noOverflow(page)).toBe(true)
      await page.waitForTimeout(500)
      if (SHOTS) {
        const tower = page.locator('svg.rpg-tower')
        if (width === 1280) { await page.emulateMedia({ colorScheme: 'light' }); await page.screenshot({ path: `${SHOTS}/task-3-${id}-tower-1280-light.png` }) }
        else { await page.emulateMedia({ colorScheme: 'dark' }); await page.screenshot({ path: `${SHOTS}/task-3-${id}-tower-400-dark.png` }) }
        await expect(tower).toBeVisible()
      }
    })
  }

  test(`${id}: reduced motion leaves the tower still`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await seed(page, fullTower(id))
    await page.goto('/#/tower')
    await expect(page.locator('svg.rpg-tower')).toBeVisible()
    await expect(page.locator('svg.rpg-tower.rpg-animate')).toHaveCount(0)
    expect(await page.evaluate(() => document.querySelector('svg.rpg-tower')!.getAnimations({ subtree: true }).length)).toBe(0)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect(page.locator('svg.rpg-tower.rpg-animate')).toHaveCount(1)
    expect(await page.evaluate(() => document.querySelector('svg.rpg-tower')!.getAnimations({ subtree: true }).length)).toBeGreaterThanOrEqual(8)
  })
}

test('companions at 3x in the class picker', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.emulateMedia({ colorScheme: 'dark' })
  await seed(page, { ...withLessonsDone(emptySave()), rpg: { ...emptyRpg(), seenLevel: 7 } })
  await page.goto('/#/')
  const picker = page.getByTestId('class-picker')
  await expect(picker).toBeVisible()
  for (const id of CLASSES) {
    const card = picker.locator(`.rpg-class-card[data-class="${id}"]`)
    await card.scrollIntoViewIfNeeded()
    await expect(card.locator('svg')).toBeVisible()
    if (SHOTS) {
      // a standalone copy at 3x (the card clips and shows its neighbours), on its own backdrop
      const html = await card.locator('svg').first().evaluate(el => el.outerHTML)
      await page.evaluate(h => {
        const d = document.createElement('div')
        d.id = 'shot3x'
        d.style.cssText = 'position:fixed;left:0;top:0;width:324px;height:324px;z-index:99999;background:#2b3150'
        d.innerHTML = h
        const s = d.querySelector('svg')!
        s.setAttribute('width', '324'); s.setAttribute('height', '324'); s.style.width = '324px'; s.style.height = '324px'
        document.body.appendChild(d)
      }, html)
      await page.locator('#shot3x').screenshot({ path: `${SHOTS}/task-3-${id}-companion-3x.png` })
      await page.evaluate(() => document.getElementById('shot3x')!.remove())
    }
  }
})
