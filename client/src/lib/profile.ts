const KEY = 'interpreter-sim-profile'
const PKEY = 'interpreter-sim-protocol-on'
export interface Profile { name: string; id: string }

export function getProfile(): Profile {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Profile>; return { name: v.name ?? '', id: v.id ?? '' } } catch { return { name: '', id: '' } }
}
export function setProfile(p: Profile) {
  try { localStorage.setItem(KEY, JSON.stringify({ name: p.name.trim(), id: p.id.trim() })) } catch { /* ignore */ }
}
/** Scripts are on by default; the choice is remembered. */
export function getProtocolOn(): boolean {
  try { return localStorage.getItem(PKEY) !== 'off' } catch { return true }
}
export function setProtocolOn(on: boolean) {
  try { localStorage.setItem(PKEY, on ? 'on' : 'off') } catch { /* ignore */ }
}
