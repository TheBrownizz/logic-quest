import { test, expect, type Page } from '@playwright/test'
import { spawn, type ChildProcess } from 'node:child_process'
import { SAVE_KEY, unlockedSave } from './helpers'

// The rest of the suite runs the production build, where React's StrictMode does nothing. The agents build
// in dev, where StrictMode mounts every component twice (mount, simulated unmount, mount): a ref that is
// set "for good" in a cleanup breaks there and nowhere else (review C1: FlyTo never flew, the header hold was
// never released). This spec runs the celebration against the Vite dev server, StrictMode included.

import process from 'node:process'
const port = Number(process.env.E2E_PORT_DEV ?? Number(process.env.E2E_PORT ?? 4173) + 2)
const base = `http://localhost:${port}`
const ROOM = 'sw-1-r1'
let server: ChildProcess | undefined

test.describe.configure({ mode: 'serial' })

test.beforeAll(async () => {
  test.setTimeout(90_000)
  server = spawn('npx', ['vite', '--port', String(port), '--strictPort'], {
    env: { ...process.env, VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '', VITE_E2E_FAKE: '' } as never, stdio: 'ignore', detached: true,
  })
  for (let i = 0; i < 120; i++) {
    try { if ((await fetch(base)).ok) return } catch { /* not up yet */ }
    await new Promise(r => setTimeout(r, 500))
  }
  throw new Error('the vite dev server did not start')
})
test.afterAll(() => { if (server?.pid) { try { process.kill(-server.pid) } catch { server.kill() } } })

async function open(page: Page) {
  await page.addInitScript(([k, s]) => {
    if (!sessionStorage.getItem('seeded')) { localStorage.setItem(k, s); localStorage.setItem('lq-ui:rpg-popups', 'off'); sessionStorage.setItem('seeded', '1') }
  }, [SAVE_KEY, JSON.stringify(unlockedSave([ROOM]))] as const)
  await page.goto(`${base}/#/room/${ROOM}`)
  await expect(page.getByTestId('number-input')).toBeVisible({ timeout: 30_000 })
  const coins0 = Number(await page.getByTestId('rpg-coins').textContent())
  await page.getByTestId('number-input').fill('10110101')
  await page.getByRole('button', { name: 'בדוק' }).click()
  const cele = page.getByTestId('solve-celebration')
  await expect(cele).toBeVisible()
  return { coins0, gain: Number(await cele.getAttribute('data-gain-coins')), cele }
}

test('dev + StrictMode: the gains fly and the header is released', async ({ page }) => {
  const { coins0, gain, cele } = await open(page)
  expect(gain).toBeGreaterThan(0)
  await expect(page.getByTestId('fly-ghost').first()).toBeAttached({ timeout: 1600 })
  await expect(page.getByTestId('rpg-coins')).toHaveText(String(coins0 + gain), { timeout: 2000 })
  await expect(cele).toHaveAttribute('data-phase', 'done')
  await expect(page.getByTestId('fly-ghost')).toHaveCount(0)
})

test('dev + StrictMode: a skip mid-flight lands at once, no second flight', async ({ page }) => {
  const { coins0, gain, cele } = await open(page)
  await expect(page.getByTestId('fly-ghost').first()).toBeAttached({ timeout: 1600 })
  await page.keyboard.press('Shift')
  await expect(cele).toHaveAttribute('data-phase', 'final')
  expect(await page.getByTestId('fly-ghost').count()).toBe(0)
  await expect(page.getByTestId('rpg-coins')).toHaveText(String(coins0 + gain))
})
