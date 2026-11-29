import { test, expect, type Page } from '@playwright/test'
import { spawn, type ChildProcess } from 'node:child_process'
import { resolve } from 'node:path'
import nodeProcess from 'node:process'
import { buildDeck } from '../../src/game/deck'
import { emptySave, type SaveData } from '../../src/game/progress'
import { mulberry32, startRun } from '../../src/game/run'
import type { Card } from '../../src/content/types'
import { switchingWorld } from '../../src/content/switching/world'
import { emptyRpg } from '../../src/rpg/data'
import { readSave, seed, unlockedSave, withLessonsDone } from './helpers'

// Motion Task 2, game feel (plan "Tasks 2–4", spec 5.2): map and stage cards, unlocks, the run's HUD and end
// screen, the exam's results and clock, and the RPG layer (toasts, level-up burst, welcome, picker, shop
// drawer, coin burst, equip drop-in, profile bars, collection flip). For each: the motion runs, reduced motion
// is static (no transform keyframes) with the final state at once, and input during the animation works.

declare const process: { env: Record<string, string | undefined>; cwd: () => string }

type Rec = { id: string; delay: number; transforms: string[] }

/**
 * Records, in a rAF loop (5s), every new Web Animation on the elements matching `sel` (and below): its target,
 * delay and keyframe transforms. Animations already running when it starts are ignored.
 */
function startRecorder(sel: string) {
  const w = window as unknown as { __rec: Rec[]; __recGen: number }
  const gen = w.__recGen = (w.__recGen ?? 0) + 1
  w.__rec = []
  const seen = new WeakSet<Animation>(Array.from(document.querySelectorAll(sel)).flatMap(el => el.getAnimations({ subtree: true })))
  const t0 = performance.now()
  const tick = () => {
    if (w.__recGen !== gen) return
    for (const el of document.querySelectorAll(sel)) for (const a of el.getAnimations({ subtree: true })) {
      if (seen.has(a)) continue
      seen.add(a)
      const e = a.effect as KeyframeEffect
      const t = e.target as Element | null
      w.__rec.push({
        id: t?.getAttribute('data-testid') ?? t?.getAttribute('class') ?? t?.tagName ?? '',
        delay: Number(e.getTiming().delay ?? 0),
        transforms: e.getKeyframes().map(k => k.transform as string | undefined).filter((x): x is string => !!x),
      })
    }
    if (performance.now() - t0 < 5000) requestAnimationFrame(tick)
  }
  tick()
}
const recordNow = (page: Page, sel: string) => page.evaluate(startRecorder, sel)
const recordFromLoad = (page: Page, sel: string) => page.addInitScript(startRecorder, sel)
const recorded = (page: Page) => page.evaluate(() => (window as unknown as { __rec: Rec[] }).__rec ?? [])

/** Keyframe transforms that actually move something (not the identity). */
const IDENTITY = /^(none|translate[XY]?\(0(px)?(, 0(px)?)?\)( scale\(1\))?|scale(X)?\(1\)|translateY\(0\))$/
const moving = (rs: Rec[]) => rs.filter(r => r.transforms.some(t => !IDENTITY.test(t)))

/** Seeds this device's UI memory (lq-ui:*) once per tab, like `seed` does for the save. */
async function seedUi(page: Page, kv: Record<string, string>) {
  await page.addInitScript(entries => {
    if (sessionStorage.getItem('seeded-ui')) return
    for (const [k, v] of entries) localStorage.setItem(k, v)
    sessionStorage.setItem('seeded-ui', '1')
  }, Object.entries(kv))
}

const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
const ui = (page: Page, key: string) => page.evaluate(k => localStorage.getItem(k), key)

// ---------------------------------------------------------------------------------------------- fixtures

const runSave = withLessonsDone(emptySave())
for (const s of switchingWorld.stages.filter(s => s.order <= 3)) for (const r of s.rooms) runSave.rooms[r.id] = { solved: true, optimal: false, noHints: false }
const deck = startRun(buildDeck(switchingWorld, 'sw-4-minimize', runSave)!, mulberry32(1)).deck
const RUN = '/?seed=1#/run/sw-4-minimize'

async function playCard(page: Page, c: Card, correct: boolean) {
  if (c.kind === 'claim') {
    await page.getByTestId(`verdict-${correct ? c.isTrue : !c.isTrue}`).click()
    await page.getByTestId(`opt-${correct ? c.correctReason : (c.correctReason + 1) % c.reasons.length}`).click()
  } else {
    await page.getByTestId(`opt-${correct ? c.correct : (c.correct + 1) % 6}`).click()
  }
}

/** Every lesson done and run bests that leave the player at level 7, 20 XP short of level 8 (rpg.spec). */
function nearLevel8(): SaveData {
  const s = withLessonsDone(emptySave())
  return { ...s, bestRun: { 'sw-1-numbers': 4000, 'sw-2-arith': 30 }, rpg: { ...emptyRpg(), seenLevel: 7, classId: 'theorist', classAt: 1 } }
}

async function solveFirstRoom(page: Page) {
  await page.goto('/#/room/sw-1-r1')
  await page.getByTestId('number-input').fill('10110101')
  await page.getByRole('button', { name: 'בדוק' }).click()
}

const bank = switchingWorld.boss!.bank

/** A short exam with question 1's parts ב and ג right (15 of 50 → 30), submitted. */
async function examTo(page: Page, beforeSubmit?: () => Promise<void>) {
  await page.goto('/#/exam/short')
  await page.getByTestId('exam-start').click()
  const panel = page.getByTestId('exam-q-0')
  const qid = await panel.locator('article').getAttribute('data-qid')
  const qq = bank.find(x => x.id === qid)!
  await panel.getByTestId(`verdict-${qq.b.isTrue}`).click()
  await panel.getByTestId(`reason-${qq.b.correctReason}`).click()
  await panel.getByTestId(`mcq-opt-${qq.c.correct}`).click()
  await page.getByTestId('exam-submit').click()
  await beforeSubmit?.()
  await page.getByTestId('exam-submit-confirm').click()
  await expect(page.getByTestId('exam-results')).toBeVisible()
}

/** Samples a text in a rAF loop for `ms` and returns the distinct values seen, in order. */
const sampleText = (page: Page, testId: string, ms: number) => page.evaluate(([id, dur]) => new Promise<string[]>(res => {
  const seen: string[] = []
  const t0 = performance.now()
  const tick = () => {
    const t = document.querySelector(`[data-testid="${id}"]`)?.textContent ?? ''
    if (seen[seen.length - 1] !== t) seen.push(t)
    if (performance.now() - t0 < (dur as number)) requestAnimationFrame(tick); else res(seen)
  }
  tick()
}), [testId, ms] as const)

// ---------------------------------------------------------------------------------------------- map & stages

test.describe('map and stages', () => {
  test('the map cards enter one after another; a click on a card mid-stagger works', async ({ page }) => {
    await seed(page, unlockedSave([], 2))
    await page.goto('/#/collection')
    await recordNow(page, '[data-testid="map"]')
    await page.locator('a.brand').click()
    await expect(page.locator('a.world-card').first()).toBeVisible()
    // several items rising in, with staggered delays
    await expect.poll(async () => new Set(moving(await recorded(page)).map(r => r.delay)).size).toBeGreaterThanOrEqual(3)
    await page.locator('a.world-card').first().click() // mid-animation
    await expect(page.getByTestId('stage-sw-1-numbers')).toBeVisible()
  })

  test('a stage that newly opened animates once (remembered on this device); a click on it works', async ({ page }) => {
    await seed(page, unlockedSave([], 2))
    await seedUi(page, { 'lq-ui:seen-unlocks': JSON.stringify(['stage:sw-1-numbers']) })
    await recordFromLoad(page, '[data-testid="stage-sw-2-arith"]')
    await page.goto('/#/world/switching')
    const node = page.getByTestId('stage-sw-2-arith')
    await expect(node).toHaveAttribute('data-unlock', 'fresh')
    await expect(page.getByTestId('stage-sw-1-numbers')).not.toHaveAttribute('data-unlock', 'fresh')
    await expect.poll(async () => moving(await recorded(page)).map(r => r.id)).toContain('unlock-ring')
    expect(JSON.parse((await ui(page, 'lq-ui:seen-unlocks'))!)).toContain('stage:sw-2-arith')
    await node.click() // while it plays
    await expect(page).toHaveURL(/stage\/sw-2-arith$/)
    await expect(page.getByTestId('rooms')).toBeVisible()
    await page.goBack()
    await expect(page.getByTestId('stage-sw-2-arith')).toBeVisible()
    await expect(page.locator('[data-unlock="fresh"]')).toHaveCount(0) // once only
    await expect(page.getByTestId('unlock-ring')).toHaveCount(0)
  })

  test('a first visit remembers silently: nothing replays an old unlock', async ({ page }) => {
    await seed(page, unlockedSave([], 4))
    await page.goto('/#/world/switching')
    await expect(page.getByTestId('stage-sw-3-boolean')).toBeVisible()
    await expect(page.locator('[data-unlock="fresh"]')).toHaveCount(0)
    expect(JSON.parse((await ui(page, 'lq-ui:seen-unlocks'))!)).toContain('stage:sw-3-boolean')
  })

  test('a stage\'s rooms light up once when first seen open, staggered', async ({ page }) => {
    await seed(page, withLessonsDone(emptySave()))
    await seedUi(page, { 'lq-ui:seen-unlocks': '[]' })
    await recordFromLoad(page, '[data-testid="rooms"]')
    await page.goto('/#/world/switching/stage/sw-1-numbers')
    await expect(page.getByTestId('rooms')).toHaveClass(/just-unlocked/)
    await expect.poll(async () => (await recorded(page)).filter(r => r.id === 'unlock-glow').length).toBeGreaterThanOrEqual(2)
    await expect.poll(async () => moving(await recorded(page)).length).toBeGreaterThanOrEqual(2) // rows rise in
    await page.getByTestId('room-row').first().click() // mid-glow
    await expect(page.getByTestId('number-input')).toBeVisible()
    await page.goBack()
    await expect(page.getByTestId('rooms')).not.toHaveClass(/just-unlocked/)
  })
})

// ---------------------------------------------------------------------------------------------- run

test.describe('run (dungeon)', () => {
  test.beforeEach(async ({ page }) => { await seed(page, runSave) })

  test('a right answer: the score pops with a floating gain, the combo grows; "next" works mid-animation', async ({ page }) => {
    await page.setViewportSize({ width: 400, height: 800 })
    await page.goto(RUN)
    await expect(page.getByTestId('progress')).toContainText('קלף 1/')
    await recordNow(page, '[data-testid="hud"]')
    await playCard(page, deck[0], true)
    // the logic is instant
    expect(await page.getByTestId('multiplier').textContent()).toBe('×2')
    expect(await page.getByTestId('score').getAttribute('data-score')).toBe('100')
    await expect(page.getByTestId('score-gain')).toHaveText('+100')
    await expect.poll(async () => moving(await recorded(page)).map(r => r.id)).toEqual(expect.arrayContaining(['multiplier', 'score']))
    // combo growth: the multiplier rests bigger at ×2 than at ×1
    expect(await page.getByTestId('multiplier').evaluate(el => (el as HTMLElement).style.transform)).toBe('scale(1.06)')
    expect(await noOverflow(page)).toBe(true)
    await page.getByRole('button', { name: 'הבא' }).click() // the pop is still running
    await expect(page.getByTestId('progress')).toContainText('קלף 2/')
    await recordNow(page, '[data-testid="hud"]')
    await playCard(page, deck[1], false)
    expect(await page.getByTestId('multiplier').textContent()).toBe('×1')
    await expect(page.getByTestId('lives').locator('.heart.on')).toHaveCount(2)
    // a wrong answer shakes the lives and the combo back down (no red flash)
    await expect.poll(async () => moving(await recorded(page)).filter(r => r.transforms.some(t => t.includes('translateX(-6px)'))).length).toBeGreaterThanOrEqual(1)
    await expect(page.getByTestId('knowledge')).toBeVisible()
  })

  test('the end screen counts the score up; the buttons work while it counts', async ({ page }) => {
    await page.goto(RUN)
    for (const c of deck) { await playCard(page, c, true); await page.getByRole('button', { name: 'הבא' }).click() }
    await expect(page.getByTestId('end')).toBeVisible()
    const seen = await sampleText(page, 'final-score', 900)
    const final = await page.getByTestId('final-score').getAttribute('data-value')
    expect(Number(final)).toBeGreaterThan(0)
    expect(seen.length).toBeGreaterThan(2)
    expect(seen[seen.length - 1]).toBe(final)
    await page.getByRole('button', { name: 'עוד ריצה' }).click()
    await expect(page.getByTestId('progress')).toContainText('קלף 1/')
  })
})

// ---------------------------------------------------------------------------------------------- exam

test.describe('exam', () => {
  test.beforeEach(async ({ page }) => { await seed(page, unlockedSave([], 9)) })

  test('the result counts up, the topic bars grow by scaleX, and a toast rises in', async ({ page }) => {
    await examTo(page, () => recordNow(page, 'body'))
    const seen = await sampleText(page, 'exam-score', 800)
    expect(seen[seen.length - 1]).toBe('30')
    expect(seen.length).toBeGreaterThan(2)
    const bars = page.getByTestId('exam-topic-bar')
    await expect(bars).toHaveCount(2)
    await expect(bars.first()).toHaveAttribute('data-frac', '0.600')
    expect(await bars.first().locator('.grow-fill').evaluate(el => (el as HTMLElement).style.transform)).toBe('scaleX(0.6)')
    const rec = await recorded(page)
    expect(rec.filter(r => r.transforms[0] === 'scaleX(0)').length).toBeGreaterThanOrEqual(1)
    expect(rec.some(r => r.transforms.some(t => /width/.test(t)))).toBe(false)
    await expect(page.getByTestId('rpg-toast')).toBeVisible() // the exam best is a gain (no celebration for it)
    expect(rec.filter(r => r.id === 'rpg-toast' && r.transforms.some(t => t.startsWith('translateY'))).length).toBe(1)
    await page.getByRole('button', { name: 'מבחן נוסף' }).click() // while it counts
    await expect(page.getByTestId('exam-start')).toBeVisible()
  })

  test('the clock pulses every second in the last minute', async ({ page }) => {
    await page.clock.install()
    await page.goto('/#/exam/short')
    await page.getByTestId('exam-start').click()
    const timer = page.getByTestId('exam-timer')
    await expect(timer).not.toHaveAttribute('data-final', 'true')
    await page.clock.fastForward('59:05')
    await expect(timer).toHaveAttribute('data-final', 'true')
    await expect.poll(async () => {
      await page.clock.runFor(1000)
      return timer.evaluate(el => el.getAnimations().filter(a => (a.effect as KeyframeEffect).getKeyframes().some(k => String(k.transform).startsWith('scale(1.1'))).length)
    }).toBeGreaterThan(0)
    await page.getByTestId('exam-tab-1').click() // input during the pulse
    await expect(page.getByTestId('exam-tab-1')).toHaveAttribute('aria-selected', 'true')
  })
})

// ---------------------------------------------------------------------------------------------- collection

test.describe('collection', () => {
  test('newly collected knowledge cards turn over once; the flag works mid-flip', async ({ page }) => {
    // (a device with no record at all remembers silently, so first visits of old players don't flip everything)
    await seed(page, { ...emptySave(), knowledge: ['sw-1-c1', 'sw-1-c2'] })
    await seedUi(page, { 'lq-ui:kcards-seen': '[]' })
    await recordFromLoad(page, '.collection')
    await page.goto('/#/collection')
    await expect(page.locator('[data-flip="new"]')).toHaveCount(2)
    await expect.poll(async () => (await recorded(page)).filter(r => r.transforms.some(t => t.includes('rotateY(80deg)'))).length).toBe(2)
    await page.getByRole('button', { name: '⚑ נראה שגוי' }).first().click()
    await expect(page.getByRole('button', { name: 'סומן ✓' })).toBeVisible()
    await page.reload()
    await expect(page.getByTestId('kcard')).toHaveCount(2)
    await expect(page.locator('[data-flip="new"]')).toHaveCount(0)
  })
})

// ---------------------------------------------------------------------------------------------- RPG

test.describe('RPG', () => {
  // the RPG dialogs are on here (the config turns them off for every other suite)
  test.use({ storageState: { cookies: [], origins: [] } })

  test('a room solve: no duplicate +XP toast (the celebration shows it); the level-up bursts; a click skips', async ({ page }) => {
    await seed(page, nearLevel8())
    await recordFromLoad(page, '[data-testid="levelup"]')
    await solveFirstRoom(page)
    const lu = page.getByTestId('levelup')
    await expect(lu).toBeVisible()
    await expect(lu).toHaveAttribute('data-phase', 'playing')
    await expect.poll(async () => moving(await recorded(page)).length).toBeGreaterThan(6) // panel, rays, sparks
    // skip: a click on the panel (not a button) shows the final state at once; the dialog stays
    await lu.getByRole('heading').click()
    await expect(lu).toHaveAttribute('data-phase', 'final')
    expect(await page.getByTestId('levelup-sparks').count()).toBe(0)
    // no script animation left (the class art's own CSS loops are not ours)
    expect(await lu.evaluate(el => el.getAnimations({ subtree: true }).filter(a => a.playState === 'running' && !(a instanceof CSSAnimation)).length)).toBe(0)
    await expect(page.getByTestId('levelup-num')).toHaveText('8')
    await expect(lu).toContainText('+40')
    await expect(page.getByTestId('solve-celebration')).toHaveAttribute('data-gain-xp', '140')
    expect(await page.getByTestId('rpg-toast').count()).toBe(0)
    await page.keyboard.press('Escape')
    await expect(lu).toHaveCount(0)
    await expect(page.getByTestId('solve-celebration')).toHaveAttribute('data-phase', /done|final/)
    expect(await page.getByTestId('rpg-toast').count()).toBe(0) // still none after the celebration
  })

  test('the level-up: its button closes it mid-burst, and it ends by itself within 1.6s', async ({ page }) => {
    await page.setViewportSize({ width: 400, height: 800 })
    await seed(page, nearLevel8())
    await solveFirstRoom(page)
    const lu = page.getByTestId('levelup')
    await expect(lu).toHaveAttribute('data-phase', 'playing')
    expect(await noOverflow(page)).toBe(true)
    await lu.getByRole('button', { name: 'יופי!' }).click()
    await expect(lu).toHaveCount(0)
    await expect(page.getByTestId('rpg-level')).toHaveText('8')
  })

  test('the level-up ends by itself within its budget', async ({ page }) => {
    await seed(page, nearLevel8())
    await solveFirstRoom(page)
    const lu = page.getByTestId('levelup')
    await expect(lu).toHaveAttribute('data-phase', 'playing')
    await expect(lu).toHaveAttribute('data-phase', 'done', { timeout: 1600 })
  })

  test('the welcome and the class picker enter with a stagger; a class card works mid-stagger', async ({ page }) => {
    const old = { ...withLessonsDone(emptySave()), bestRun: { 'sw-1-numbers': 2000 } } as Partial<SaveData>
    delete old.rpg
    await seed(page, old as SaveData)
    await recordFromLoad(page, '[data-testid="welcome"]')
    await page.goto('/#/')
    const welcome = page.getByTestId('welcome')
    await expect(welcome).toBeVisible()
    await expect.poll(async () => new Set(moving(await recorded(page)).map(r => r.delay)).size).toBeGreaterThanOrEqual(4)
    await recordNow(page, '[data-testid="class-picker"]')
    await welcome.getByRole('button', { name: 'סגירה' }).click()
    const picker = page.getByTestId('class-picker')
    await expect(picker).toBeVisible()
    await expect.poll(async () => moving(await recorded(page)).length).toBeGreaterThanOrEqual(10)
    await picker.getByRole('button', { name: /חוקר תאורטי/ }).click({ force: true }) // force: it is still rising
    await expect(picker).toHaveCount(0)
    expect((await readSave(page)).rpg.classId).toBe('theorist')
  })

  test('the shop drawer springs in; a purchase scatters coins and the item drops into its slot', async ({ page }) => {
    await page.setViewportSize({ width: 400, height: 800 })
    await seed(page, nearLevel8())
    await page.goto('/#/tower')
    await expect(page.locator('svg.rpg-tower')).toBeVisible()
    await page.evaluate(() => {
      const w = window as unknown as { __tx: string[] }
      w.__tx = []
      const t0 = performance.now()
      const tick = () => {
        const el = document.querySelector<HTMLElement>('[data-testid="shop"]')
        if (el) w.__tx.push(el.style.transform)
        if (performance.now() - t0 < 2000) requestAnimationFrame(tick)
      }
      tick()
    })
    const before = Number(await page.getByTestId('tower-balance').textContent())
    await page.locator('[data-slot="sig4"]').click()
    const shop = page.getByTestId('shop')
    await expect(shop).toBeVisible()
    await expect.poll(() => page.evaluate(() => (window as unknown as { __tx: string[] }).__tx.filter(t => /translateX\(-\d/.test(t)).length)).toBeGreaterThan(1)
    expect(await noOverflow(page)).toBe(true)
    await recordNow(page, 'body')
    await shop.getByRole('button', { name: /קנייה: גלובוס/ }).click()
    // the purchase is instant; the coins and the drop are decoration
    expect(await page.getByTestId('shop-balance').textContent()).toBe(String(before - 180))
    await expect(page.getByTestId('coin-burst')).toBeAttached()
    await expect.poll(async () => moving(await recorded(page)).filter(r => r.id === 'coin-burst-coin').length).toBeGreaterThanOrEqual(5)
    await expect.poll(async () => (await recorded(page)).filter(r => r.id === 'rpg-drop' && r.transforms[0] === 'translateY(-48px)').length).toBe(1)
    await page.keyboard.press('Escape') // mid-burst
    await expect(shop).toHaveCount(0)
    await expect(page.locator('[data-slot="sig4"][data-item="theorist.globe"]')).toHaveCount(1)
    await expect(page.getByTestId('coin-burst')).toHaveCount(0)
  })

  test('the profile\'s XP bar is a transform that grows (no width)', async ({ page }) => {
    await seed(page, nearLevel8())
    await recordFromLoad(page, '.rpg-profile')
    await page.goto('/#/profile')
    const fill = page.getByTestId('profile-xp-bar').locator('.grow-fill')
    await expect(fill).toHaveAttribute('style', /transform: scaleX\(0\.\d+\)/)
    expect(await fill.evaluate(el => (el as HTMLElement).style.width)).toBe('')
    await expect.poll(async () => (await recorded(page)).filter(r => r.transforms[0] === 'scaleX(0)').length).toBeGreaterThanOrEqual(2)
  })
})

// ---------------------------------------------------------------------------------------------- reduced motion

test.describe('reduced motion: final states at once, nothing moves', () => {
  test.use({ reducedMotion: 'reduce' })

  test('map, unlock and rooms', async ({ page }) => {
    await seed(page, withLessonsDone(unlockedSave([], 2)))
    await seedUi(page, { 'lq-ui:seen-unlocks': JSON.stringify(['stage:sw-1-numbers']) })
    await recordFromLoad(page, 'main')
    await page.goto('/#/')
    await expect(page.locator('a.world-card').first()).toBeVisible()
    await page.locator('a.world-card').first().click()
    await expect(page.getByTestId('stage-sw-2-arith')).toHaveAttribute('data-unlock', 'fresh')
    await page.getByTestId('stage-sw-1-numbers').click()
    await expect(page.getByTestId('rooms')).toHaveClass(/just-unlocked/)
    await page.waitForTimeout(300)
    expect(moving(await recorded(page))).toEqual([])
  })

  test('run: the numbers are final at once', async ({ page }) => {
    await seed(page, runSave)
    await page.goto(RUN)
    await recordNow(page, 'main')
    await playCard(page, deck[0], true)
    expect(await page.getByTestId('score').textContent()).toBe('100')
    await expect(page.getByTestId('score-gain')).toHaveCount(0)
    for (const c of deck.slice(1)) { await page.getByRole('button', { name: 'הבא' }).click(); await playCard(page, c, true) }
    await page.getByRole('button', { name: 'הבא' }).click()
    await expect(page.getByTestId('end')).toBeVisible()
    expect(await page.getByTestId('final-score').textContent()).toBe(await page.getByTestId('final-score').getAttribute('data-value'))
    expect(moving(await recorded(page))).toEqual([])
  })

  test('exam results', async ({ page }) => {
    await seed(page, unlockedSave([], 9))
    await examTo(page, () => recordNow(page, 'body'))
    expect(await page.getByTestId('exam-score').textContent()).toBe('30')
    expect(await page.getByTestId('exam-topic-bar').first().locator('.grow-fill').evaluate(el => (el as HTMLElement).style.transform)).toBe('scaleX(0.6)')
    expect(moving(await recorded(page))).toEqual([])
  })

  test('collection', async ({ page }) => {
    await seed(page, { ...emptySave(), knowledge: ['sw-1-c1'] })
    await seedUi(page, { 'lq-ui:kcards-seen': '[]' })
    await recordFromLoad(page, '.collection')
    await page.goto('/#/collection')
    await expect(page.locator('[data-flip="new"]')).toHaveCount(1)
    await page.waitForTimeout(200)
    expect(moving(await recorded(page))).toEqual([])
  })

  test.describe('RPG', () => {
    test.use({ storageState: { cookies: [], origins: [] } })

    test('level-up: final at once; shop: no spring, no coins, no drop', async ({ page }) => {
      await seed(page, nearLevel8())
      await recordFromLoad(page, 'body')
      await solveFirstRoom(page)
      const lu = page.getByTestId('levelup')
      await expect(lu).toHaveAttribute('data-phase', 'final')
      expect(await page.getByTestId('levelup-sparks').count()).toBe(0)
      await expect(lu).toContainText('+40')
      await page.keyboard.press('Escape')
      await page.goto('/#/tower')
      await page.evaluate(() => {
        const w = window as unknown as { __tx: string[] }
        w.__tx = []
        const t0 = performance.now()
        const tick = () => { const el = document.querySelector<HTMLElement>('[data-testid="shop"]'); if (el) w.__tx.push(el.style.transform); if (performance.now() - t0 < 1500) requestAnimationFrame(tick) }
        tick()
      })
      await recordNow(page, 'body')
      await page.locator('[data-slot="sig4"]').click()
      const shop = page.getByTestId('shop')
      await shop.getByRole('button', { name: /קנייה: גלובוס/ }).click()
      await expect(shop.getByRole('button', { name: /הורדה: גלובוס/ })).toBeVisible()
      await page.waitForTimeout(200)
      expect(await page.evaluate(() => (window as unknown as { __tx: string[] }).__tx.filter(t => /translateX\(-?[1-9]/.test(t)))).toEqual([])
      await expect(page.getByTestId('coin-burst')).toHaveCount(0)
      expect(moving(await recorded(page)).filter(r => !/rpg-animate|rpg-art|companion|rpg-levelup-rays/.test(r.id))).toEqual([])
      await page.goto('/#/profile')
      await expect(page.getByTestId('profile-xp-bar').locator('.grow-fill')).toHaveAttribute('style', /scaleX/)
    })
  })
})

// ---------------------------------------------------------------------------------------------- dev (StrictMode)

// The suite runs the production build; React StrictMode (mount, simulated unmount, mount) only runs in dev.
// These check the pieces that keep refs or storage across effects (MOTION.md, "StrictMode") on `npx vite`.
test.describe('dev + StrictMode', () => {
  test.describe.configure({ mode: 'serial' })
  test.use({ storageState: { cookies: [], origins: [] } })
  const port = Number(process.env.E2E_PORT ?? 4173) + 3
  const base = `http://localhost:${port}`
  let server: ChildProcess | undefined
  test.beforeAll(async () => {
    test.setTimeout(90_000)
    server = spawn('npx', ['vite', '--port', String(port), '--strictPort'], {
      env: { ...nodeProcess.env, VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '', VITE_E2E_FAKE: '' } as never, stdio: 'ignore', detached: true,
    })
    for (let i = 0; i < 120; i++) {
      try { if ((await fetch(base)).ok) return } catch { /* not up yet */ }
      await new Promise(r => setTimeout(r, 500))
    }
    throw new Error('the vite dev server did not start')
  })
  // Vite optimizes dependencies on the first visits and then reloads the page, which would replay the seeded
  // state mid-test: visit every screen once first, until nothing reloads any more
  test.beforeAll(async ({ browser }) => {
    test.setTimeout(120_000)
    const p = await browser.newPage()
    for (const h of ['#/', '#/world/switching', '#/room/sw-1-r1', '#/tower', '#/profile', '#/room/sw-1-r1']) {
      await p.goto(`${base}/${h}`)
      await p.waitForLoadState('networkidle')
      await p.waitForTimeout(1500)
    }
    await p.close()
  })
  test.afterAll(() => { if (server?.pid) { try { nodeProcess.kill(-server.pid) } catch { server.kill() } } })

  test('unlock once, level-up burst and skip, no duplicate toast, equip drop-in, bars at their value', async ({ page }) => {
    test.setTimeout(60_000)
    await seed(page, { ...nearLevel8(), rooms: Object.fromEntries(switchingWorld.stages[0].rooms.map(r => [r.id, { solved: true, optimal: false, noHints: false }])) })
    await seedUi(page, { 'lq-ui:seen-unlocks': JSON.stringify(['stage:sw-1-numbers']) })
    await recordFromLoad(page, 'body')
    await page.goto(`${base}/#/world/switching`)
    await expect(page.getByTestId('stage-sw-2-arith')).toHaveAttribute('data-unlock', 'fresh', { timeout: 30_000 })
    await expect.poll(async () => moving(await recorded(page)).map(r => r.id)).toContain('unlock-ring')
    await page.getByTestId('stage-sw-2-arith').click()
    await expect(page.getByTestId('rooms')).toBeVisible()
    await page.goBack()
    await expect(page.getByTestId('stage-sw-2-arith')).toBeVisible()
    await expect(page.locator('[data-unlock="fresh"]')).toHaveCount(0)
    // a solve that levels up (sw-1-r1 again, now with its stars)
    await page.goto(`${base}/#/room/sw-1-r1`)
    await page.getByTestId('number-input').fill('10110101')
    await page.getByRole('button', { name: 'בדוק' }).click()
    const lu = page.getByTestId('levelup')
    await expect(lu).toHaveAttribute('data-phase', 'playing', { timeout: 10_000 })
    await lu.getByRole('heading').click()
    await expect(lu).toHaveAttribute('data-phase', 'final')
    await page.keyboard.press('Escape')
    expect(await page.getByTestId('rpg-toast').count()).toBe(0)
    // tower: the bought item drops in once
    await page.goto(`${base}/#/tower`)
    await expect(page.locator('svg.rpg-tower')).toBeVisible({ timeout: 30_000 })
    await page.locator('[data-slot="sig4"]').click()
    await recordNow(page, 'body')
    await page.getByTestId('shop').getByRole('button', { name: /קנייה: גלובוס/ }).click()
    await expect.poll(async () => (await recorded(page)).filter(r => r.id === 'rpg-drop').length).toBe(1)
    await expect(page.getByTestId('coin-burst')).toBeAttached()
    await page.keyboard.press('Escape')
    // profile: the bar rests at its value after StrictMode's double mount
    await page.goto(`${base}/#/profile`)
    const fill = page.getByTestId('profile-xp-bar').locator('.grow-fill')
    await expect(fill).toHaveAttribute('style', /scaleX\(0\.\d+\)/, { timeout: 30_000 })
    await expect.poll(() => fill.evaluate(el => getComputedStyle(el).transform)).not.toBe('matrix(0, 0, 0, 1, 0, 0)')
  })
})

// ---------------------------------------------------------------------------------------------- frames (on demand)

// SHOTS=1 npx playwright test motion-t2.spec.ts -g frames  (writes to the main checkout's .superpowers folder)
test.describe('frames', () => {
  test.skip(!process.env.SHOTS, 'screenshots on demand only')
  test.use({ storageState: { cookies: [], origins: [] } })
  const dir = process.env.SHOTS_DIR ?? resolve(process.cwd(), '../../.superpowers/sdd/2026-11-29-motion')
  const strip = async (page: Page, name: string, gaps: number[], el?: () => ReturnType<Page['locator']>) => {
    for (const [i, t] of gaps.entries()) {
      await page.waitForTimeout(t)
      const path = `${dir}/task-2-${name}-f${i + 1}.png`
      if (el) await el().screenshot({ path }); else await page.screenshot({ path })
    }
  }
  for (const width of [1280, 400]) {
    test(`game-feel frames at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 860 })
      await seed(page, { ...nearLevel8(), knowledge: ['sw-1-c1', 'sw-1-c2', 'sw-1-c3'], rooms: Object.fromEntries(switchingWorld.stages[0].rooms.map(r => [r.id, { solved: true, optimal: false, noHints: false }])) })
      await seedUi(page, { 'lq-ui:seen-unlocks': JSON.stringify(['stage:sw-1-numbers']), 'lq-ui:class-picker-skipped': '1', 'lq-ui:kcards-seen': '[]' })
      await page.goto('/#/collection')
      await page.locator('a.brand').click()
      await strip(page, `map-${width}`, [40, 90, 120, 400])
      await page.locator('a.world-card').first().click()
      await strip(page, `unlock-${width}`, [200, 150, 150, 500])
      await page.goto(RUN.replace('sw-4-minimize', 'sw-1-numbers'))
      const d = startRun(buildDeck(switchingWorld, 'sw-1-numbers', await readSave(page))!, mulberry32(1)).deck
      await playCard(page, d[0], true)
      await strip(page, `run-${width}`, [30, 80, 120, 500], () => page.locator('.run'))
      await page.goto('/#/collection')
      await strip(page, `flip-${width}`, [60, 90, 120, 400])
      await solveFirstRoom(page)
      await strip(page, `levelup-${width}`, [80, 200, 250, 700])
      await page.keyboard.press('Escape')
      await page.goto('/#/tower')
      await expect(page.locator('svg.rpg-tower')).toBeVisible()
      await page.locator('[data-slot="sig4"]').click()
      await strip(page, `drawer-${width}`, [30, 60, 90, 300])
      await page.getByTestId('shop').getByRole('button', { name: /קנייה: גלובוס/ }).click()
      await strip(page, `buy-${width}`, [40, 120, 160, 400])
      await page.keyboard.press('Escape')
      await page.goto('/#/profile')
      await strip(page, `profile-${width}`, [60, 120, 160, 400])
    })
  }
})
