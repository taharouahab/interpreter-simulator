import type { Session } from '../types'

const KEY = 'interpreter-sim-sessions'

export function loadSessions(): Session[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') as Session[] } catch { return [] }
}
export function saveSession(s: Session) {
  try { localStorage.setItem(KEY, JSON.stringify([s, ...loadSessions()].slice(0, 100))) } catch { /* storage unavailable */ }
}
export function clearSessions() {
  try { localStorage.removeItem(KEY) } catch { /* ignore */ }
}
