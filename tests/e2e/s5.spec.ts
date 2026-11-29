import { test, expect, type Page } from '@playwright/test'
import { seed, unlockedSave } from './helpers'
import { playLesson, lessonUrl } from './lessonWalk'
import { findLesson } from '../../src/content/lessons/catalog'
import { switchingWorld } from '../../src/content/switching/world'
import { designFunctions, tableOf, usedRows, varsOf } from '../../src/ui/lab/seqLogic'
import { reduceStates } from '../../src/logic/fsm'
import { formatSOP, minimizeSOP } from '../../src/logic/qm'
import type { LabPuzzle } from '../../src/content/types'

declare const process: { env: Record<string, string | undefined> }
type P<T extends LabPuzzle['type']> = Extract<LabPuzzle, { type: T }>
const room = (id: string) => switchingWorld.stages.flatMap(s => s.rooms).find(r => r.id === id)!
const allOpen = () => unlockedSave([], 9)
/** Review screenshots are written only when SHOTS_DIR is set (as in accounts.spec.ts). */
const SHOT_DIR = process.env.SHOTS_DIR
const noHScroll = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)

async function typeBits(page: Page, firstCell: string, bits: string) {
  await page.getByTestId(firstCell).focus()
  for (const b of bits) await page.keyboard.press(b)
}
const solved = async (page: Page) => {
  await page.getByRole('button', { name: 'בדוק' }).click()
  await expect(page.getByRole('status')).toContainText('נכון!')
}
/** The minimal SOP of every function of a room, typed into eq-<name>. */
async function typeEquations(page: Page, id: string, ff: 'D' | 'T' | 'JK') {
  const p = room(id).puzzle as P<'fsm-equations'>
  const t = tableOf(p.machine)
  for (const f of designFunctions(t, ff)) {
    await page.getByTestId(`eq-${f.name}`).fill(formatSOP(minimizeSOP(varsOf(t).length, f.minterms, f.dontCares), varsOf(t)))
  }
}

test.describe('stage 8 rooms', () => {
  test.beforeEach(async ({ page }) => { await seed(page, allOpen()) })
  test('state-table from words: the "11" detector, then the "101" detector (rows of the used codes only)', async ({ page }) => {
    for (const id of ['sw-8-r3', 'sw-8-r4']) {
      await page.goto(`/#/room/${id}`)
      const t = tableOf((room(id).puzzle as P<'state-table'>).machine)
      const bits = usedRows(t).map(r => r.next!.toString(2).padStart(t.stateBits, '0') + String(r.out)).join('')
      await typeBits(page, 'st-0-next-0', bits)
      await solved(page)
    }
  })
  for (const [id, ff] of [['sw-8-r5', 'D'], ['sw-8-r7', 'T'], ['sw-8-r8', 'JK'], ['sw-8-r11', 'T']] as const) {
    test(`${id}: the minimal ${ff} equations earn the optimal star`, async ({ page }) => {
      await page.goto(`/#/room/${id}`)
      await typeEquations(page, id, ff)
      await solved(page)
      await expect(page.getByTestId('result-stars')).toHaveAttribute('aria-label', '3 מתוך 3 כוכבים')
    })
  }
  test('sw-8-r9: six states in four groups (names do not matter)', async ({ page }) => {
    await page.goto('/#/room/sw-8-r9')
    const part = reduceStates(tableOf((room('sw-8-r9').puzzle as P<'state-reduce'>).machine))
    expect(part.flat()).toHaveLength(6)
    expect(part).toHaveLength(4)
    for (const [gi, g] of part.entries()) for (const s of g) await page.getByTestId(`reduce-${s}-${gi}`).click()
    await solved(page)
  })
  test('sw-8-r10: the saving is a number', async ({ page }) => {
    await page.goto('/#/room/sw-8-r10')
    const p = room('sw-8-r10').puzzle as P<'number'>
    await page.getByTestId('number-input').fill(p.answer)
    await solved(page)
  })
})

test.describe('stage 8 lessons', () => {
  for (const id of ['sw-8-l1', 'sw-8-l2', 'sw-8-l3']) {
    test(`${id} plays from the first step to the finish`, async ({ page }) => {
      const lesson = findLesson(id)!
      await seed(page, { ...allOpen(), lessons: {} })
      await page.goto(lessonUrl(lesson))
      await playLesson(page, lesson)
    })
  }
})

for (const width of [1280, 400]) {
  test(`stage 8 rooms and lesson steps fit at ${width}px${SHOT_DIR ? ' (screenshots)' : ''}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width, height: 900 } })
    const page = await ctx.newPage()
    await seed(page, allOpen())
    for (const id of ['sw-8-r4', 'sw-8-r5', 'sw-8-r7', 'sw-8-r9']) {
      await page.goto(`/#/room/${id}`)
      await expect(page.getByTestId('lab-room').or(page.locator('.seq-room')).first()).toBeVisible()
      await noHScroll(page)
      if (SHOT_DIR) await page.screenshot({ path: `${SHOT_DIR}/task-5-${id}-${width}.png`, fullPage: true })
    }
    for (const [lid, sid] of [['sw-8-l1', 'map-da'], ['sw-8-l3', 'step0']]) {
      const save = allOpen()
      await page.evaluate(() => sessionStorage.clear())
      await seed(page, { ...save, lessons: { ...save.lessons, [lid]: { stepId: sid, done: false } } })
      await page.goto(`/#/lesson/${lid}/${sid}`)
      await expect(page.getByTestId('lesson-step')).toHaveAttribute('data-step', sid)
      await noHScroll(page)
      if (SHOT_DIR) await page.screenshot({ path: `${SHOT_DIR}/task-5-${lid}-${sid}-${width}.png`, fullPage: true })
    }
    await ctx.close()
  })
}
