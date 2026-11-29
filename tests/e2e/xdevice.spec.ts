import { test, expect, type Browser, type BrowserContext, type Page } from '@playwright/test'
import { emptySave, type SaveData } from '../../src/game/progress'
import { withLessonsDone } from './helpers'

// Two browser profiles (devices) share ONE fake server, held here in Node and reached through exposeBinding. It is
// injected as window.__LQ_FAKE_SUPABASE__, which the VITE_E2E_FAKE=1 build honours. (The bundled e2e fake keeps its
// "server" in each context's own localStorage, so it cannot model two devices.)
type Row = { data: SaveData; rev: number }
const server = new Map<string, Row>()
const deleted = new Set<string>()

async function device(browser: Browser, opts: { rpgPopups?: boolean } = {}): Promise<{ ctx: BrowserContext; page: Page }> {
  const ctx = await browser.newContext()
  // the config's storageState turns the RPG dialogs off; a test about them turns them back on
  if (opts.rpgPopups) await ctx.addInitScript(() => localStorage.removeItem('lq-ui:rpg-popups'))
  await ctx.exposeBinding('__lqsrv', (_src, op: string, a: any) => {
    const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v))
    if (op === 'select') { const r = server.get(a.id); return { data: r ? clone(r) : null, error: null } }
    if (op === 'upsert') {
      if (deleted.has(a.row.user_id)) return { error: { message: 'fk violation', code: '23503' } }
      if (!(a.ignore && server.has(a.row.user_id))) server.set(a.row.user_id, { data: clone(a.row.data), rev: a.row.rev })
      return { error: null }
    }
    if (op === 'update') {
      const r = server.get(a.id)
      if (!r || r.rev !== a.rev) return { data: [], error: null }
      server.set(a.id, { data: clone(a.values.data), rev: a.values.rev })
      return { data: [{ rev: a.values.rev }], error: null }
    }
    if (op === 'delete') { server.delete(a.id); deleted.add(a.id); return { error: null } }
    throw new Error(op)
  })
  await ctx.addInitScript(() => {
    const S = 'sb-fake-auth-token'
    const call = (op: string, a: unknown) => (window as any).__lqsrv(op, a)
    const ls = new Set<(e: string, s: unknown) => void>()
    const read = () => { try { return JSON.parse(localStorage.getItem(S) ?? 'null') } catch { return null } }
    ;(globalThis as any).__LQ_FAKE_SUPABASE__ = {
      auth: {
        getSession: async () => ({ data: { session: read() } }),
        onAuthStateChange(cb: any) { ls.add(cb); return { data: { subscription: { unsubscribe: () => ls.delete(cb) } } } },
        async signInWithOAuth({ options }: any) { location.assign(`${options.redirectTo}?code=fake-${localStorage.getItem('lq-fake:next-user') || 'u1'}`); return { error: null } },
        async exchangeCodeForSession(code: string) {
          const id = code.slice(5)
          const s = { user: { id, email: `${id}@example.com`, user_metadata: { full_name: `משתמש ${id}` } } }
          localStorage.setItem(S, JSON.stringify(s)); ls.forEach(cb => cb('SIGNED_IN', s)); return { error: null }
        },
        async signOut() { localStorage.removeItem(S); ls.forEach(cb => cb('SIGNED_OUT', null)); return { error: null } },
      },
      from: () => ({
        select: () => ({ eq: (_c: string, id: string) => ({ maybeSingle: () => call('select', { id }) }) }),
        upsert: (row: unknown, o: any) => call('upsert', { row, ignore: o.ignoreDuplicates }),
        update: (values: unknown) => ({ eq: (_c: string, id: string) => ({ eq: (_r: string, rev: number) => ({ select: () => call('update', { id, rev, values }) }) }) }),
      }),
      functions: { invoke: async () => { const s = read(); if (!s) return { error: { message: 'no session' } }; return call('delete', { id: s.user.id }) } },
    }
  })
  return { ctx, page: await ctx.newPage() }
}

const readKey = (page: Page, key: string) => page.evaluate(k => { const r = localStorage.getItem(k); return r ? JSON.parse(r) as SaveData : null }, key)
const solved = (s: SaveData | null | undefined) => Object.entries(s?.rooms ?? {}).filter(([, r]) => r.solved).map(([id]) => id).sort()
const badge = (p: Page) => p.getByTestId('sync-badge')
async function signIn(page: Page, id = 'u1') {
  await page.evaluate(u => localStorage.setItem('lq-fake:next-user', u), id)
  await page.getByRole('button', { name: 'התחברות עם Google' }).first().click()
  await expect(page.getByLabel(/^החשבון של/)).toBeVisible()
}
async function solveFirstRoom(page: Page) {
  await page.goto('/#/room/sw-1-r1')
  await page.getByTestId('number-input').fill('10110101')
  await page.getByRole('button', { name: 'בדוק' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'נכון!' })).toBeVisible()
}
const focus = (p: Page) => p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))

test('guest -> attach -> second device -> reset -> sign-out -> delete', async ({ browser }) => {
  test.setTimeout(120_000)
  server.clear(); deleted.clear()
  // ---- Device A: a guest with progress (lessons, a lab room with help, a run best)
  const A = await device(browser)
  const guest: SaveData = { ...withLessonsDone(emptySave()), bestRun: { 'sw-1': 7 }, helped: { 'sw-1-r2': true },
    rooms: { 'sw-1-r2': { solved: true, optimal: true, noHints: false } }, savedAt: 1000 }
  await A.page.addInitScript(([k, s]) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem(k, s); sessionStorage.setItem('seeded', '1') } }, ['logic-quest-save', JSON.stringify(guest)] as const)
  await A.page.goto('/#/')
  const guestOpen = (await readKey(A.page, 'logic-quest-save'))!.openStages
  await signIn(A.page)
  // 1. attach dialog
  const dlg = A.page.getByRole('dialog', { name: 'לצרף את ההתקדמות מהמכשיר הזה לחשבון?' })
  await expect(dlg).toBeVisible()
  await dlg.getByRole('button', { name: 'צרף', exact: true }).click()
  await expect(badge(A.page)).toHaveAttribute('data-status', 'synced')
  // 2. guest progress synced
  await expect.poll(() => solved(server.get('u1')?.data)).toEqual(['sw-1-r2'])
  const s1 = server.get('u1')!.data
  expect(s1.bestRun).toEqual({ 'sw-1': 7 })
  expect(s1.helped).toEqual({ 'sw-1-r2': true })
  expect(s1.openStages).toEqual(expect.arrayContaining(guestOpen))
  expect(Object.keys(s1.lessons).length).toBe(Object.keys(guest.lessons).length)
  await solveFirstRoom(A.page)
  await expect.poll(() => solved(server.get('u1')?.data), { timeout: 10_000 }).toEqual(['sw-1-r1', 'sw-1-r2'])

  // 3. Device B (no guest progress) signs in and sees it
  const B = await device(browser)
  await B.page.goto('/#/')
  await signIn(B.page)
  await expect(badge(B.page)).toHaveAttribute('data-status', 'synced')
  await expect(B.page.getByRole('dialog')).toHaveCount(0)
  const b1 = await readKey(B.page, 'logic-quest-save:u1')
  expect(solved(b1)).toEqual(['sw-1-r1', 'sw-1-r2'])
  expect(b1!.bestRun).toEqual({ 'sw-1': 7 })
  expect(b1!.helped).toEqual({ 'sw-1-r2': true })
  expect(b1!.openStages).toEqual(expect.arrayContaining(guestOpen))

  // 4. reset on B reaches A
  B.page.once('dialog', d => d.accept())
  await B.page.getByRole('button', { name: 'שמירה' }).click()
  await B.page.getByRole('button', { name: 'איפוס' }).click()
  await expect.poll(() => server.get('u1')?.data.resetGen ?? 0).toBeGreaterThan(0)
  expect(solved(server.get('u1')!.data)).toEqual([])
  await B.page.keyboard.press('Escape')
  await focus(A.page)
  await expect.poll(async () => solved(await readKey(A.page, 'logic-quest-save:u1'))).toEqual([])
  await expect(badge(A.page)).toHaveAttribute('data-status', 'synced')
  const aAfter = await readKey(A.page, 'logic-quest-save:u1')
  expect(aAfter!.openStages).toEqual([])
  expect(Object.keys(aAfter!.lessons)).toEqual([])
  expect(aAfter!.bestRun).toEqual({})
  expect(server.get('u1')!.data.resetGen).toBe(aAfter!.resetGen)

  // 5. sign-out on A: A's guest sees the guest's own save; B unaffected
  await A.page.getByLabel(/^החשבון של/).click()
  await A.page.getByRole('button', { name: 'התנתקות' }).click()
  await expect(A.page.getByRole('button', { name: 'התחברות עם Google' }).first()).toBeVisible()
  expect(solved(await readKey(A.page, 'logic-quest-save'))).toEqual(['sw-1-r2'])
  await focus(B.page)
  await expect(badge(B.page)).toHaveAttribute('data-status', 'synced')
  // A signs back in: the attach answer is remembered
  await signIn(A.page)
  await expect(badge(A.page)).toHaveAttribute('data-status', 'synced')
  await expect(A.page.getByRole('dialog')).toHaveCount(0)

  // 6. delete the account on B
  await B.page.getByLabel(/^החשבון של/).click()
  await B.page.getByRole('button', { name: 'מחיקת חשבון' }).click()
  const del = B.page.getByRole('dialog', { name: 'מחיקת חשבון' })
  await del.getByRole('textbox', { name: /מחק/ }).fill('מחק')
  await del.getByRole('button', { name: 'מחיקה לצמיתות' }).click()
  await expect(B.page.getByRole('button', { name: 'התחברות עם Google' }).first()).toBeVisible()
  expect(server.has('u1')).toBe(false)
  expect(await readKey(B.page, 'logic-quest-save:u1')).toBeNull()
  // A still holds a session for the deleted account: its next sync fails (the row can't be created), and A drops back
  // to guest mode with a message instead of showing a warning forever. Its own local copy stays on the device.
  await focus(A.page)
  await expect(A.page.getByRole('button', { name: 'התחברות עם Google' }).first()).toBeVisible()
  await expect(A.page.getByText('החשבון כבר לא זמין')).toBeVisible()
  await expect(A.page.getByLabel(/^החשבון של/)).toHaveCount(0)
  await A.ctx.close(); await B.ctx.close()
})

test('RPG: a purchase on one device appears on the other, with no toast or dialog storm on sync', async ({ browser }) => {
  test.setTimeout(90_000)
  server.clear(); deleted.clear()
  const A = await device(browser, { rpgPopups: true })
  const rich: SaveData = { ...withLessonsDone(emptySave()), bestRun: { 'sw-1-numbers': 4000, 'sw-2-arith': 4000 }, savedAt: 1000 }
  await A.page.addInitScript(([k, s]) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem(k, s); sessionStorage.setItem('seeded', '1') } }, ['logic-quest-save', JSON.stringify(rich)] as const)
  await A.page.goto('/#/collection')
  await A.page.getByTestId('welcome').getByRole('button', { name: 'סגירה' }).click()
  await signIn(A.page)
  await A.page.getByRole('dialog', { name: 'לצרף את ההתקדמות מהמכשיר הזה לחשבון?' }).getByRole('button', { name: 'צרף', exact: true }).click()
  await expect(badge(A.page)).toHaveAttribute('data-status', 'synced')
  await expect(A.page.getByTestId('rpg-toast')).toHaveCount(0) // attaching is not an achievement
  await expect(A.page.getByTestId('levelup')).toHaveCount(0)
  await A.page.goto('/#/tower')
  await A.page.getByTestId('open-shop').click()
  await A.page.getByTestId('shop').getByRole('button', { name: /קנייה: טלסקופ/ }).click()
  await A.page.keyboard.press('Escape')
  await expect.poll(() => server.get('u1')?.data.rpg?.purchases.map(p => p.itemId) ?? []).toEqual(['theorist.telescope'])
  const balanceA = await A.page.getByTestId('tower-balance').textContent()

  const B = await device(browser, { rpgPopups: true })
  await B.page.goto('/#/collection')
  await signIn(B.page)
  await expect(badge(B.page)).toHaveAttribute('data-status', 'synced')
  await B.page.goto('/#/tower')
  await expect(B.page.locator('[data-slot="sig6"][data-item="theorist.telescope"]')).toHaveCount(1)
  await expect(B.page.getByTestId('tower-balance')).toHaveText(balanceA!)
  await B.page.waitForTimeout(500)
  await expect(B.page.getByTestId('rpg-toast')).toHaveCount(0)
  await expect(B.page.getByTestId('levelup')).toHaveCount(0)
  await expect(B.page.getByTestId('welcome')).toHaveCount(0)
  await A.ctx.close(); await B.ctx.close()
})
