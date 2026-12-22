import { getScenario, isRtl } from '../data/scenarios'
import { loadSessions } from '../lib/storage'
import { getTake } from '../lib/takes'
import type { Route } from '../App'

const Meter = ({ label, value }: { label: string; value: number }) => (
  <div className="meter"><div className="meter-top"><span>{label}</span><strong>{value}</strong></div><div className="meter-bar"><div style={{ width: `${value}%` }} /></div></div>
)

export default function Assessment({ sessionId, go }: { sessionId?: string; go: (r: Route) => void }) {
  const sessions = loadSessions()
  const session = sessionId ? sessions.find((s) => s.id === sessionId) : sessions[0]
  if (!session) {
    return <section className="section"><div className="panel"><h2>Performance assessment</h2><p>Complete a simulation to see your scores here.</p><button className="primary-button" onClick={() => go({ page: 'library' })}>Start a simulation <span>→</span></button></div></section>
  }
  const a = session.assessment
  const scenario = getScenario(session.scenarioId)
  return (
    <section className="section">
      <div className="section-heading"><div><div className="eyebrow">PERFORMANCE ASSESSMENT</div><h2>{session.scenarioTitle}</h2></div><span className="muted">{new Date(session.date).toLocaleString()}</span></div>
      <div className="lower-grid">
        <article className="panel score-card">
          <div className="big-score">{a.overall}<small>/100</small></div>
          <p>{a.summary}</p>
          <small>{a.source === 'ai' ? 'Scored by AI (meaning-based)' : 'Scored locally (word-match estimate)'}</small>
        </article>
        <article className="panel">
          <Meter label="Accuracy" value={a.accuracy} /><Meter label="Terminology" value={a.terminology} />
          <Meter label="Completeness" value={a.completeness} /><Meter label="Register" value={a.register} />{a.delay !== null ? <Meter label="Delay / fluency" value={a.delay} /> : <p className="muted-note">Delay is not scored for typed answers. Tap Interpreter and speak to be scored on delay.</p>}
        </article>
      </div>
      {(session.durationSec !== undefined || session.conditions) && (() => {
        const helped = session.attempts.reduce((n, x) => n + (x.repeats ?? 0), 0)
        const slowed = session.attempts.reduce((n, x) => n + (x.slowed ?? 0), 0)
        const mm = session.durationSec !== undefined ? `${Math.floor(session.durationSec / 60)}:${String(session.durationSec % 60).padStart(2, '0')}` : null
        return (
          <article className="panel">
            <div className="eyebrow">THE CALL</div>
            <p>{mm && <>Duration <strong>{mm}</strong> · </>}Line: <strong>{{ clear: 'clear', fast: 'fast speaker', noisy: 'noisy line', mixed: 'mixed conditions' }[session.conditions ?? 'clear']}</strong> · Asked to repeat <strong>{helped}</strong> · Asked to slow down <strong>{slowed}</strong></p>
            <p className="muted-note">Asking a speaker to repeat or slow down is a normal professional tool: use it rather than guess. If you ask on nearly every segment, work on note-taking and retention.</p>
          </article>
        )
      })()}
      {session.protocol && (
        <article className="panel protocol-card">
          <div className="eyebrow">CALL PROTOCOL</div>
          {([['Opening script', session.protocol.opening], ['Closing script', session.protocol.closing]] as const).map(([title, r]) => r && (
            <div className="protocol-block" key={title}>
              <strong>{title} · {r.checks.filter((c) => c.ok).length}/{r.checks.length}</strong>
              {r.text && <blockquote>{r.text}</blockquote>}
              {(title === 'Opening script' ? [['opening', 'Hear yourself']] : [['ask', 'Hear yourself: your question'], ['closing', 'Hear yourself: your goodbye']] as const).map(([k, l]) => { const u = getTake(k as 'opening' | 'closing' | 'ask'); return u ? <div className="hear" key={k}><small className="muted">{l}</small><audio controls src={u} /></div> : null })}
              <ul>{r.checks.map((c) => <li key={c.id} className={c.ok ? 'ok' : 'miss'}><span aria-hidden>{c.ok ? '✓' : '✗'}</span> {c.label}</li>)}</ul>
            </div>
          ))}
        </article>
      )}
      {a.priorities && a.priorities.length > 0 && (
        <article className="panel focus-card">
          <div className="eyebrow">FOCUS NEXT</div>
          <ol>{a.priorities.map((x, i) => <li key={i}>{x}</li>)}</ol>
        </article>
      )}
      <h2 className="sub">Segment by segment</h2>
      {a.segments.map((s) => {
        const seg = scenario?.segments[s.segmentIndex]
        const att = session.attempts.find((x) => x.segmentIndex === s.segmentIndex)
        return (
          <article className="panel seg-review" key={s.segmentIndex}>
            <div className="eyebrow">SEGMENT {s.segmentIndex + 1} · ACCURACY {s.accuracy} · TERMS {s.terminology}{att && !att.typed ? ` · DELAY ${att.delaySec}s` : ''}{att?.repeats ? ` · REPEATED ×${att.repeats}` : ''}{att?.slowed ? ` · SLOWED ×${att.slowed}` : ''}{att?.condition && att.condition !== 'clear' ? ` · ${att.condition === 'fast' ? 'FAST SPEAKER' : 'NOISY LINE'}` : ''}</div>
            {seg && <p><strong>Speaker:</strong> <span dir={isRtl(seg.back ? scenario!.targetLang : scenario!.sourceLang) ? 'rtl' : 'ltr'}>{seg.text}</span></p>}
            <p><strong>You:</strong> <span dir={scenario && isRtl(seg?.back ? scenario.sourceLang : scenario.targetLang) ? 'rtl' : 'ltr'}>{att?.answer || <em>(no answer)</em>}</span></p>
            {seg && <p className="ref"><strong>Reference:</strong> <span dir={scenario && isRtl(seg?.back ? scenario.sourceLang : scenario.targetLang) ? 'rtl' : 'ltr'}>{seg.reference}</span></p>}
            <p className="feedback">{s.feedback}</p>
            {([['Omitted', s.omissions, 'omit'], ['Added', s.additions, 'add'], ['Distorted', s.distortions, 'dist']] as const).map(([label, items, cls]) =>
              items && items.length > 0 ? <div className="issue-row" key={label}><span className={`issue-tag ${cls}`}>{label}</span> <span dir="auto">{items.join(' · ')}</span></div> : null)}
            {s.corrected && <p className="suggest"><strong>Suggested rendering:</strong> <span dir={scenario && isRtl(seg?.back ? scenario.sourceLang : scenario.targetLang) ? 'rtl' : 'ltr'}>{s.corrected}</span></p>}
            {s.missingTerms.length > 0 && <div className="language-list" dir="auto">{s.missingTerms.map((t) => <span key={t}>{t}</span>)}</div>}
          </article>
        )
      })}
      <div className="row"><button className="primary-button" onClick={() => go({ page: 'simulation', scenarioId: session.scenarioId })}>Try again <span>→</span></button><button className="ghost-button" onClick={() => go({ page: 'library' })}>Other scenarios</button></div>
    </section>
  )
}
