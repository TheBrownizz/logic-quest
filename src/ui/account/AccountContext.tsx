import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { consumePendingCode, consumePendingFailure, deleteAccount as deleteAccountOnServer, exchangeCode, hasPendingCode, hasStoredSession, SIGNED_OUT_KEY, signInWithGoogle, signOut as signOutOfBrowser, userSaveKey, withTimeout } from '../../cloud/auth'
import { isCloudConfigured, loadSupabase } from '../../cloud/client'
import { SyncEngine, type SyncStatus } from '../../cloud/sync'
import type { SupabaseLike, SupabaseSession } from '../../cloud/types'
import { mergeSaves } from '../../game/merge'
import { LocalProgressStore, hasProgress, type ProgressStore, type SaveData } from '../../game/progress'
import { SaveProvider, guestStore, useSave, useSaveInternal } from '../save'
import { AttachGuestDialog } from './AttachGuestDialog'
import { SIGN_IN_FAILED, uiGet, uiSet } from './uiStorage'

export interface AccountUser { id: string; email: string; name: string }
export type Busy = 'signin' | 'saving' | 'deleting' | null

export interface AccountApi {
  /** Accounts exist in this build (env vars or a test fake). When false, no account UI is shown. */
  supported: boolean
  user: AccountUser | null
  status: SyncStatus
  busy: Busy
  error: string | null
  /** A non-error message to show a guest (for example after signing out before everything was uploaded). */
  notice: string | null
  signIn(): Promise<void>
  /** Writes pending changes (a reset included), then signs out. */
  signOut(): Promise<void>
  deleteAccount(): Promise<void>
}

const none: AccountApi = {
  supported: false, user: null, status: 'synced', busy: null, error: null, notice: null,
  signIn: async () => {}, signOut: async () => {}, deleteAccount: async () => {},
}
const AccountContext = createContext<AccountApi>(none)
export const useAccount = (): AccountApi => useContext(AccountContext)

const toUser = (s: SupabaseSession | null): AccountUser | null => {
  if (!s) return null
  const m = s.user.user_metadata ?? {}
  return { id: s.user.id, email: s.user.email ?? '', name: m.full_name ?? m.name ?? s.user.email ?? '' }
}

const attachKey = (uid: string) => `lq-ui:attach:${uid}`
const BOOT_TIMEOUT_MS = 10000
type Boot = { client: SupabaseLike | null; session: SupabaseSession | null; error: string | null }
let bootPromise: Promise<Boot | null> | undefined
/**
 * Once per page load: finishes an OAuth return and reads the stored session, loading the library only if
 * needed. A hung network gives up after 10 s and the game continues as a guest, with an error to show.
 */
function boot(): Promise<Boot | null> {
  bootPromise ??= withTimeout((async (): Promise<Boot | null> => {
    const code = consumePendingCode()
    const failed = consumePendingFailure()
    if (!code && failed) return { client: null, session: null, error: 'oauth' } // Google sent the player back with an error
    if (!code && !hasStoredSession()) return null
    const client = await loadSupabase()
    if (!client) return null
    const error = code ? await exchangeCode(client, code) : null
    const { data } = await client.auth.getSession()
    return { client, session: data.session, error }
  })(), BOOT_TIMEOUT_MS).catch((): Boot => ({ client: null, session: null, error: 'timeout' }))
  return bootPromise
}

/** Internal: lets the sync engine's owner (inside SaveProvider) report its engine and status upwards. */
function CloudSync({ client, user, onEngine, onStatus, onReady, onGone }: {
  client: SupabaseLike; user: AccountUser; onEngine: (e: SyncEngine | null) => void; onStatus: (s: SyncStatus) => void; onReady: (r: boolean) => void; onGone: () => void
}) {
  const { store, applyRemote, subscribe, registerEngine } = useSaveInternal()
  useEffect(() => {
    const engine = new SyncEngine(client, user.id, store, applyRemote)
    registerEngine(engine); onEngine(engine)
    // Only the player's own changes are reported to the engine, never updates it applied itself.
    const offChange = subscribe(d => engine.notifyChanged(d))
    const offStatus = engine.onStatus(onStatus)
    const offReady = engine.onReady(() => onReady(true))
    const offGone = engine.onAccountGone(onGone)
    engine.start()
    return () => { offChange(); offStatus(); offReady(); offGone(); engine.stop(); registerEngine(null); onEngine(null); onReady(false) }
  }, [client, user.id, store, applyRemote, subscribe, registerEngine, onEngine, onStatus, onReady, onGone])
  return null
}

/**
 * Offers (once per guest save and user) to bring the guest's progress into the account; never merges without an
 * answer. Rendered only after the engine's first pull, so the merge starts from the server's save (a reset made
 * on another device is already applied). The answer is remembered only once the attached progress is uploaded.
 */
function AttachGate({ user, guest, getEngine }: { user: AccountUser; guest: ProgressStore; getEngine: () => SyncEngine | null }) {
  const [, update] = useSave()
  const [offer, setOffer] = useState<SaveData | null>(null)
  useEffect(() => {
    const g = guest.load()
    setOffer(hasProgress(g) && uiGet(attachKey(user.id)) !== String(g.savedAt ?? 0) ? g : null)
  }, [guest, user.id])
  if (!offer) return null
  const remember = () => uiSet(attachKey(user.id), String(offer.savedAt ?? 0))
  const attach = () => {
    // The guest save has its own reset generation; join it to the account's so the merge is not a wholesale pick.
    update(d => mergeSaves(d, { ...offer, resetGen: d.resetGen ?? 0 }), { quiet: true }) // like an import: no "+XP" toasts
    setOffer(null)
    void getEngine()?.flush().then(ok => { if (ok) remember() }) // not uploaded yet: ask again next time (merging again is harmless)
  }
  const keep = () => { remember(); setOffer(null) }
  return <AttachGuestDialog email={user.email} onAttach={attach} onKeep={keep} />
}

export function AccountProvider({ store: guest = guestStore, children }: { store?: ProgressStore; children: ReactNode }) {
  const supported = isCloudConfigured()
  const [client, setClient] = useState<SupabaseLike | null>(null)
  const [user, setUser] = useState<AccountUser | null>(null)
  const [ready, setReady] = useState(() => !supported || !(hasPendingCode() || hasStoredSession()))
  const [status, setStatus] = useState<SyncStatus>('synced')
  const [busy, setBusy] = useState<Busy>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [cloudReady, setCloudReady] = useState(false)
  const [syncRun, setSyncRun] = useState(0)
  const engine = useRef<SyncEngine | null>(null)
  const onEngine = useCallback((e: SyncEngine | null) => { engine.current = e }, [])
  const getEngine = useCallback(() => engine.current, [])

  useEffect(() => {
    if (!supported) return
    let off: (() => void) | undefined
    let live = true
    void boot().then(r => {
      if (!live) return
      if (r) {
        if (r.error) setError(SIGN_IN_FAILED)
        if (r.client) {
          setClient(r.client)
          setUser(toUser(r.session))
          const { data } = r.client.auth.onAuthStateChange((_e, s) => {
            const next = toUser(s)
            setUser(prev => (prev?.id === next?.id ? prev : next))
          })
          off = () => data.subscription.unsubscribe()
        }
      }
      setReady(true)
    })
    return () => { live = false; off?.() }
  }, [supported])

  // Another tab signed out (possibly offline, where the library can't tell us): drop back to guest mode here too.
  const signedIn = user !== null
  useEffect(() => {
    if (!signedIn) return
    const on = (e: StorageEvent) => { if (e.key === SIGNED_OUT_KEY) window.location.reload() }
    window.addEventListener('storage', on)
    return () => window.removeEventListener('storage', on)
  }, [signedIn])

  const signIn = useCallback(async () => {
    setError(null); setNotice(null); setBusy('signin')
    try {
      const c = await loadSupabase()
      if (!c) throw new Error('not configured')
      setClient(c)
      const r = await signInWithGoogle(c)
      if (r.error) throw new Error(r.error)
    } catch {
      setError(SIGN_IN_FAILED); setBusy(null)
    }
  }, [])

  const signOut = useCallback(async () => {
    if (!client) return
    setError(null); setNotice(null); setBusy('saving')
    try {
      const uploaded = (await engine.current?.flush()) ?? true // a pending reset or change is written before the account is left
      engine.current?.stop()
      await signOutOfBrowser(client) // local sign-out: works offline, never leaves the session behind
      setUser(null)
      if (!uploaded) setNotice('ההתקדמות עוד לא הועלתה; היא תועלה בפעם הבאה שתתחבר כאן')
    } catch {
      setError('ההתנתקות נכשלה, אפשר לנסות שוב')
      setSyncRun(n => n + 1) // the engine was stopped: start a new one
    } finally { setBusy(null) }
  }, [client])

  // The server says the account is gone (deleted on another device) or the session is invalid: go back to guest.
  const onGone = useCallback(() => {
    if (!client) return
    void signOutOfBrowser(client).then(() => {
      setUser(null)
      setNotice('החשבון כבר לא זמין (נמחק, או שההתחברות פגה). חזרנו למצב אורח; ההתקדמות נשארה במכשיר הזה.')
    })
  }, [client])

  const deleteAccount = useCallback(async () => {
    if (!client || !user) return
    setError(null); setBusy('deleting')
    try {
      engine.current?.stop()
      await deleteAccountOnServer(client, user.id)
      setUser(null)
    } catch (e) {
      setError('מחיקת החשבון נכשלה, לא נמחק דבר')
      setSyncRun(n => n + 1) // restart the sync engine that was stopped
      throw e
    } finally { setBusy(null) }
  }, [client, user])

  const store = useMemo(() => (user ? new LocalProgressStore({ key: userSaveKey(user.id) }) : guest), [user, guest])
  const api = useMemo<AccountApi>(() => ({ supported, user, status, busy, error, notice, signIn, signOut, deleteAccount }),
    [supported, user, status, busy, error, notice, signIn, signOut, deleteAccount])

  if (!ready) return <p className="muted" role="status" style={{ textAlign: 'center', padding: '48px 16px' }}>טוען…</p>
  return (
    <AccountContext.Provider value={api}>
      <SaveProvider key={user?.id ?? 'guest'} store={store}>
        {user && client && <CloudSync key={syncRun} client={client} user={user} onEngine={onEngine} onStatus={setStatus} onReady={setCloudReady} onGone={onGone} />}
        {user && cloudReady && <AttachGate user={user} guest={guest} getEngine={getEngine} />}
        {children}
      </SaveProvider>
    </AccountContext.Provider>
  )
}

