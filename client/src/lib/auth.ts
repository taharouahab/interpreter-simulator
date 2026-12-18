const KEY = 'interpreter-sim-pw'
export const getPassword = () => { try { return localStorage.getItem(KEY) ?? '' } catch { return '' } }
export const setPassword = (v: string) => { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY) } catch { /* ignore */ } }
export const authHeaders = (): Record<string, string> => { const p = getPassword(); return p ? { 'x-app-password': p } : {} }
