import { test, expect, type Page } from '@playwright/test'
import { emptySave, type SaveData } from '../../src/game/progress'
import { itemsForClass } from '../../src/rpg/catalog'
import { emptyRpg } from '../../src/rpg/data'
import { CLASS_IDS, SLOT_IDS, type ClassId } from '../../src/rpg/types'
import { switchingWorld } from '../../src/content/switching/world'
import { readSave, seed, withLessonsDone } from './helpers'

// The RPG dialogs are on here (the config turns them off for every other suite).
test.use({ storageState: { cookies: [], origins: [] } })

/** Review screenshots are written only when SHOTS_DIR is set. */
const SHOTS = process.env.SHOTS_DIR
const shot = async (page: Page, name: string, clip?: { x: number; y: number; width: number; height: number }) => {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/task-1-${name}.png`, clip, fullPage: !clip && name.startsWith('profile') })
}

/** Every lesson done (1840 XP) and run bests (403 XP) that leave the player at level 7, 20 XP short of level 8 (2263). */
function nearLevel8(): SaveData {
  const s = withLessonsDone(emptySave())
  return { ...s, bestRun: { 'sw-1-numbers': 4000, 'sw-2-arith': 30 }, rpg: { ...emptyRpg(), seenLevel: 7 } }
}

/** The whole theorist tower bought and equipped. */
function fullTower(): SaveData {
  const n = nearLevel8()
  const rooms = Object.fromEntries(switchingWorld.stages.flatMap(st => st.rooms).map(r => [r.id, { solved: true, optimal: true, noHints: true }]))
  const s = { ...n, rooms, bestRun: { 'sw-1-numbers': 4000, 'sw-2-arith': 4000, 'sw-3-boolean': 4000, 'sw-4-minimize': 4000, 'sw-5-blocks': 3000, 'sw-6-latches': 2400 } }
  const items = itemsForClass('theorist')
  const equipped = Object.fromEntries(SLOT_IDS.map(sl => [sl, items.find(i => i.slot === sl)!.id])) as SaveData['rpg']['equipped']
  return { ...s, rpg: { ...s.rpg, classId: 'theorist', classAt: 1, purchases: items.map((i, k) => ({ itemId: i.id, at: 10 + k })), equipped, equippedAt: 50 } }
}

async function solveFirstRoom(page: Page) {
  await page.goto('/#/room/sw-1-r1')
  await page.getByTestId('number-input').fill('10110101')
  await page.getByRole('button', { name: 'בדוק' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'נכון!' })).toBeVisible()
}

const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

test('pick a class → solve → level up → buy → equip → sell → switch class', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 })
  const asked: string[] = []
  page.on('dialog', d => { asked.push(d.message()); void d.accept() })
  await seed(page, nearLevel8())
  await page.goto('/#/')
  // the picker opens on the first visit to the map
  const picker = page.getByTestId('class-picker')
  await expect(picker).toBeVisible()
  await expect(picker.locator('.rpg-class-card')).toHaveCount(10)
  await shot(page, 'class-picker')
  await picker.getByRole('button', { name: /חוקר תאורטי/ }).click()
  await expect(picker).toHaveCount(0)
  expect((await readSave(page)).rpg.classId).toBe('theorist')
  await expect(page.getByTestId('rpg-level')).toHaveText('7')
  await shot(page, 'header', { x: 0, y: 0, width: 1280, height: 64 })

  // a solve: the celebration shows the XP and coins (no duplicate toast, motion Task 2), and the level-up dialog
  await solveFirstRoom(page)
  await expect(page.getByTestId('solve-celebration')).toHaveAttribute('data-gain-xp', '140') // 50 for the room, 2 × 45 for its stars
  await expect(page.getByTestId('rpg-toast')).toHaveCount(0)
  const lu = page.getByTestId('levelup')
  await expect(lu).toBeVisible()
  await expect(lu).toContainText('8')
  await expect(lu).toContainText('+40')
  await page.waitForTimeout(400)
  await shot(page, 'levelup')
  await page.keyboard.press('Escape')
  await expect(lu).toHaveCount(0)
  await expect(page.getByTestId('rpg-level')).toHaveText('8')

  // buy, equip, sell in the shop
  await page.goto('/#/tower')
  await expect(page.locator('svg.rpg-tower')).toBeVisible()
  const before = Number(await page.getByTestId('tower-balance').textContent())
  await page.locator('[data-slot="sig4"]').click()
  const shop = page.getByTestId('shop')
  await expect(shop).toBeVisible()
  await expect(shop.locator('.rpg-shop-item')).toHaveCount(1)
  await shop.getByRole('button', { name: /קנייה: גלובוס/ }).click()
  await expect(page.getByTestId('shop-balance')).toHaveText(String(before - 180))
  await expect(shop.getByRole('button', { name: /הורדה: גלובוס/ })).toBeVisible() // bought into its empty slot
  await shop.getByRole('button', { name: 'הכול' }).click()
  await expect(shop.locator('.rpg-shop-item')).toHaveCount(10)
  await shop.getByRole('button', { name: /קנייה: שטיח/ }).click()
  await page.keyboard.press('Escape')
  await expect(page.locator('[data-slot="sig4"][data-item="theorist.globe"]')).toHaveCount(1)
  await expect(page.locator('[data-slot="rug"][data-item="shared.rug"]')).toHaveCount(1)
  await page.getByTestId('open-shop').click()
  await shop.getByRole('button', { name: /הורדה: גלובוס/ }).click()
  await expect(page.locator('[data-slot="sig4"][data-item]')).toHaveCount(0)
  await shop.getByRole('button', { name: /הצבה: גלובוס/ }).click()
  await shop.getByRole('button', { name: /מכירה: גלובוס/ }).click()
  await expect(page.getByTestId('shop-balance')).toHaveText(String(before - 180 + 90 - 40))
  expect(asked).toEqual(['למכור את גלובוס ב-90 מטבעות?'])
  // focus stayed in the globe's row (now offering to buy it again)
  await expect(page.locator(':focus')).toHaveAccessibleName(/קנייה: גלובוס/)
  await page.keyboard.press('Escape')
  await expect(page.locator('[data-slot="sig4"][data-item]')).toHaveCount(0)
  // the companion reacts to a click
  await page.getByTestId('companion').click({ force: true }) // it bobs, so it is never "stable"
  await expect(page.locator('.is-react')).toHaveCount(1)

  // buy the globe again, then switch class from the profile
  await page.getByTestId('open-shop').click()
  await shop.getByRole('button', { name: /קנייה: גלובוס/ }).click()
  await page.keyboard.press('Escape')
  await page.getByTestId('rpg-bar').click()
  await expect(page.getByTestId('profile-title')).toContainText('חוקר תאורטי')
  await page.getByTestId('switch-class').click()
  await page.getByTestId('class-picker').getByRole('button', { name: /מהנדס תקשורת/ }).click()
  await expect(page.getByTestId('profile-title')).toContainText('מהנדס תקשורת ו-RF')
  // the globe left the tower but is still owned, under the previous class; the rug stayed
  const other = page.getByTestId('inventory-other')
  await expect(other).toContainText('גלובוס')
  await expect(page.getByTestId('inventory')).toContainText('שטיח')
  const s = await readSave(page)
  expect(s.rpg.equipped.sig4).toBeNull()
  expect(s.rpg.equipped.rug).toBe('shared.rug')
  const bal = Number(await page.getByTestId('profile-balance').textContent())
  await other.getByRole('button', { name: /מכירה: גלובוס/ }).click()
  await expect(page.getByTestId('profile-balance')).toHaveText(String(bal + 90))
  await expect(page.getByTestId('inventory-other')).toHaveCount(0)
  expect(asked).toHaveLength(2)
})

test('keyboard: the tower\'s slots are reached in logical order, then the companion', async ({ page }) => {
  await seed(page, { ...nearLevel8(), rpg: { ...nearLevel8().rpg, classId: 'theorist', classAt: 1 } })
  await page.goto('/#/tower')
  await expect(page.locator('svg.rpg-tower')).toBeVisible()
  await page.getByTestId('open-shop').focus()
  const order: string[] = []
  for (let k = 0; k < 11; k++) { await page.keyboard.press('Tab'); order.push(await page.evaluate(() => document.activeElement?.getAttribute('data-focus-slot') ?? '')) }
  expect(order).toEqual(['sig1', 'sig2', 'sig3', 'sig4', 'sig5', 'sig6', 'desk', 'shelf', 'light', 'rug', 'companion'])
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Enter') // the rug's slot opens the shop on it
  await expect(page.getByTestId('shop').locator('.rpg-shop-item')).toHaveCount(1)
  // a disabled buy button says why
  await page.keyboard.press('Escape')
  await page.locator('[data-slot="sig6"]').click()
  await expect(page.getByTestId('shop').getByRole('button', { name: /קנייה: טלסקופ.*חסרים מטבעות/ })).toBeDisabled()
})

test('no toast or dialog storm on first load, on reload, or on import (Review Focus 3)', async ({ page }) => {
  // an existing player (progress, no RPG data yet): one welcome, nothing else
  const old = { ...withLessonsDone(emptySave()), rooms: { 'sw-1-r1': { solved: true, optimal: true, noHints: true } }, bestRun: { 'sw-1-numbers': 2000 } } as Partial<SaveData>
  delete old.rpg
  await seed(page, old as SaveData)
  await page.goto('/#/collection')
  const welcome = page.getByTestId('welcome')
  await expect(welcome).toBeVisible()
  await expect(welcome).toContainText('ברוך הבא לשכבת המשחק')
  await expect(page.getByTestId('rpg-toast')).toHaveCount(0)
  await expect(page.getByTestId('levelup')).toHaveCount(0)
  await shot(page, 'welcome')
  await welcome.getByRole('button', { name: 'סגירה' }).click()
  await expect(welcome).toHaveCount(0)
  expect((await readSave(page)).rpg.seenLevel).toBeGreaterThan(1)
  // a reload: no welcome again, no toast
  await page.reload()
  await expect(page.getByTestId('rpg-bar')).toBeVisible()
  await page.waitForTimeout(500)
  await expect(page.getByTestId('welcome')).toHaveCount(0)
  await expect(page.getByTestId('rpg-toast')).toHaveCount(0)
  // an import of a much bigger save: no toast, no level-up, no welcome
  const big = { ...withLessonsDone(emptySave()), bestRun: { 'sw-1-numbers': 4000, 'sw-2-arith': 4000, 'sw-3-boolean': 4000 } } as Partial<SaveData>
  delete big.rpg
  await page.getByRole('button', { name: 'שמירה' }).click()
  await page.getByLabel('קובץ שמירה').evaluate((input: HTMLInputElement, json) => {
    const dt = new DataTransfer()
    dt.items.add(new File([json], 'save.json', { type: 'application/json' }))
    input.files = dt.files
    input.dispatchEvent(new Event('change', { bubbles: true }))
  }, JSON.stringify(big))
  await expect(page.getByRole('dialog').getByRole('status')).toHaveText('השמירה נטענה בהצלחה')
  await page.getByRole('button', { name: 'סגירה' }).click()
  await page.waitForTimeout(500)
  await expect(page.getByTestId('rpg-toast')).toHaveCount(0)
  await expect(page.getByTestId('levelup')).toHaveCount(0)
  await expect(page.getByTestId('welcome')).toHaveCount(0)
  await expect(page.getByTestId('rpg-level')).not.toHaveText('1')
})

test('a new player sees no welcome; skipping the picker is remembered on this device', async ({ page }) => {
  await page.goto('/#/')
  await expect(page.getByTestId('class-picker')).toBeVisible()
  await expect(page.getByTestId('welcome')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('class-picker')).toHaveCount(0)
  await page.reload()
  await expect(page.getByTestId('tower-card')).toBeVisible()
  await page.waitForTimeout(400)
  await expect(page.getByTestId('class-picker')).toHaveCount(0)
  // without a class the theorist is shown
  await expect(page.getByTestId('tower-card')).toContainText('ספרייה עתיקה')
})

// 1280px for the theorist; 400px for every class (review M-3)
const SHOP_CASES: [number, ClassId][] = [[1280, 'theorist'], ...CLASS_IDS.map(c => [400, c] as [number, ClassId])]
for (const [width, cls] of SHOP_CASES) {
  test(`the ${cls} tower at ${width}px, empty: no overflow, every shop preview drawn, the shop works (Review Focus 4)`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 400 ? 860 : 900 })
    await seed(page, { ...nearLevel8(), rpg: { ...nearLevel8().rpg, classId: cls, classAt: 1 } })
    await page.goto('/#/tower')
    await expect(page.locator('svg.rpg-tower')).toBeVisible()
    expect(await noOverflow(page)).toBe(true)
    if (cls === 'theorist') await shot(page, `tower-empty-${width}`)
    await page.getByTestId('open-shop').click()
    const shop = page.getByTestId('shop')
    await page.waitForTimeout(400) // the drawer's slide-in
    const box = (await shop.boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(width + 1)
    const previews = shop.locator('svg.rpg-preview')
    await expect(previews).toHaveCount(itemsForClass(cls).length)
    await expect.poll(() => previews.evaluateAll(svgs => svgs.filter(v => v.childElementCount === 0).length)).toBe(0)
    await shop.getByRole('button', { name: /קנייה: שולחן עבודה/ }).click()
    await expect(shop.getByRole('button', { name: /הורדה: שולחן עבודה/ })).toBeVisible()
    expect(await noOverflow(page)).toBe(true)
    if (cls !== 'theorist') return
    if (width === 400) await shot(page, 'shop-400', { x: 0, y: 0, width: 400, height: 860 })
    else await shot(page, 'shop', { x: 0, y: 0, width: 1280, height: 900 })
  })
}

for (const width of [1280, 400]) {
  test(`a full theorist tower at ${width}px: every item drawn, no overflow`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await seed(page, fullTower())
    await page.goto('/#/tower')
    for (const i of itemsForClass('theorist')) await expect(page.locator(`[data-item="${i.id}"]`)).toHaveCount(1)
    expect(await noOverflow(page)).toBe(true)
    await page.waitForTimeout(600)
    await shot(page, `tower-full-${width}`)
    await page.emulateMedia({ colorScheme: 'dark' })
    await shot(page, `tower-full-${width}-dark`)
    await page.emulateMedia({ colorScheme: 'light' })
    if (width === 1280) {
      await page.goto('/#/profile')
      await expect(page.getByTestId('profile-title')).toBeVisible()
      await shot(page, 'profile')
      await page.goto('/#/')
      await expect(page.getByTestId('tower-card').locator('svg')).toBeVisible()
      await shot(page, 'map-card')
    } else {
      await page.goto('/#/profile')
      expect(await noOverflow(page)).toBe(true)
      await shot(page, 'profile-400')
    }
  })
}

test('reduced motion: the tower is still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await seed(page, fullTower())
  await page.goto('/#/tower')
  await expect(page.locator('svg.rpg-tower')).toBeVisible()
  await expect(page.locator('svg.rpg-tower.rpg-animate')).toHaveCount(0)
  const running = await page.evaluate(() => document.querySelector('svg.rpg-tower')!.getAnimations({ subtree: true }).length)
  expect(running).toBe(0)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(page.locator('svg.rpg-tower.rpg-animate')).toHaveCount(1)
  const moving = await page.evaluate(() => document.querySelector('svg.rpg-tower')!.getAnimations({ subtree: true }).length)
  expect(moving).toBeGreaterThanOrEqual(7) // at least one per item, the background and the companion
})

test('a saved item id missing from the catalog: no crash, not shown, not charged (Review Focus 5)', async ({ page }) => {
  const s = nearLevel8()
  await seed(page, { ...s, rpg: { ...s.rpg, classId: 'theorist', purchases: [{ itemId: 'theorist.removed', at: 3 }], equipped: { ...s.rpg.equipped, sig1: 'theorist.removed' } } })
  await page.goto('/#/tower')
  await expect(page.locator('svg.rpg-tower')).toBeVisible()
  await expect(page.locator('[data-item="theorist.removed"]')).toHaveCount(0)
  await page.goto('/#/profile')
  const earned = await page.locator('.rpg-coin-stats dd').first().textContent()
  await expect(page.getByTestId('profile-balance')).toHaveText(earned!)
})
