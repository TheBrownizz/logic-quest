import { test, expect, type Page } from '@playwright/test'
import { emptySave, type SaveData } from '../../src/game/progress'
import { itemsForClass } from '../../src/rpg/catalog'
import { emptyRpg } from '../../src/rpg/data'
import { CLASS_LIST } from '../../src/rpg/catalog'
import { SLOT_IDS, type ClassId } from '../../src/rpg/types'
import { switchingWorld } from '../../src/content/switching/world'
import { seed, withLessonsDone } from './helpers'

// The RPG dialogs are on here (the config turns them off for every other suite).
test.use({ storageState: { cookies: [], origins: [] } })

const IDS: ClassId[] = ['vlsi', 'device', 'power']
const SHOTS = process.env.SHOTS_DIR
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

function fullTower(classId: ClassId): SaveData {
  // every room solved with stars and every run best set, so the player has earned enough coins to own the whole tower
  const rooms = Object.fromEntries(switchingWorld.stages.flatMap(st => st.rooms).map(r => [r.id, { solved: true, optimal: true, noHints: true }]))
  const s = { ...withLessonsDone(emptySave()), rooms, bestRun: { 'sw-1-numbers': 4000, 'sw-2-arith': 4000, 'sw-3-boolean': 4000, 'sw-4-minimize': 4000, 'sw-5-blocks': 3000, 'sw-6-latches': 2400 } }
  const items = itemsForClass(classId)
  const equipped = Object.fromEntries(SLOT_IDS.map(sl => [sl, items.find(i => i.slot === sl)!.id])) as SaveData['rpg']['equipped']
  return { ...s, rpg: { ...emptyRpg(), seenLevel: 99, classId, classAt: 1, purchases: items.map((i, k) => ({ itemId: i.id, at: 10 + k })), equipped, equippedAt: 50 } }
}

for (const classId of IDS) {
  for (const [width, scheme] of [[1280, 'light'], [400, 'dark']] as const) {
    test(`${classId} tower at ${width}px (${scheme}): every item drawn, no overflow`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.emulateMedia({ colorScheme: scheme })
      await seed(page, fullTower(classId))
      await page.goto('/#/tower')
      for (const i of itemsForClass(classId)) await expect(page.locator(`[data-item="${i.id}"]`)).toHaveCount(1)
      expect(await noOverflow(page)).toBe(true)
      await page.waitForTimeout(500)
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/task-2-${classId}-tower-${width}-${scheme}.png` })
    })
  }

  test(`${classId} with reduced motion: the tower is still`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await seed(page, fullTower(classId))
    await page.goto('/#/tower')
    await expect(page.locator('svg.rpg-tower')).toBeVisible()
    await expect(page.locator('svg.rpg-tower.rpg-animate')).toHaveCount(0)
    expect(await page.evaluate(() => document.querySelector('svg.rpg-tower')!.getAnimations({ subtree: true }).length)).toBe(0)
  })

  test(`${classId} with motion: the six items, the background and the companion animate`, async ({ page }) => {
    await seed(page, fullTower(classId))
    await page.goto('/#/tower')
    await expect(page.locator('svg.rpg-tower.rpg-animate')).toHaveCount(1)
    await page.waitForTimeout(400)
    // every signature slot, and the companion, must animate on its own (not just the total)
    const counts = await page.evaluate(() => {
      const count = (el: Element | null) => (el ? el.getAnimations({ subtree: true }).length : -1)
      const out: Record<string, number> = {}
      for (const el of document.querySelectorAll('svg.rpg-tower [data-slot^="sig"]')) out[el.getAttribute('data-slot')!] = count(el)
      out.companion = count(document.querySelector('svg.rpg-tower [data-testid="companion"]'))
      out.background = count(document.querySelector('svg.rpg-tower .rpg-' + document.querySelector('svg.rpg-tower')!.getAttribute('data-class') + '-bg'))
      return out
    })
    for (const k of ['sig1', 'sig2', 'sig3', 'sig4', 'sig5', 'sig6', 'companion', 'background']) expect(counts[k], k).toBeGreaterThan(0)
  })
}

test.describe('companions at 3x', () => {
  test.use({ deviceScaleFactor: 3 })
  test('the class picker shows each companion', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await seed(page, { ...withLessonsDone(emptySave()), bestRun: { 'sw-1-numbers': 4000, 'sw-2-arith': 30 }, rpg: { ...emptyRpg(), seenLevel: 7 } })
    await page.goto('/#/')
    const picker = page.getByTestId('class-picker')
    await expect(picker).toBeVisible()
    expect(CLASS_LIST.length).toBe(10)
    for (const id of IDS) {
      const art = picker.locator(`.rpg-class-card[data-class="${id}"] svg.rpg-companion-art`)
      await expect(art).toBeVisible()
      if (SHOTS) await art.screenshot({ path: `${SHOTS}/task-2-${id}-companion-3x.png` })
    }
  })
})
