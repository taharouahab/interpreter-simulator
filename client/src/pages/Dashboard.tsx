import { domains, pairs, scenarios } from '../data/scenarios'
import { loadSessions } from '../lib/storage'
import type { Route } from '../App'

export default function Dashboard({ go }: { go: (r: Route) => void }) {
  const sessions = loadSessions()
  const best = sessions.length ? Math.max(...sessions.map((s) => s.assessment.overall)) : null
  const last = sessions[0]
  return (
    <>
      <section className="welcome">
        <div>
          <div className="eyebrow">YOUR PROFESSIONAL PRACTICE SPACE</div>
          <h1>Train for the moments<br />that matter.</h1>
          <p>Build interpreting skills through realistic, voice-based professional simulations.</p>
          <button className="primary-button" onClick={() => go({ page: 'library' })}>Explore scenarios <span>→</span></button>
        </div>
        <div className="welcome-art">
          <div className="sound-ring ring-one" /><div className="sound-ring ring-two" />
          <div className="mic-icon">🎙</div>
          <span>LISTEN · INTERPRET · IMPROVE</span>
        </div>
      </section>

      <section className="section">
        <div className="section-heading">
          <div><div className="eyebrow">PRACTICE AREAS</div><h2>Choose your domain</h2></div>
          <span className="muted">{String(domains.length).padStart(2, '0')} domains</span>
        </div>
        <div className="domain-grid">
          {domains.map((d) => (
            <article className="domain-card" key={d.id}>
              <div className="domain-icon">{d.icon}</div>
              <h3>{d.name}</h3>
              <p>{d.detail}</p>
              <button className="link-button" onClick={() => go({ page: 'library', domain: d.id })}>
                {scenarios.filter((s) => s.domain === d.id && s.pair === 'EN-FR').length} scenario(s) <span>→</span>
              </button>
            </article>
          ))}
        </div>
      </section>

      <section className="section lower-grid">
        <article className="panel">
          <div className="eyebrow">YOUR NEXT SESSION</div>
          <h2>Ready to practise?</h2>
          <p>Choose a scenario, listen to the speaker and interpret in your target language.</p>
          <div className="language-list">{pairs.map((p) => <button key={p.id} className="pair-btn" onClick={() => go({ page: 'library', pair: p.id })}>{p.label}</button>)}</div>
          <button className="primary-button" onClick={() => go({ page: 'library' })}>Set up a simulation <span>→</span></button>
          <small>Consecutive interpreting · Initial training mode</small>
        </article>
        <article className="panel">
          <div className="eyebrow">YOUR DEVELOPMENT</div>
          <h2>Progress &amp; assessment</h2>
          {sessions.length === 0 ? <p>Your practice history and performance insights will appear here after your first session.</p> : (
            <>
              <div className="progress-placeholder"><span>{sessions.length}</span><div><strong>Sessions completed</strong><small>Best score {best}/100</small></div></div>
              <div className="progress-placeholder"><span>{last.assessment.overall}</span><div><strong>Latest: {last.scenarioTitle}</strong><small>Accuracy {last.assessment.accuracy} · Terminology {last.assessment.terminology}</small></div></div>
            </>
          )}
          <button className="link-button text-link" onClick={() => go({ page: 'history' })}>View session history →</button>
        </article>
      </section>
    </>
  )
}
