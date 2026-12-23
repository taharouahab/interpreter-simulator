import type { Scenario, Session } from '../types'
import { authHeaders, getDemo } from './auth'
import { loadGenerated, loadSessions, replaceGenerated, replaceSessions } from './storage'

const KEY = 'interpreter-sim-sync'
export interface SyncCreds { name: string; code: string; lastSync?: string }

export function getSync(): SyncCreds | null {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as SyncCreds | null; return v?.name && v?.code ? v : null } catch { return null }
}
export function setSync(c: SyncCreds | null) {
  try { c ? localStorage.setItem(KEY, JSON.stringify(c)) : localStorage.removeItem(KEY) } catch { /* ignore */ }
}

function mergeById<T extends { id: string; date?: string }>(a: T[], b: T[], cap: number): T[] {
  const seen = new Map<string, T>()
  for (const x of [...a, ...b]) if (!seen.has(x.id)) seen.set(x.id, x)
  return [...seen.values()].sort((p, q) => String(q.date ?? '').localeCompare(String(p.date ?? ''))).slice(0, cap)
}

export type SyncResult = { ok: true; syncedAt: string } | { ok: false; message: string }

/** Sends this device's history, merges it with the cloud copy, and stores the merged result locally. */
export async function syncNow(creds: SyncCreds): Promise<SyncResult> {
  try {
    const res = await fetch('/api/history/sync', {
      method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({ name: creds.name, code: creds.code, sessions: loadSessions(), generated: loadGenerated() }),
      signal: AbortSignal.timeout(20000),
    })
    if (res.status === 401) return { ok: false, message: getDemo() ? 'Syncing across devices is part of full access. Use Request access at the top to ask for it.' : 'Unlock AI first with the lock button at the top, then try again.' }
    if (res.status === 400) return { ok: false, message: 'Use a name of at least 3 characters and a code of at least 6.' }
    if (res.status === 429) return { ok: false, message: 'Daily sync limit reached. Try again tomorrow.' }
    if (res.status === 503) return { ok: false, message: 'Sync is not set up on this server yet.' }
    if (!res.ok) return { ok: false, message: 'Sync failed. Please try again in a moment.' }
    const data = (await res.json()) as { sessions: Session[]; generated: Scenario[]; syncedAt: string }
    // Merge with whatever was saved locally while the request was in flight, so nothing is lost.
    replaceSessions(mergeById(loadSessions(), data.sessions, 100)); replaceGenerated(mergeById(loadGenerated(), data.generated, 40))
    setSync({ ...creds, lastSync: data.syncedAt })
    return { ok: true, syncedAt: data.syncedAt }
  } catch {
    return { ok: false, message: 'Could not reach the server. Check your connection and try again.' }
  }
}
