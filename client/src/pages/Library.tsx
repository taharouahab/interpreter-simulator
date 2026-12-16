import { useState } from 'react'
import { domains, domainName, pairs, scenarios } from '../data/scenarios'
import type { DomainId, PairId } from '../types'
import type { Route } from '../App'

export default function Library({ go, domain, pair: initialPair }: { go: (r: Route) => void; domain?: DomainId; pair?: PairId }) {
  const [filter, setFilter] = useState<DomainId | 'all'>(domain ?? 'all')
  const [pair, setPair] = useState<PairId>(initialPair ?? 'EN-FR')
  const list = scenarios.filter((s) => s.pair === pair && (filter === 'all' || s.domain === filter))
  return (
    <section className="section">
      <div className="section-heading"><div><div className="eyebrow">SCENARIO LIBRARY</div><h2>Choose a scenario</h2></div><span className="muted">{list.length} available</span></div>
      <div className="eyebrow pair-label">LANGUAGE PAIR</div>
      <div className="chips">
        {pairs.map((p) => <button key={p.id} className={`chip ${pair === p.id ? 'on' : ''}`} onClick={() => setPair(p.id)}>{p.label}</button>)}
      </div>
      <div className="chips">
        <button className={`chip ${filter === 'all' ? 'on' : ''}`} onClick={() => setFilter('all')}>All</button>
        {domains.map((d) => <button key={d.id} className={`chip ${filter === d.id ? 'on' : ''}`} onClick={() => setFilter(d.id)}>{d.icon} {d.name}</button>)}
      </div>
      <div className="scenario-list">
        {list.map((s) => (
          <article className="panel scenario" key={s.id}>
            <div className="eyebrow">{domainName(s.domain).toUpperCase()} · {s.level.toUpperCase()}</div>
            <h3>{s.title}</h3>
            <p>{s.context}</p>
            <div className="meta"><span>{s.pair.replace('-', ' → ')}</span><span>{s.segments.length} segments</span></div>
            <button className="primary-button" onClick={() => go({ page: 'simulation', scenarioId: s.id })}>Start simulation <span>→</span></button>
          </article>
        ))}
      </div>
    </section>
  )
}
