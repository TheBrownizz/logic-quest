import { test, expect, type Page } from '@playwright/test'
import { findLesson } from '../../src/content/lessons/catalog'
import { switchingWorld } from '../../src/content/switching/world'
import { waveAnswer } from '../../src/ui/lab/seqLogic'
import { qOf } from '../../src/ui/lessons/widgets/clockScopeLogic'
import type { ClockScopeConfig } from '../../src/ui/lessons/widgets/clockScopeLogic'
import type { LabPuzzle } from '../../src/content/types'
import type { SaveData } from '../../src/game/progress'
import { seed, unlockedSave } from './helpers'
import { expectStep, lessonUrl, playLesson } from './lessonWalk'
declare const process: { env: Record<string, string | undefined> }
/** Review screenshots are written only when SHOTS_DIR is set (as in accounts.spec.ts). */
const SHOT_DIR = process.env.SHOTS_DIR

type P<T extends LabPuzzle['type']> = Extract<LabPuzzle, { type: T }>
const room = (id: string) => switchingWorld.stages.flatMap(s => s.rooms).find(r => r.id === id)!

function atStep(lessonId: string, stepId: string): SaveData {
  const save = unlockedSave([], 9)
  return { ...save, lessons: { ...save.lessons, [lessonId]: { stepId, done: false } } }
}
const noHScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)

for (const id of ['sw-6-l1', 'sw-6-l2', 'sw-6-l3']) {
  test(`stage 6 lesson ${id} plays from start to finish`, async ({ page }) => {
    const lesson = findLesson(id)!
    const open = unlockedSave([], 9)
    delete open.lessons[id]
    await seed(page, open)
    await page.goto(lessonUrl(lesson))
    await playLesson(page, lesson)
  })
}

test('LatchToy: flip S to set Q', async ({ page }) => {
  const lesson = findLesson('sw-6-l1')!
  await seed(page, atStep(lesson.id, 'set'))
  await page.goto(`/#/lesson/${lesson.id}/set`)
  const box = page.getByTestId('lesson-step')
  await expect(box.getByTestId('goal-status')).not.toContainText('✓')
  await box.getByTestId('latch-switch-S').click()
  await expect(box.getByTestId('latch-toy')).toHaveAttribute('data-q', '1')
  await expect(box.getByTestId('goal-status')).toContainText('✓')
})

test('LatchToy: a simultaneous release of S and R shows the undefined state', async ({ page }) => {
  const lesson = findLesson('sw-6-l1')!
  await seed(page, atStep(lesson.id, 'forbidden'))
  await page.goto(`/#/lesson/${lesson.id}/forbidden`)
  await expectStep(page, lesson.steps.find(s => s.id === 'forbidden')!)
  const t = page.getByTestId('lesson-step')
  await t.getByTestId('latch-switch-S').click()
  await t.getByTestId('latch-switch-R').click()
  await expect(t.getByTestId('latch-toy')).toHaveAttribute('data-forbidden', 'true')
  await t.getByTestId('latch-release').click()
  await expect(t.getByTestId('latch-toy')).toHaveAttribute('data-unknown', 'true')
  await expect(t.getByTestId('latch-q')).toContainText('?')
})

test('LatchToy: a JK latch at J = K = E = 1 shows a race, not a clean toggle', async ({ page }) => {
  const lesson = findLesson('sw-6-l2')!
  await seed(page, atStep(lesson.id, 'jk-latch'))
  await page.goto(`/#/lesson/${lesson.id}/jk-latch`)
  const t = page.getByTestId('lesson-step')
  for (const n of ['E', 'J', 'K']) await t.getByTestId(`latch-switch-${n}`).click()
  await expect(t.getByTestId('latch-toy')).toHaveAttribute('data-race', 'true')
  await expect(t.getByTestId('latch-status')).toContainText('מתנדנד')
})

test('ClockScope: predicting Q column by column completes the step, and it fits at 400 px', async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 900 })
  const lesson = findLesson('sw-6-l3')!
  const step = lesson.steps.find(s => s.id === 'predict-d')!
  await seed(page, atStep(lesson.id, 'predict-d'))
  await page.goto(`/#/lesson/${lesson.id}/predict-d`)
  const t = page.getByTestId('lesson-step')
  const cfg = (step as { config: ClockScopeConfig }).config
  const q = qOf(cfg)
  await expect(t.getByTestId('goal-status')).not.toContainText('✓')
  for (let i = 0; i < q.length; i++) {
    const b = t.getByTestId(`cs-guess-${i}`)
    await b.click() // empty -> 0
    if (q[i] === 1) await b.click() // 0 -> 1
  }
  await expect(t.getByTestId('goal-status')).toContainText('✓')
  await noHScroll(page)
  if (SHOT_DIR) await page.screenshot({ path: `${SHOT_DIR}/task-3-clockscope-400.png` })
})

async function typeBits(page: Page, firstCell: string, bits: string) {
  await page.getByTestId(firstCell).focus()
  for (const b of bits) await page.keyboard.press(b)
}
const solved = async (page: Page) => {
  await page.getByRole('button', { name: 'בדוק' }).click()
  await expect(page.getByRole('status')).toContainText('נכון!')
}

test.describe('stage 6 rooms', () => {
  test.beforeEach(async ({ page }) => { await seed(page, unlockedSave([], 9)) })
  for (const id of ['sw-6-r3', 'sw-6-r4', 'sw-6-r5', 'sw-6-r6']) {
    test(`${id}: the computed Q solves the waveform`, async ({ page }) => {
      await page.goto(`/#/room/${id}`)
      await typeBits(page, 'wave-q-0', waveAnswer(room(id).puzzle as P<'waveform'>).join(''))
      await solved(page)
    })
  }
  for (const id of ['sw-6-r7', 'sw-6-r8', 'sw-6-r9']) {
    test(`${id}: the schematic is drawn and the right option solves it`, async ({ page }) => {
      await page.goto(`/#/room/${id}`)
      await expect(page.getByTestId('schematic')).toBeVisible()
      await page.getByTestId(`identify-opt-${(room(id).puzzle as P<'identify'>).correct}`).click()
      await solved(page)
      if (SHOT_DIR && id === 'sw-6-r7') await page.screenshot({ path: `${SHOT_DIR}/task-3-room-jk-1280.png` })
    })
  }
})
