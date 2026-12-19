import { useEffect, useState } from 'react'
import { domainName } from '../data/scenarios'
import { authHeaders } from '../lib/auth'
import { clearSessions, loadSessions } from '../lib/storage'
import { getSync, setSync, syncNow } from '../lib/sync'
import type { Route } from '../App'

function SyncPanel({ onSynced }: { onSynced: () => void }) {
  const [available, setAvailable] = useState<boolean | null>(null)
  const [creds, setCreds] = useState(getSync())
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    fetch('/api/health', { headers: authHeaders() }).then((r) => r.json()).then((h: { sync?: boolean }) => setAvailable(!!h.sync)).catch(() => setAvailable(false))
  }, [])
  if (available === null) return null
  if (!available) return <div className="panel sync-panel"><strong>Sync across devices</strong><p className="muted">Not set up on this server yet.</p></div>

  const run = async (c: { name: string; code: string }) => {
    setBusy(true); setMsg('')
    const r = await syncNow(c)
    setBusy(false)
    if (r.ok) { setCreds(getSync()); setMsg('Synced.'); onSynced() } else setMsg(r.message)
    return r.ok
  }
  const enable = async () => {
    const c = { name: name.trim(), code }
    if (await run(c)) { setSync({ ...c, lastSync: getSync()?.lastSync }); setCreds(getSync()); setCode('') }
  }

  return (
    <div className="panel sync-panel">
      <strong>Sync across devices</strong>
      {creds ? (
        <>
          <p className="muted">On as <b>{creds.name}</b>{creds.lastSync ? ` · last synced ${new Date(creds.lastSync).toLocaleString()}` : ''}. Sessions sync automatically after each simulation.</p>
          <div className="sync-row">
            <button className="primary-button" disabled={busy} onClick={() => run(creds)}>{busy ? 'Syncing…' : 'Sync now'}</button>
            <button className="ghost-button" disabled={busy} onClick={() => { setSync(null); setCreds(null); setMsg('') }}>Turn off on this device</button>
          </div>
        </>
      ) : (
        <>
          <p className="muted">Pick a name and a personal code, then enter the same two on your other devices. Keep the code private: anyone with both can see your history.</p>
          <div className="sync-row">
            <input id="sync-name" placeholder="Name (3+ characters)" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
            <input id="sync-code" type="password" placeholder="Personal code (6+)" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" />
            <button className="primary-button" disabled={busy || name.trim().length < 3 || code.length < 6} onClick={enable}>{busy ? 'Syncing…' : 'Turn on sync'}</button>
          </div>
        </>
      )}
      {msg && <p className="muted" role="status">{msg}</p>}
    </div>
  )
}

export default function History({ go }: { go: (r: Route) => void }) {
  const [sessions, setSessions] = useState(loadSessions())
  return (
    <section className="section">
      <div className="section-heading"><div><div className="eyebrow">SESSION HISTORY</div><h2>Your practice log</h2></div>
        {sessions.length > 0 && <button className="ghost-button" onClick={() => { if (confirm('Delete all saved sessions on this device? A synced cloud copy is kept.')) { clearSessions(); setSessions([]) } }}>Clear history</button>}</div>
      <SyncPanel onSynced={() => setSessions(loadSessions())} />
      {sessions.length === 0 ? <div className="panel"><p>No sessions yet. Sessions are saved in this browser.</p><button className="primary-button" onClick={() => go({ page: 'library' })}>Start a simulation <span>→</span></button></div> : (
        <div className="panel term-table">
          {sessions.map((s) => (
            <button className="hist-row" key={s.id} onClick={() => go({ page: 'assessment', sessionId: s.id })}>
              <span className="hist-score">{s.assessment.overall}</span>
              <span><strong>{s.scenarioTitle}</strong><small>{domainName(s.domain)} · {new Date(s.date).toLocaleString()}</small></span>
              <span className="hist-arrow">→</span>
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
