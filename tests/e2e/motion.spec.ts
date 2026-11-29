import { test, expect, type Page } from '@playwright/test'
import { lessonsForStage } from '../../src/content/lessons/catalog'
import { seed, unlockedSave } from './helpers'

// The motion language's own checks (plan, Task 1): page transitions, the room-solved celebration and the
// GateToy signal pulse. Each one: the motion runs, reduced motion shows the final state with no transform
// motion, and input during the animation still works.

declare const process: { env: Record<string, string | undefined> }

const [gates] = lessonsForStage('sw-3-boolean')
const gateStep = `/#/lesson/${gates.id}/and-play`
const ROOM = 'sw-1-r1' // a number room: type 10110101, check

/** The running Web Animations on the elements matching `sel` (and below), with their keyframes. */
const runningAnims = (page: Page, sel: string, subtree = true) => page.evaluate(([s, sub]) => Array.from(document.querySelectorAll(s as string)).flatMap(el =>
  el.getAnimations({ subtree: sub as boolean }).filter(a => a.playState === 'running').map(a => ({
    frames: (a.effect as KeyframeEffect).getKeyframes().map(k => ({ transform: k.transform as string | undefined, opacity: k.opacity as number | undefined })),
  }))), [sel, subtree] as const)

/** Whether any running animation under `sel` moves (has a keyframe transform that is not the identity). */
const moves = (anims: { frames: { transform?: string }[] }[]) =>
  anims.some(a => a.frames.some(f => f.transform && !/^(none|translateX\(0(px)?\)|translate\(0(px)?, 0(px)?\) scale\(1\)|scale\(1\))$/.test(f.transform)))

/**
 * Records, in a rAF loop started before the navigation, the first keyframe transform of every page
 * transition that runs (robust to load: nothing has to be caught inside the 320ms window from the test side).
 */
const recordPageAnims = (page: Page) => page.evaluate(() => {
  const w = window as unknown as { __pageAnims: (string | null)[]; __pageGen: number }
  const gen = w.__pageGen = (w.__pageGen ?? 0) + 1
  w.__pageAnims = []
  const seen = new WeakSet<Animation>(Array.from(document.querySelectorAll('[data-motion="page"]')).flatMap(el => el.getAnimations()))
  const t0 = performance.now()
  const tick = () => {
    if (w.__pageGen !== gen) return // a newer recorder took over
    for (const el of document.querySelectorAll('[data-motion="page"]')) for (const a of el.getAnimations()) {
      if (seen.has(a)) continue
      seen.add(a)
      w.__pageAnims.push(((a.effect as KeyframeEffect).getKeyframes()[0]?.transform as string | undefined) ?? null)
    }
    if (performance.now() - t0 < 4000) requestAnimationFrame(tick)
  }
  tick()
})
const pageAnims = (page: Page) => page.evaluate(() => (window as unknown as { __pageAnims: (string | null)[] }).__pageAnims)

async function solveRoom(page: Page) {
  await page.getByTestId('number-input').fill('10110101')
  await page.getByRole('button', { name: 'בדוק' }).click()
}

test.describe('page transitions', () => {
  test('forward slides in from the right (toward the left, RTL); back from the left; no horizontal scroll', async ({ page }) => {
    await page.setViewportSize({ width: 400, height: 800 })
    await seed(page, unlockedSave())
    await page.goto('/#/')
    await expect(page.locator('[data-motion="page"]')).toHaveAttribute('data-direction', '0') // first load: no transition
    await recordPageAnims(page)
    await page.locator('a.world-card').first().click()
    await expect(page.locator('[data-motion="page"]')).toHaveAttribute('data-direction', '1')
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
    await expect.poll(() => pageAnims(page)).toEqual(['translateX(24px)'])
    await expect.poll(() => runningAnims(page, '[data-motion="page"]', false).then(a => a.length)).toBe(0)
    await recordPageAnims(page)
    await page.goBack()
    await expect(page.locator('[data-motion="page"]')).toHaveAttribute('data-direction', '-1')
    await expect.poll(() => pageAnims(page)).toEqual(['translateX(-24px)'])
    // the transition leaves nothing behind
    await expect.poll(() => runningAnims(page, '[data-motion="page"]', false).then(a => a.length)).toBe(0)
    await expect(page.locator('[data-motion="page"]')).not.toHaveAttribute('style', /transform/)
  })

  test('the new screen takes clicks while it slides in', async ({ page }) => {
    await seed(page, unlockedSave())
    await page.goto('/#/')
    await page.locator('a.world-card').first().click()
    await page.locator('a.stage-node').first().click() // mid-transition
    await expect(page).toHaveURL(/#\/world\/[^/]+\/stage\//)
  })

  test.describe('reduced motion', () => {
    test.use({ reducedMotion: 'reduce' })
    test('an opacity fade only, never a slide', async ({ page }) => {
      await seed(page, unlockedSave())
      await page.goto('/#/')
      await recordPageAnims(page)
      await page.locator('a.world-card').first().click()
      await expect(page.locator('[data-motion="page"]')).toHaveAttribute('data-direction', '1')
      // a fade ran (opacity only: its keyframes carry no transform)
      await expect.poll(() => pageAnims(page)).toEqual([null])
    })
  })
})

test.describe('room-solved celebration', () => {
  test.beforeEach(async ({ page }) => { await seed(page, unlockedSave([ROOM])) })

  test('stars pop in order, the gains count and fly to the header, all within 1.6s; saved at once', async ({ page }) => {
    await page.goto(`/#/room/${ROOM}`)
    const coins0 = Number(await page.getByTestId('rpg-coins').textContent())
    await solveRoom(page)
    const cele = page.getByTestId('solve-celebration')
    await expect(cele).toHaveAttribute('data-phase', 'playing')
    // the stars are animating (Web Animations with a scale)
    const stars = await runningAnims(page, '[data-testid="solve-star"]')
    expect(stars.length).toBeGreaterThan(0)
    expect(moves(stars)).toBe(true)
    // saved and graded at once: the result is in storage and the label is final while the stars still pop
    await expect(page.getByTestId('result-stars')).toHaveAttribute('aria-label', '3 מתוך 3 כוכבים')
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('logic-quest-save')!).rooms['sw-1-r1'])
    expect(saved.solved).toBe(true)
    const gain = Number(await cele.getAttribute('data-gain-coins'))
    expect(gain).toBeGreaterThan(0)
    // the header still shows the old coins while the gain is in the air, and the real ones in its label
    await expect(page.getByTestId('rpg-coins')).toHaveText(String(coins0))
    await expect(page.getByTestId('rpg-bar')).toHaveAttribute('aria-label', new RegExp(`${coins0 + gain} מטבעות`))
    await expect(page.getByTestId('fly-ghost').first()).toBeAttached({ timeout: 1600 })
    await expect(page.getByTestId('rpg-coins')).toHaveText(String(coins0 + gain), { timeout: 1600 })
    await expect(page.getByTestId('fly-ghost')).toHaveCount(0)
    await expect(cele).toHaveAttribute('data-phase', 'done', { timeout: 1000 })
  })

  test('a click skips to the final state and still does what it was aimed at', async ({ page }) => {
    await page.goto(`/#/room/${ROOM}`)
    const coins0 = Number(await page.getByTestId('rpg-coins').textContent())
    await solveRoom(page)
    const cele = page.getByTestId('solve-celebration')
    await expect(cele).toHaveAttribute('data-phase', 'playing')
    const gain = Number(await cele.getAttribute('data-gain-coins'))
    // the "next room" link works mid-celebration
    await page.getByTestId('next-room').click()
    await expect(page).toHaveURL(/#\/room\/sw-1-r2/)
    await expect(page.getByTestId('rpg-coins')).toHaveText(String(coins0 + gain))
  })

  test('a key during the flight lands everything at once: no second flight', async ({ page }) => {
    await page.goto(`/#/room/${ROOM}`)
    const coins0 = Number(await page.getByTestId('rpg-coins').textContent())
    await solveRoom(page)
    const cele = page.getByTestId('solve-celebration')
    const gain = Number(await cele.getAttribute('data-gain-coins'))
    await expect(page.getByTestId('fly-ghost').first()).toBeAttached({ timeout: 1600 })
    await page.keyboard.press('Shift')
    await expect(cele).toHaveAttribute('data-phase', 'final')
    // not a retrying assertion: a re-launched flight would be in the air for ~400ms right now
    expect(await page.getByTestId('fly-ghost').count()).toBe(0)
    await expect(page.getByTestId('rpg-coins')).toHaveText(String(coins0 + gain))
  })

  test('a key skips to the final state at once', async ({ page }) => {
    await page.goto(`/#/room/${ROOM}`)
    await solveRoom(page)
    const cele = page.getByTestId('solve-celebration')
    await expect(cele).toHaveAttribute('data-phase', 'playing')
    await page.keyboard.press('Shift')
    await expect(cele).toHaveAttribute('data-phase', 'final')
    expect(await runningAnims(page, '[data-testid="solve-star"]')).toHaveLength(0)
    await expect(page.getByTestId('solve-gain-xp')).toContainText(`+${await cele.getAttribute('data-gain-xp')}`)
  })

  test.describe('reduced motion', () => {
    test.use({ reducedMotion: 'reduce' })
    test('final state at once, nothing moves or flies, the header is already counted', async ({ page }) => {
      await page.goto(`/#/room/${ROOM}`)
      const coins0 = Number(await page.getByTestId('rpg-coins').textContent())
      await solveRoom(page)
      const cele = page.getByTestId('solve-celebration')
      await expect(cele).toHaveAttribute('data-phase', 'final')
      const gain = Number(await cele.getAttribute('data-gain-coins'))
      expect(moves(await runningAnims(page, '.solve-cele'))).toBe(false)
      await expect(page.getByTestId('rpg-coins')).toHaveText(String(coins0 + gain))
      await expect(page.getByTestId('solve-gain-coins')).toContainText(`+${gain}`)
      await expect(page.getByTestId('fly-ghost')).toHaveCount(0)
    })
  })
})

test.describe('GateToy signal pulse', () => {
  test.beforeEach(async ({ page }) => { await seed(page, unlockedSave()) })

  test('a toggle: the logic is instant, the pulse runs inputs → output, then the lamp lights', async ({ page }) => {
    await page.goto(gateStep)
    const toy = page.getByTestId('gate-toy')
    await page.getByTestId('gate-switch-A').click()
    await page.getByTestId('gate-switch-B').click()
    // logic first: the label and the table know at once
    await expect(page.getByTestId('gt-lamp')).toHaveAttribute('aria-label', 'נורה: 1')
    await expect(toy).toHaveAttribute('data-out', '1')
    await expect(page.getByTestId('gt-row-3').locator('.gt-out')).toHaveText('1')
    // the picture follows: a head travels the B wire, then the output wire, and the lamp lights after
    const order = await page.evaluate(() => new Promise<string[]>(res => {
      const seen: string[] = []
      const t0 = performance.now()
      const tick = () => {
        const toy = document.querySelector('[data-testid="gate-toy"]')!
        for (const id of ['gt-pulse-in-B', 'gt-pulse-out']) {
          const head = toy.querySelector(`[data-testid="${id}"] [data-testid="sig-head"]`)
          const o = head ? Number(getComputedStyle(head).opacity) : 0
          if (o > 0.5 && !seen.includes(id)) seen.push(id)
        }
        if (toy.getAttribute('data-lamp') === '1' && !seen.includes('lamp')) seen.push('lamp')
        if (performance.now() - t0 < 1500 && !seen.includes('lamp')) requestAnimationFrame(tick)
        else res(seen)
      }
      tick()
    }))
    expect(order).toEqual(['gt-pulse-in-B', 'gt-pulse-out', 'lamp'])
  })

  test('rapid toggles retarget: no queue, the picture settles on the last state', async ({ page }) => {
    await page.goto(gateStep)
    const toy = page.getByTestId('gate-toy')
    const a = page.getByTestId('gate-switch-A')
    await page.getByTestId('gate-switch-B').click()
    for (let i = 0; i < 5; i++) await a.click({ delay: 0 })
    // 5 flips of A from 0: A = 1, B = 1, so the lamp's logic is 1 at once
    await expect(a).toHaveAttribute('aria-checked', 'true')
    await expect(page.getByTestId('gt-lamp')).toHaveAttribute('aria-label', 'נורה: 1')
    await expect(toy).toHaveAttribute('data-run', '6')
    // the last pulse ends well inside the explanation budget (it runs at double speed after an interrupt)
    await expect(toy).toHaveAttribute('data-lamp', '1', { timeout: 900 })
    await expect(page.locator('[data-testid="sig-head"]')).toHaveCount(2) // only the last run's heads exist
  })

  test.describe('reduced motion', () => {
    test.use({ reducedMotion: 'reduce' })
    test('the lamp shows the new value at once, no pulse heads', async ({ page }) => {
      await page.goto(gateStep)
      await page.getByTestId('gate-switch-A').click()
      await page.getByTestId('gate-switch-B').click()
      await expect(page.getByTestId('gate-toy')).toHaveAttribute('data-lamp', '1')
      expect(await page.locator('[data-testid="sig-head"]').count()).toBe(0)
    })
  })
})

// Frame strips for review (not part of the normal run): SHOTS=1 npm run e2e -- motion.spec.ts -g "frames"
test.describe('frames', () => {
  test.skip(!process.env.SHOTS, 'screenshots on demand only')
  const dir = '.superpowers/sdd/2026-11-29-motion'
  for (const width of [1280, 400]) {
    test(`celebration and pulse frames at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 860 })
      await seed(page, unlockedSave([ROOM]))
      await page.goto(`/#/room/${ROOM}`)
      await solveRoom(page)
      for (const [i, t] of [80, 420, 520, 520].entries()) {
        await page.waitForTimeout(t)
        await page.screenshot({ path: `${dir}/task-1-celebration-${width}-f${i + 1}.png` })
      }
      await page.waitForTimeout(600)
      await page.screenshot({ path: `${dir}/task-1-celebration-${width}-final.png` })
      await page.goto(gateStep)
      await page.getByTestId('gate-switch-A').click()
      await page.waitForTimeout(700)
      await page.getByTestId('gate-switch-B').click()
      const toy = page.getByTestId('gate-toy')
      for (const [i, t] of [60, 200, 200, 300].entries()) {
        await page.waitForTimeout(t)
        await toy.screenshot({ path: `${dir}/task-1-gatetoy-${width}-f${i + 1}.png` })
      }
    })
  }
})
