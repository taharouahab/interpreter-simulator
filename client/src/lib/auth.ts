const KEY = 'interpreter-sim-pw'
export const getPassword = () => { try { return localStorage.getItem(KEY) ?? '' } catch { return '' } }
export const setPassword = (v: string) => { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY) } catch { /* ignore */ } }
const DEMO = 'interpreter-sim-demo'
export const getDemo = () => { try { return localStorage.getItem(DEMO) === '1' } catch { return false } }
export const setDemo = (v: boolean) => { try { v ? localStorage.setItem(DEMO, '1') : localStorage.removeItem(DEMO) } catch { /* ignore */ } }
export const authHeaders = (): Record<string, string> => {
  const p = getPassword()
  if (p) return { 'x-app-password': p }
  return getDemo() ? { 'x-demo': '1' } : {}
}
