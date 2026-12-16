import { useState } from 'react'
import { domainName } from '../data/scenarios'
import { clearSessions, loadSessions } from '../lib/storage'
import type { Route } from '../App'

export default function History({ go }: { go: (r: Route) => void }) {
  const [sessions, setSessions] = useState(loadSessions())
  return (
    <section className="section">
      <div className="section-heading"><div><div className="eyebrow">SESSION HISTORY</div><h2>Your practice log</h2></div>
        {sessions.length > 0 && <button className="ghost-button" onClick={() => { if (confirm('Delete all saved sessions?')) { clearSessions(); setSessions([]) } }}>Clear history</button>}</div>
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
