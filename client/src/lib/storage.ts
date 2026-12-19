import type { Scenario, Session } from '../types'

const KEY = 'interpreter-sim-sessions'

export function loadSessions(): Session[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') as Session[] } catch { return [] }
}
export function saveSession(s: Session) {
  try { localStorage.setItem(KEY, JSON.stringify([s, ...loadSessions()].slice(0, 100))) } catch { /* storage unavailable */ }
}
export function replaceSessions(list: Session[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 100))) } catch { /* storage unavailable */ }
}
export function clearSessions() {
  try { localStorage.removeItem(KEY) } catch { /* ignore */ }
}

const GEN_KEY = 'interpreter-sim-generated'

export function loadGenerated(): Scenario[] {
  try { return JSON.parse(localStorage.getItem(GEN_KEY) ?? '[]') as Scenario[] } catch { return [] }
}
export function replaceGenerated(list: Scenario[]) { saveGenerated(list) }
export function saveGenerated(list: Scenario[]) {
  try { localStorage.setItem(GEN_KEY, JSON.stringify(list.slice(0, 40))) } catch { /* storage unavailable */ }
}
