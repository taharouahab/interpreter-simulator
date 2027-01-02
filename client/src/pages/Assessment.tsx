import { useState } from 'react'
import { flushSync } from 'react-dom'
import { getProfile } from '../lib/profile'
import { getScenario, isRtl } from '../data/scenarios'
import { loadSessions } from '../lib/storage'
import { getTake } from '../lib/takes'
import type { Route } from '../App'
import { frCheck, frTitle } from '../lib/reportFr'

const Meter = ({ label, value }: { label: string; value: number }) => (
  <div className="meter"><div className="meter-top"><span>{label}</span><strong>{value}</strong></div><div className="meter-bar"><div style={{ width: `${value}%` }} /></div></div>
)

const METRICS = [['accuracy', 'Accuracy'], ['terminology', 'Terminology'], ['completeness', 'Completeness'], ['register', 'Register'], ['delay', 'Delay / fluency']] as const
const WEAK = 70
const FR_METRICS = { accuracy: 'Précision', terminology: 'Terminologie', completeness: 'Exhaustivité', register: 'Registre', delay: 'Délai / fluidité' }

const Delta = ({ now, before, same }: { now: number; before: number; same: string }) => {
  const d = now - before
  return <span className={`delta ${d > 0 ? 'up' : d < 0 ? 'down' : ''}`}>{d > 0 ? '▲ +' : d < 0 ? '▼ ' : '= '}{d === 0 ? same : d}</span>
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
  // French → Arabic calls get the whole report in French; the other pairs stay in English.
  const fr = scenario?.pair === 'FR-AR' || session.scenarioId.endsWith('-fr-ar')
  const t = (en: string, french: string) => (fr ? french : en)
  const locale = fr ? 'fr-FR' : undefined
  const title = fr ? frTitle(session.scenarioId, session.scenarioTitle) : session.scenarioTitle
  const same = t('same', 'identique')
  const metrics = METRICS.map(([k, label]) => [k, fr ? FR_METRICS[k] : label] as const)
  const previous = sessions.filter((x) => x.scenarioId === session.scenarioId && x.id !== session.id && x.date < session.date).sort((p, q) => q.date.localeCompare(p.date))[0]
  const values: [string, number][] = []
  for (const [k, label] of metrics) { const v = a[k]; if (v !== null) values.push([label, v]) }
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
    const before = document.title
    document.title = `${t('Interpreting report', "Rapport d'interprétation")} - ${title.replace(/[:/]/g, ' ')} - ${session.date.slice(0, 10)}`
    window.addEventListener('afterprint', () => { document.title = before }, { once: true })
    window.print()
  }
  return (
    <section className="section report" lang={fr ? 'fr' : 'en'}>
      <div className="print-only report-head">
        <strong>Interpreter Simulator · {t('Practice session report', 'Rapport de séance d’entraînement')}</strong>
        <div>{t('Interpreter:', 'Interprète :')} {profile.name || '______________________'}{profile.id ? ` (ID ${profile.id})` : ''}{scenario ? ` · ${t('Language pair:', 'Combinaison linguistique :')} ${scenario.pair.replace('-', ' → ')}` : ''}</div>
      </div>
      <div className="section-heading"><div><div className="eyebrow">{t('PERFORMANCE ASSESSMENT', 'ÉVALUATION DE LA PERFORMANCE')}</div><h2>{title}</h2></div><span className="muted">{new Date(session.date).toLocaleString(locale)}</span></div>
      <div className="row no-print"><button className="ghost-button" onClick={download}>⬇ {t('Download report (PDF)', 'Télécharger le rapport (PDF)')}</button></div>
      <div className="lower-grid">
        <article className="panel score-card">
          <div className="big-score">{a.overall}<small>/100</small></div>
          <p>{a.summary}</p>
          <small>{a.source === 'ai' ? t('Scored by AI (meaning-based)', 'Noté par l’IA (selon le sens)') : t('Scored locally (word-match estimate)', 'Notation locale (estimation mot à mot)')}</small>
        </article>
        <article className="panel">
          <Meter label={t('Accuracy', FR_METRICS.accuracy)} value={a.accuracy} /><Meter label={t('Terminology', FR_METRICS.terminology)} value={a.terminology} />
          <Meter label={t('Completeness', FR_METRICS.completeness)} value={a.completeness} /><Meter label={t('Register', FR_METRICS.register)} value={a.register} />{a.delay !== null ? <Meter label={t('Delay / fluency', FR_METRICS.delay)} value={a.delay} /> : <p className="muted-note">{t('Delay is not scored for typed answers. Tap Interpreter and speak to be scored on delay.', 'Le délai n’est pas noté pour les réponses tapées. Touchez Interprète et parlez pour que le délai soit noté.')}</p>}
        </article>
      </div>
      {values.length > 0 && (
        <article className="panel glance">
          <div className="eyebrow">{t('THIS CALL AT A GLANCE', 'CET APPEL EN BREF')}</div>
          <p><strong>{t('Strongest:', 'Point fort :')}</strong> {best[0]} ({best[1]}) · <strong>{t('Work on:', 'À travailler :')}</strong> {worst[0]} ({worst[1]})</p>
          <div className="glance-row">
            <span className="issue-tag omit">{t('Omitted', 'Omissions')} {omitted}</span>
            <span className="issue-tag add">{t('Added', 'Ajouts')} {added}</span>
            <span className="issue-tag dist">{t('Distorted', 'Déformations')} {distorted}</span>
            <span className="issue-tag dist">{t('Missing terms', 'Termes manquants')} {missing}</span>
          </div>
          <p className="muted-note">{weakCount === 0 ? t('Every segment scored 70 or more on accuracy and terminology.', 'Tous les segments ont au moins 70 en précision et en terminologie.') : t(`${weakCount} of ${a.segments.length} segments scored under ${WEAK} on accuracy or terminology. Use "Needs work" below to review only those.`, `${weakCount} segment(s) sur ${a.segments.length} sous ${WEAK} en précision ou en terminologie. Le filtre « À retravailler » ci-dessous n’affiche que ceux-là.`)}{protoAll > 0 ? t(` Call protocol: ${protoOk}/${protoAll} checks.`, ` Protocole d’appel : ${protoOk}/${protoAll} critères.`) : ''}</p>
        </article>
      )}
      {previous && (
        <article className="panel compare">
          <div className="eyebrow">{t('VS YOUR PREVIOUS ATTEMPT', 'PAR RAPPORT À VOTRE ESSAI PRÉCÉDENT')} · {new Date(previous.date).toLocaleDateString(locale)}</div>
          <p>{t('Overall', 'Note globale')} <strong>{previous.assessment.overall}</strong> → <strong>{a.overall}</strong> <Delta now={a.overall} before={previous.assessment.overall} same={same} /></p>
          <div className="glance-row">
            {metrics.map(([k, label]) => { const n = a[k], b = previous.assessment[k]; return n !== null && b !== null ? <span className="cmp" key={k}>{label} {b} → {n} <Delta now={n} before={b} same={same} /></span> : null })}
          </div>
        </article>
      )}
      {(session.durationSec !== undefined || session.conditions) && (() => {
        const helped = session.attempts.reduce((n, x) => n + (x.repeats ?? 0), 0)
        const slowed = session.attempts.reduce((n, x) => n + (x.slowed ?? 0), 0)
        const mm = session.durationSec !== undefined ? `${Math.floor(session.durationSec / 60)}:${String(session.durationSec % 60).padStart(2, '0')}` : null
        return (
          <article className="panel">
            <div className="eyebrow">{t('THE CALL', 'L’APPEL')}</div>
            <p>{mm && <>{t('Duration', 'Durée')} <strong>{mm}</strong> · </>}{t('Line:', 'Ligne :')} <strong>{(fr ? { clear: 'claire', fast: 'débit rapide', noisy: 'ligne bruitée', upset: 'personne contrariée', hesitant: 'personne hésitante', mixed: 'conditions mixtes' } : { clear: 'clear', fast: 'fast speaker', noisy: 'noisy line', upset: 'upset speaker', hesitant: 'hesitant speaker', mixed: 'mixed conditions' })[session.conditions ?? 'clear']}</strong> · {t('Asked to repeat', 'Demandes de répétition')} <strong>{helped}</strong> · {t('Asked to slow down', 'Demandes de ralentir')} <strong>{slowed}</strong></p>
            <p className="muted-note">{t('Asking a speaker to repeat or slow down is a normal professional tool: use it rather than guess. If you ask on nearly every segment, work on note-taking and retention.', 'Demander de répéter ou de ralentir est un outil professionnel normal : mieux vaut demander que deviner. Si vous le faites à presque chaque segment, travaillez la prise de notes et la mémorisation.')}</p>
          </article>
        )
      })()}
      {session.protocol && (
        <article className="panel protocol-card">
          <div className="eyebrow">{t('CALL PROTOCOL', 'PROTOCOLE D’APPEL')}</div>
          {([['Operator', session.protocol.operator], ['Opening script', session.protocol.opening], ['Closing script', session.protocol.closing]] as const).map(([title, r]) => r && (
            <div className="protocol-block" key={title}>
              <strong>{fr ? { Operator: 'Opératrice', 'Opening script': 'Script d’ouverture', 'Closing script': 'Script de clôture' }[title] : title} · {r.checks.filter((c) => c.ok).length}/{r.checks.length}</strong>
              {r.text && <blockquote className="mixed-text">{r.text}</blockquote>}
              {(title === 'Operator' ? [['operator', t('Hear yourself', 'Réécoutez-vous')]] as const : title === 'Opening script' ? [['opening', t('Hear yourself', 'Réécoutez-vous')]] as const : [['ask', t('Hear yourself: your question', 'Réécoutez-vous : votre question')], ['closing', t('Hear yourself: your goodbye', 'Réécoutez-vous : votre au revoir')]] as const).map(([k, l]) => { const u = getTake(k); return u ? <div className="hear" key={k}><small className="muted">{l}</small><audio controls src={u} /></div> : null })}
              <ul>{r.checks.map((c) => <li key={c.id} className={c.ok ? 'ok' : 'miss'}><span aria-hidden>{c.ok ? '✓' : '✗'}</span> {fr ? frCheck(c.label) : c.label}</li>)}</ul>
            </div>
          ))}
        </article>
      )}
      {a.priorities && a.priorities.length > 0 && (
        <article className="panel focus-card">
          <div className="eyebrow">{t('FOCUS NEXT', 'PRIORITÉS')}</div>
          <ol>{a.priorities.map((x, i) => <li key={i}>{x}</li>)}</ol>
        </article>
      )}
      <h2 className="sub">{t('Segment by segment', 'Segment par segment')}</h2>
      <div className="chips">
        <button className={`chip ${only === 'all' ? 'on' : ''}`} onClick={() => setOnly('all')}>{t('All segments', 'Tous les segments')} ({a.segments.length})</button>
        <button className={`chip ${only === 'weak' ? 'on' : ''}`} onClick={() => setOnly('weak')}>{t('Needs work', 'À retravailler')} ({weakCount})</button>
      </div>
      {shown.length === 0 && <p className="muted-note">{t(`Nothing under ${WEAK}. Well done.`, `Rien sous ${WEAK}. Bravo.`)}</p>}
      {shown.map((s) => {
        const seg = scenario?.segments[s.segmentIndex]
        const att = session.attempts.find((x) => x.segmentIndex === s.segmentIndex)
        return (
          <article className="panel seg-review" key={s.segmentIndex}>
            <div className="eyebrow">SEGMENT {s.segmentIndex + 1} · {t('ACCURACY', 'PRÉCISION')} {s.accuracy} · {t('TERMS', 'TERMES')} {s.terminology}{att && !att.typed ? ` · ${t('DELAY', 'DÉLAI')} ${att.delaySec}s` : ''}{att?.repeats ? ` · ${t('REPEATED', 'RÉPÉTÉ')} ×${att.repeats}` : ''}{att?.slowed ? ` · ${t('SLOWED', 'RALENTI')} ×${att.slowed}` : ''}{att?.condition && att.condition !== 'clear' ? ` · ${att.condition === 'fast' ? t('FAST SPEAKER', 'DÉBIT RAPIDE') : t('NOISY LINE', 'LIGNE BRUITÉE')}` : ''}</div>
            {seg && <p><strong>{t('Speaker:', 'Interlocuteur :')}</strong> <span dir={isRtl(seg.back ? scenario!.targetLang : scenario!.sourceLang) ? 'rtl' : 'ltr'}>{seg.text}</span></p>}
            <p><strong>{t('You:', 'Vous :')}</strong> <span dir={scenario && isRtl(seg?.back ? scenario.sourceLang : scenario.targetLang) ? 'rtl' : 'ltr'}>{att?.answer || <em>{t('(no answer)', '(aucune réponse)')}</em>}</span></p>
            {seg && <p className="ref"><strong>{t('Reference:', 'Référence :')}</strong> <span dir={scenario && isRtl(seg?.back ? scenario.sourceLang : scenario.targetLang) ? 'rtl' : 'ltr'}>{seg.reference}</span></p>}
            <p className="feedback">{s.feedback}</p>
            {([[t('Omitted', 'Omis'), s.omissions, 'omit'], [t('Added', 'Ajouté'), s.additions, 'add'], [t('Distorted', 'Déformé'), s.distortions, 'dist']] as const).map(([label, items, cls]) =>
              items && items.length > 0 ? <div className="issue-row" key={label}><span className={`issue-tag ${cls}`}>{label}</span> <span dir="auto">{items.join(' · ')}</span></div> : null)}
            {s.corrected && <p className="suggest"><strong>{t('Suggested rendering:', 'Proposition :')}</strong> <span dir={scenario && isRtl(seg?.back ? scenario.sourceLang : scenario.targetLang) ? 'rtl' : 'ltr'}>{s.corrected}</span></p>}
            {seg && seg.terms.length > 0 && (
              <div className="language-list term-list" dir="auto">
                {seg.terms.map((term) => { const word = term.target; const norm = (x: string) => x.trim().toLowerCase(); const gone = s.missingTerms.some((m) => norm(m) === norm(term.target) || norm(m) === norm(term.source)); return <span key={term.source + term.target} className={gone ? 'term miss' : 'term ok'}>{gone ? '✗' : '✓'} {word}</span> })}
              </div>
            )}
            {s.missingTerms.length > 0 && seg?.terms.length === 0 && <div className="language-list" dir="auto">{s.missingTerms.map((t) => <span key={t}>{t}</span>)}</div>}
          </article>
        )
      })}
      <div className="print-only report-end">
        <p><strong>{t('Trainer / reviewer comments:', 'Commentaires du formateur / évaluateur :')}</strong></p>
        <div className="write-line" /><div className="write-line" /><div className="write-line" />
        <p>{t('This practice report was generated automatically. It is not a certification or an official assessment of competence.', 'Ce rapport d’entraînement a été produit automatiquement. Il ne constitue ni une certification ni une évaluation officielle des compétences.')}</p>
      </div>
      <div className="row"><button className="primary-button" onClick={() => go({ page: 'simulation', scenarioId: session.scenarioId })}>{t('Try again', 'Réessayer')} <span>→</span></button><button className="ghost-button" onClick={() => go({ page: 'library' })}>{t('Other scenarios', 'Autres scénarios')}</button></div>
    </section>
  )
}
