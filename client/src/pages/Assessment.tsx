import { useState } from 'react'
import { flushSync } from 'react-dom'
import { getProfile } from '../lib/profile'
import { getScenario, isRtl } from '../data/scenarios'
import { loadSessions } from '../lib/storage'
import { getTake } from '../lib/takes'
import type { Route } from '../App'

const Meter = ({ label, value }: { label: string; value: number }) => (
  <div className="meter"><div className="meter-top"><span>{label}</span><strong>{value}</strong></div><div className="meter-bar"><div style={{ width: `${value}%` }} /></div></div>
)

const METRICS = [['accuracy', 'Accuracy'], ['terminology', 'Terminology'], ['completeness', 'Completeness'], ['register', 'Register'], ['delay', 'Delay / fluency']] as const
const WEAK = 70

const Delta = ({ now, before }: { now: number; before: number }) => {
  const d = now - before
  return <span className={`delta ${d > 0 ? 'up' : d < 0 ? 'down' : ''}`}>{d > 0 ? '▲ +' : d < 0 ? '▼ ' : '= '}{d === 0 ? 'same' : d}</span>
}

export default function Assessment({ sessionId, go }: { sessionId?: string; go: (r: Route) => void }) {
  const sessions = loadSessions()
  const session = sessionId ? sessions.find((s) => s.id === sessionId) : sessions[0]
  const [only, setOnly] = useState<'all' | 'weak'>('all')
  if (!session) {
    return <section className="section"><div className="panel"><h2>Performance assessment</h2><p>Complete a simulation to see your scores here.</p><button className="primary-button" onClick={() => go({ page: 'library' })}>Start a simulation <span>→</span></button></div></section>
  }
  const a = session.assessment
  const scenario = getScenario(session.scenarioId)
  const previous = sessions.filter((x) => x.scenarioId === session.scenarioId && x.id !== session.id && x.date < session.date).sort((p, q) => q.date.localeCompare(p.date))[0]
  const values: [string, number][] = []
  for (const [k, label] of METRICS) { const v = a[k]; if (v !== null) values.push([label, v]) }
  const best = values.reduce((p, c) => (c[1] > p[1] ? c : p), values[0] ?? ['', 0])
  const worst = values.reduce((p, c) => (c[1] < p[1] ? c : p), values[0] ?? ['', 0])
  const count = (f: (s: (typeof a.segments)[number]) => number) => a.segments.reduce((n, s) => n + f(s), 0)
  const omitted = count((s) => s.omissions?.length ?? 0), added = count((s) => s.additions?.length ?? 0), distorted = count((s) => s.distortions?.length ?? 0), missing = count((s) => s.missingTerms.length)
  const weakCount = a.segments.filter((s) => s.accuracy < WEAK || s.terminology < WEAK).length
  const proto = [session.protocol?.operator, session.protocol?.opening, session.protocol?.closing].filter((r) => !!r)
  const protoOk = proto.reduce((n, r) => n + (r?.checks.filter((c) => c.ok).length ?? 0), 0), protoAll = proto.reduce((n, r) => n + (r?.checks.length ?? 0), 0)
  const shown = a.segments.filter((s) => only === 'all' || s.accuracy < WEAK || s.terminology < WEAK)
  const profile = getProfile()
  // The browser's own "print" makes the PDF, so Arabic and French come out correctly without extra software.
  const download = () => {
    flushSync(() => setOnly('all'))
    const title = document.title
    document.title = `Interpreting report - ${session.scenarioTitle} - ${session.date.slice(0, 10)}`
    window.addEventListener('afterprint', () => { document.title = title }, { once: true })
    window.print()
  }
  return (
    <section className="section report">
      <div className="print-only report-head">
        <strong>Interpreter Simulator · Practice session report</strong>
        <div>Interpreter: {profile.name || '______________________'}{profile.id ? ` (ID ${profile.id})` : ''}{scenario ? ` · Language pair: ${scenario.pair.replace('-', ' → ')}` : ''}</div>
      </div>
      <div className="section-heading"><div><div className="eyebrow">PERFORMANCE ASSESSMENT</div><h2>{session.scenarioTitle}</h2></div><span className="muted">{new Date(session.date).toLocaleString()}</span></div>
      <div className="row no-print"><button className="ghost-button" onClick={download}>⬇ Download report (PDF)</button></div>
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
      {values.length > 0 && (
        <article className="panel glance">
          <div className="eyebrow">THIS CALL AT A GLANCE</div>
          <p><strong>Strongest:</strong> {best[0]} ({best[1]}) · <strong>Work on:</strong> {worst[0]} ({worst[1]})</p>
          <div className="glance-row">
            <span className="issue-tag omit">Omitted {omitted}</span>
            <span className="issue-tag add">Added {added}</span>
            <span className="issue-tag dist">Distorted {distorted}</span>
            <span className="issue-tag dist">Missing terms {missing}</span>
          </div>
          <p className="muted-note">{weakCount === 0 ? 'Every segment scored 70 or more on accuracy and terminology.' : `${weakCount} of ${a.segments.length} segments scored under ${WEAK} on accuracy or terminology. Use "Needs work" below to review only those.`}{protoAll > 0 ? ` Call protocol: ${protoOk}/${protoAll} checks.` : ''}</p>
        </article>
      )}
      {previous && (
        <article className="panel compare">
          <div className="eyebrow">VS YOUR PREVIOUS ATTEMPT · {new Date(previous.date).toLocaleDateString()}</div>
          <p>Overall <strong>{previous.assessment.overall}</strong> → <strong>{a.overall}</strong> <Delta now={a.overall} before={previous.assessment.overall} /></p>
          <div className="glance-row">
            {METRICS.map(([k, label]) => { const n = a[k], b = previous.assessment[k]; return n !== null && b !== null ? <span className="cmp" key={k}>{label} {b} → {n} <Delta now={n} before={b} /></span> : null })}
          </div>
        </article>
      )}
      {(session.durationSec !== undefined || session.conditions) && (() => {
        const helped = session.attempts.reduce((n, x) => n + (x.repeats ?? 0), 0)
        const slowed = session.attempts.reduce((n, x) => n + (x.slowed ?? 0), 0)
        const mm = session.durationSec !== undefined ? `${Math.floor(session.durationSec / 60)}:${String(session.durationSec % 60).padStart(2, '0')}` : null
        return (
          <article className="panel">
            <div className="eyebrow">THE CALL</div>
            <p>{mm && <>Duration <strong>{mm}</strong> · </>}Line: <strong>{{ clear: 'clear', fast: 'fast speaker', noisy: 'noisy line', upset: 'upset speaker', hesitant: 'hesitant speaker', mixed: 'mixed conditions' }[session.conditions ?? 'clear']}</strong> · Asked to repeat <strong>{helped}</strong> · Asked to slow down <strong>{slowed}</strong></p>
            <p className="muted-note">Asking a speaker to repeat or slow down is a normal professional tool: use it rather than guess. If you ask on nearly every segment, work on note-taking and retention.</p>
          </article>
        )
      })()}
      {session.protocol && (
        <article className="panel protocol-card">
          <div className="eyebrow">CALL PROTOCOL</div>
          {([['Operator', session.protocol.operator], ['Opening script', session.protocol.opening], ['Closing script', session.protocol.closing]] as const).map(([title, r]) => r && (
            <div className="protocol-block" key={title}>
              <strong>{title} · {r.checks.filter((c) => c.ok).length}/{r.checks.length}</strong>
              {r.text && <blockquote className="mixed-text">{r.text}</blockquote>}
              {(title === 'Operator' ? [['operator', 'Hear yourself']] as const : title === 'Opening script' ? [['opening', 'Hear yourself']] as const : [['ask', 'Hear yourself: your question'], ['closing', 'Hear yourself: your goodbye']] as const).map(([k, l]) => { const u = getTake(k); return u ? <div className="hear" key={k}><small className="muted">{l}</small><audio controls src={u} /></div> : null })}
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
      <div className="chips">
        <button className={`chip ${only === 'all' ? 'on' : ''}`} onClick={() => setOnly('all')}>All segments ({a.segments.length})</button>
        <button className={`chip ${only === 'weak' ? 'on' : ''}`} onClick={() => setOnly('weak')}>Needs work ({weakCount})</button>
      </div>
      {shown.length === 0 && <p className="muted-note">Nothing under {WEAK}. Well done.</p>}
      {shown.map((s) => {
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
            {seg && seg.terms.length > 0 && (
              <div className="language-list term-list" dir="auto">
                {seg.terms.map((t) => { const word = t.target; const norm = (x: string) => x.trim().toLowerCase(); const gone = s.missingTerms.some((m) => norm(m) === norm(t.target) || norm(m) === norm(t.source)); return <span key={t.source + t.target} className={gone ? 'term miss' : 'term ok'}>{gone ? '✗' : '✓'} {word}</span> })}
              </div>
            )}
            {s.missingTerms.length > 0 && seg?.terms.length === 0 && <div className="language-list" dir="auto">{s.missingTerms.map((t) => <span key={t}>{t}</span>)}</div>}
          </article>
        )
      })}
      <div className="print-only report-end">
        <p><strong>Trainer / reviewer comments:</strong></p>
        <div className="write-line" /><div className="write-line" /><div className="write-line" />
        <p>This practice report was generated automatically. It is not a certification or an official assessment of competence.</p>
      </div>
      <div className="row"><button className="primary-button" onClick={() => go({ page: 'simulation', scenarioId: session.scenarioId })}>Try again <span>→</span></button><button className="ghost-button" onClick={() => go({ page: 'library' })}>Other scenarios</button></div>
    </section>
  )
}
