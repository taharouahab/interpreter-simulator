import { authHeaders, setPassword } from './lib/auth'
import { useEffect, useState } from 'react'
import './App.css'
import Dashboard from './pages/Dashboard'
import Library from './pages/Library'
import Simulation from './pages/Simulation'
import Assessment from './pages/Assessment'
import Terminology from './pages/Terminology'
import History from './pages/History'
import type { DomainId, PairId } from './types'

export type Route =
  | { page: 'dashboard' }
  | { page: 'library'; domain?: DomainId; pair?: PairId }
  | { page: 'simulation'; scenarioId?: string }
  | { page: 'assessment'; sessionId?: string }
  | { page: 'terminology' }
  | { page: 'history' }

const nav: { page: Route['page']; icon: string; label: string }[] = [
  { page: 'dashboard', icon: '⌂', label: 'Dashboard' },
  { page: 'library', icon: '▤', label: 'Scenario library' },
  { page: 'simulation', icon: '◉', label: 'Simulation room' },
  { page: 'assessment', icon: '▥', label: 'Performance assessment' },
  { page: 'terminology', icon: '◇', label: 'Terminology laboratory' },
  { page: 'history', icon: '◷', label: 'Session history' },
]

function App() {
  const [route, setRoute] = useState<Route>({ page: 'dashboard' })
  const [ai, setAi] = useState<boolean | null>(null)
  const [locked, setLocked] = useState(false)
  const [tick, setTick] = useState(0)
  useEffect(() => {
    fetch('/api/health', { headers: authHeaders() }).then((r) => r.json()).then((h: { ai?: boolean; locked?: boolean; unlocked?: boolean }) => {
      setLocked(!!h.locked && !h.unlocked); setAi(!!h.ai && (!h.locked || !!h.unlocked))
    }).catch(() => setAi(false))
  }, [tick])
  const unlock = () => {
    const v = window.prompt('Password for AI scoring and scenario generation:')
    if (v === null) return
    setPassword(v.trim()); setTick((t) => t + 1)
  }
  const go = (r: Route) => { setRoute(r); window.scrollTo(0, 0) }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">IS</div>
          <div><strong>Interpreter</strong><span>SIMULATOR</span></div>
        </div>
        <div className="nav-label">WORKSPACE</div>
        <nav>
          {nav.map((n) => (
            <button key={n.page} className={`nav-item ${route.page === n.page ? 'active' : ''}`} onClick={() => go({ page: n.page } as Route)}>
              {n.icon} <span>{n.label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="profile">
            <div className="avatar">I</div>
            <div><strong>Interpreter</strong><span>Individual workspace</span></div>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="mobile-brand">IS <strong>Interpreter Simulator</strong></div>
          <span className="workspace-label">PROFESSIONAL TRAINING WORKSPACE</span>
          <div className="status"><span className={`status-dot ${ai ? '' : 'off'}`} /> {ai ? 'AI scoring on' : 'Local scoring'}{locked && <button className="unlock" onClick={unlock}>🔒 Unlock AI</button>}</div>
        </header>
        <nav className="mobile-nav">
          {nav.map((n) => (
            <button key={n.page} className={route.page === n.page ? 'on' : ''} onClick={() => go({ page: n.page } as Route)}>{n.icon} {n.label.split(' ')[0]}</button>
          ))}
        </nav>

        {route.page === 'dashboard' && <Dashboard go={go} />}
        {route.page === 'library' && <Library go={go} domain={route.domain} pair={route.pair} key={(route.domain ?? 'all') + (route.pair ?? '')} />}
        {route.page === 'simulation' && <Simulation go={go} scenarioId={route.scenarioId} key={route.scenarioId ?? 'none'} />}
        {route.page === 'assessment' && <Assessment go={go} sessionId={route.sessionId} />}
        {route.page === 'terminology' && <Terminology />}
        {route.page === 'history' && <History go={go} />}

        <footer>INTERPRETER SIMULATOR <span>·</span> PROFESSIONAL PRACTICE, POWERED BY AI</footer>
      </main>
    </div>
  )
}

export default App
