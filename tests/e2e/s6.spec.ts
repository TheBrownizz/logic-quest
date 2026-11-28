import { test, expect } from '@playwright/test'
import { seed, unlockedSave } from './helpers'
import { switchingWorld } from '../../src/content/switching/world'
import { buildExam } from '../../src/game/exam'

const bank = switchingWorld.boss!.bank
const NEW = bank.filter(q => Number(q.id.replace('sw-boss-q', '')) >= 5)
declare const process: { env: Record<string, string | undefined> }
/** Review screenshots are written only when SHOTS_DIR is set (as in accounts.spec.ts). */
const SHOT_DIR = process.env.SHOTS_DIR

for (const q of NEW) {
  test(`${q.id} renders in the exam (parts א, ב, ג)`, async ({ page }) => {
    let t = 1_800_000_000_000
    while (!buildExam(bank, 'full', t).questions.some(x => x.id === q.id)) t += 1000
    const exam = buildExam(bank, 'full', t)
    const idx = exam.questions.findIndex(x => x.id === q.id)
    await page.clock.setFixedTime(t)
    await seed(page, unlockedSave([], 9))
    await page.goto('/#/exam/full')
    await page.getByTestId('exam-start').click()
    await page.getByTestId(`exam-tab-${idx}`).click()
    const panel = page.getByTestId(`exam-q-${idx}`)
    await expect(panel.locator('article')).toHaveAttribute('data-qid', q.id)
    await panel.getByTestId(`verdict-${q.b.isTrue}`).click()
    await panel.getByTestId(`reason-${q.b.correctReason}`).click()
    await panel.getByTestId(`mcq-opt-${q.c.correct}`).click()
    await expect(page.getByTestId(`exam-tab-${idx}`)).toContainText(/\d\/3/)
    if (q.c.figure) await expect(panel.locator('svg').first()).toBeVisible()
    if (SHOT_DIR && ['q5', 'q10', 'q14', 'q16'].some(k => q.id.endsWith(k))) {
      // the sticky header would cover the page in a full-page capture
      await page.addStyleTag({ content: '*{position:static !important}' })
      for (const width of [1280, 400]) {
        await page.setViewportSize({ width, height: 900 })
        await panel.screenshot({ path: `${SHOT_DIR}/task-6-${q.id}-${width}.png` })
      }
    }
  })
}
