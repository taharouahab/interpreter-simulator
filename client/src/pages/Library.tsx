import { authHeaders, getDemo } from '../lib/auth'
import { useState } from 'react'
import { domains, domainName, pairLangs, pairs, scenarios } from '../data/scenarios'
import { loadGenerated, loadSessions, saveGenerated } from '../lib/storage'
import type { DomainId, PairId, Scenario } from '../types'
import type { Route } from '../App'

const levels = ['Beginner', 'Intermediate', 'Advanced'] as const

/** Says why the AI refused: Google's free quota (per minute or per day), Google being busy, or this app's own daily limit. */
async function aiProblem(res: Response) {
  if (res.status === 502) return "Google's AI is busy right now. Try again in a few minutes."
  const body = (await res.json().catch(() => ({}))) as { error?: string; daily?: boolean }
  if (body.error !== 'ai quota') return 'Daily AI limit reached. Try again tomorrow.'
  return body.daily
    ? "Google's free AI limit for today is used up. It resets at midnight US Pacific time (morning in Algiers)."
    : "Google's free AI limit is reached. Wait a minute and try again. If it still fails, today's limit is used up."
}

export default function Library({ go, domain, pair: initialPair }: { go: (r: Route) => void; domain?: DomainId; pair?: PairId }) {
  const [filter, setFilter] = useState<DomainId | 'all'>(domain ?? 'all')
  const [pair, setPair] = useState<PairId>(initialPair ?? 'EN-FR')
  const [generated, setGenerated] = useState<Scenario[]>(loadGenerated())
  const [genDomain, setGenDomain] = useState<DomainId>(domain ?? 'medical')
  const [level, setLevel] = useState<(typeof levels)[number]>('Intermediate')
  const [topic, setTopic] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const list = [...generated, ...scenarios].filter((s) => s.pair === pair && (filter === 'all' || s.domain === filter))

  const generate = async () => {
    setBusy(true); setError(''); setFailed('')
    try {
      const res = await fetch('/api/generate', {
        method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ pair, domain: genDomain, level, topic, segments: level === 'Beginner' ? 3 : 4 }),
        signal: AbortSignal.timeout(120000),
      })
      if (res.status === 401) throw new Error(getDemo() ? 'Creating new scenarios is part of full access. Use Request access at the top to ask for it.' : 'Wrong or missing password. Enter it with the lock button at the top.')
      if (res.status === 429 || res.status === 502) throw new Error(await aiProblem(res))
      if (res.status === 503) throw new Error('Generation needs the AI server with an API key. Start it with: bash start.sh')
      if (!res.ok) throw new Error(`The AI could not generate a scenario right now. Please try again. (error ${res.status})`)
      const g = (await res.json()) as Pick<Scenario, 'title' | 'context' | 'segments'>
      const sc: Scenario = {
        id: 'gen-' + Date.now(), generated: true, domain: genDomain, pair, level,
        title: g.title, context: g.context, segments: g.segments, ...pairLangs[pair],
      }
      const next = [sc, ...generated]
      saveGenerated(next); setGenerated(next)
      go({ page: 'simulation', scenarioId: sc.id })
    } catch (e) {
      setError(e instanceof Error && e.name !== 'TimeoutError' && e.name !== 'TypeError' ? e.message : 'Could not reach the AI server. Check your connection and try again.')
    } finally { setBusy(false) }
  }

  // For a scenario where only one side speaks: ask the AI for the other party's answers and save a two-way copy.
  const [adding, setAdding] = useState('')
  const [failed, setFailed] = useState('')
  const addReplies = async (s: Scenario) => {
    setAdding(s.id); setError(''); setFailed('')
    try {
      const res = await fetch('/api/generate', {
        method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ pair: s.pair, repliesFor: s.segments.map(({ speaker, text }) => ({ speaker, text })) }),
        signal: AbortSignal.timeout(120000),
      })
      if (res.status === 401) throw new Error(getDemo() ? 'Adding replies is part of full access.' : 'Wrong or missing password. Enter it with the lock button at the top.')
      if (res.status === 429 || res.status === 502) throw new Error(await aiProblem(res))
      const g = res.ok ? ((await res.json()) as { context?: string; replies?: Scenario['segments'] }) : {}
      if (g.replies?.length !== s.segments.length) throw new Error('The AI could not add the replies right now. Please try again.')
      const sc: Scenario = { ...s, id: 'gen-' + Date.now(), context: g.context || s.context, segments: s.segments.flatMap((line, i) => [line, g.replies![i]]) }
      // Keep the old copy if a saved report still refers to it.
      const used = loadSessions().some((x) => x.scenarioId === s.id)
      const next = [sc, ...loadGenerated().filter((x) => used || x.id !== s.id)]
      saveGenerated(next); setGenerated(next)
      go({ page: 'simulation', scenarioId: sc.id })
    } catch (e) {
      setFailed(s.id)
      setError(e instanceof Error && e.name !== 'TimeoutError' && e.name !== 'TypeError' ? e.message : 'Could not reach the AI server. Please try again.')
    } finally { setAdding('') }
  }

  const remove = (id: string) => { const next = generated.filter((s) => s.id !== id); saveGenerated(next); setGenerated(next) }

  return (
    <section className="section">
      <div className="section-heading"><div><div className="eyebrow">SCENARIO LIBRARY</div><h2>Choose a scenario</h2></div><span className="muted">{list.length} available</span></div>
      <div className="eyebrow pair-label">LANGUAGE PAIR</div>
      <div className="chips">
        {pairs.map((p) => <button key={p.id} className={`chip ${pair === p.id ? 'on' : ''}`} onClick={() => setPair(p.id)}>{p.label}</button>)}
      </div>
      <div className="chips">
        <button className={`chip ${filter === 'all' ? 'on' : ''}`} onClick={() => setFilter('all')}>All</button>
        {domains.map((d) => <button key={d.id} className={`chip ${filter === d.id ? 'on' : ''}`} onClick={() => { setFilter(d.id); setGenDomain(d.id) }}>{d.icon} {d.name}</button>)}
      </div>

      <article className="panel gen-panel">
        <div className="eyebrow">AI-GENERATED PRACTICE</div>
        <h3>Create a new {pairs.find((p) => p.id === pair)?.label} scenario</h3>
        <div className="gen-grid">
          <label>Domain
            <select value={genDomain} onChange={(e) => setGenDomain(e.target.value as DomainId)}>{domains.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
          </label>
          <label>Level
            <select value={level} onChange={(e) => setLevel(e.target.value as (typeof levels)[number])}>{levels.map((l) => <option key={l}>{l}</option>)}</select>
          </label>
        </div>
        <label className="gen-topic">Topic (optional)
          <input value={topic} maxLength={200} placeholder="e.g. asthma attack, tenant eviction, scaffolding inspection" onChange={(e) => setTopic(e.target.value)} />
        </label>
        <button className="primary-button" onClick={generate} disabled={busy}>{busy ? 'Generating… this can take a minute' : 'Generate & start'} <span>→</span></button>
        {error && !failed && <small className="warn">{error}</small>}
      </article>

      <div className="scenario-list">
        {list.map((s) => (
          <article className="panel scenario" key={s.id}>
            <div className="eyebrow">{domainName(s.domain).toUpperCase()} · {s.level.toUpperCase()}{s.generated ? ' · AI' : ''}</div>
            <h3>{s.title}</h3>
            <p>{s.context}</p>
            <div className="meta"><span>{s.pair.replace('-', ' → ')}</span><span>{s.segments.length} segments</span></div>
            <div className="row tight">
              <button className="primary-button" onClick={() => go({ page: 'simulation', scenarioId: s.id })}>Start simulation <span>→</span></button>
              {s.generated && !s.segments.some((x) => x.back) && <button className="ghost-button" onClick={() => addReplies(s)} disabled={adding !== ''}>{adding === s.id ? 'Adding…' : '+ Add replies'}</button>}
              {s.generated && <button className="ghost-button" onClick={() => remove(s.id)}>Remove</button>}
            </div>
            {error && failed === s.id && <small className="warn">{error}</small>}
          </article>
        ))}
      </div>
    </section>
  )
}
