import { useMemo, useState } from 'react'
import { domains, domainName, pairs, scenarios } from '../data/scenarios'
import type { DomainId, PairId } from '../types'

export default function Terminology() {
  const [filter, setFilter] = useState<DomainId | 'all'>('all')
  const [pair, setPair] = useState<PairId>('EN-FR')
  const [q, setQ] = useState('')
  const [quiz, setQuiz] = useState(false)
  const [revealed, setRevealed] = useState<Set<string>>(new Set())
  const rows = useMemo(() => scenarios.flatMap((s) => s.segments.flatMap((g) => g.terms.map((t) => ({ ...(g.back ? { ...t, source: t.target, target: t.source } : t), domain: s.domain, pair: s.pair }))))
      .filter((r, i, arr) => arr.findIndex((x) => x.source === r.source && x.domain === r.domain && x.pair === r.pair) === i)
    .filter((r) => r.pair === pair && (filter === 'all' || r.domain === filter) && (r.source + r.target).toLowerCase().includes(q.toLowerCase())), [filter, q, pair])
  return (
    <section className="section">
      <div className="section-heading"><div><div className="eyebrow">TERMINOLOGY LABORATORY</div><h2>Glossary &amp; drill</h2></div><span className="muted">{rows.length} terms</span></div>
      <div className="chips">{pairs.map((p) => <button key={p.id} className={`chip ${pair === p.id ? 'on' : ''}`} onClick={() => { setPair(p.id); setRevealed(new Set()) }}>{p.label}</button>)}</div>
      <div className="chips">
        <button className={`chip ${filter === 'all' ? 'on' : ''}`} onClick={() => setFilter('all')}>All</button>
        {domains.map((d) => <button key={d.id} className={`chip ${filter === d.id ? 'on' : ''}`} onClick={() => setFilter(d.id)}>{d.name}</button>)}
        <input className="search" placeholder="Search terms…" value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="check"><input type="checkbox" checked={quiz} onChange={(e) => { setQuiz(e.target.checked); setRevealed(new Set()) }} /> Drill mode</label>
      </div>
      <div className="panel term-table">
        {rows.map((r) => {
          const key = r.pair + r.domain + r.source
          const hidden = quiz && !revealed.has(key)
          return (
            <div className="term-row" key={key}>
              <span className="term-src" dir="auto">{r.source}</span>
              {hidden ? <button className="ghost-button" onClick={() => setRevealed(new Set(revealed).add(key))}>Reveal</button> : <span className="term-tgt" dir="auto">{r.target}{r.note && <small> {r.note}</small>}</span>}
              <span className="term-dom">{domainName(r.domain)}</span>
            </div>
          )
        })}
        {rows.length === 0 && <p>No terms match.</p>}
      </div>
    </section>
  )
}
