import { test, expect, type Page } from '@playwright/test'
import type { SaveData } from '../../src/game/progress'
import { seed, unlockedSave } from './helpers'

declare const process: { env: Record<string, string | undefined> }

function atStep(lessonId: string, stepId: string): SaveData {
  const save = unlockedSave([], 7)
  return { ...save, lessons: { ...save.lessons, [lessonId]: { stepId, done: false } } }
}
const noHorizontalScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)

test('7.1: walk the Moore diagram to S1, then the Mealy machine to outputs 0, 1', async ({ page }) => {
  await seed(page, atStep('sw-7-l1', 'walk-parity'))
  await page.goto('/#/lesson/sw-7-l1/walk-parity')
  const box = page.getByTestId('lesson-step')
  await expect(box.getByTestId('sw-state')).toHaveText('S0')
  await expect(box.getByTestId('goal-status')).not.toContainText('✓')
  await expect(page.getByTestId('lesson-next')).toBeDisabled()
  await box.getByTestId('sw-in-1').click()
  await expect(box.getByTestId('sw-state')).toHaveText('S1')
  await expect(box.getByTestId('sw-out')).toHaveText('1')
  await expect(box.getByTestId('goal-status')).toContainText('✓')
  await box.getByTestId('sw-reset').click()
  await expect(box.getByTestId('sw-state')).toHaveText('S0')

  await seed(page, atStep('sw-7-l1', 'walk-mealy'))
  await page.goto('/#/lesson/sw-7-l1/walk-mealy')
  await page.reload()
  const b2 = page.getByTestId('lesson-step')
  await b2.getByTestId('sw-in-0').click()
  await expect(b2.getByTestId('sw-out')).toHaveText('0')
  await expect(b2.getByTestId('goal-status')).not.toContainText('✓')
  await b2.getByTestId('sw-in-1').press('Enter')
  await expect(b2.getByTestId('sw-out')).toHaveText('1')
  await expect(b2.getByTestId('goal-status')).toContainText('✓')
})

/** Review screenshots are written only when SHOTS_DIR is set (as in accounts.spec.ts). */
const SHOT_DIR = process.env.SHOTS_DIR
for (const width of [1280, 400]) {
  test(`stage 7 widgets fit at ${width}px${SHOT_DIR ? ' (screenshots)' : ''}`, async ({ browser }) => {
    for (const [lessonId, stepId] of [['sw-7-l1', 'walk-parity'], ['sw-7-l1', 'walk-mealy'], ['sw-7-l2', 'twins']]) {
      const ctx = await browser.newContext({ viewport: { width, height: 900 } })
      const page = await ctx.newPage()
      await seed(page, atStep(lessonId, stepId))
      await page.goto(`/#/lesson/${lessonId}/${stepId}`)
      await expect(page.getByTestId('lesson-step')).toHaveAttribute('data-step', stepId)
      await page.getByTestId('sw-in-0').click()
      await page.getByTestId('sw-in-1').click()
      await noHorizontalScroll(page)
      if (SHOT_DIR) await page.screenshot({ path: `${SHOT_DIR}/task-4-${stepId}-${width}.png`, fullPage: true })
      await ctx.close()
    }
  })
}
