/** Small per-browser UI conveniences (`lq-ui:*` keys). Storage may be blocked or full, so every access is guarded. */
export function uiGet(key: string): string | null {
  try { return localStorage.getItem(key) } catch { return null }
}
export function uiSet(key: string, value: string): void {
  try { localStorage.setItem(key, value) } catch { /* ignore */ }
}

export const SIGN_IN_FAILED = 'ההתחברות נכשלה, אפשר לנסות שוב'
