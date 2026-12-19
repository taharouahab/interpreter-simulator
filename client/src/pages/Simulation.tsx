import { useEffect, useRef, useState } from 'react'
import { getScenario, isRtl } from '../data/scenarios'
import { assess } from '../lib/assess'
import { canListen, canSpeak, listen, speak } from '../lib/speech'
import { saveSession } from '../lib/storage'
import { getSync, syncNow } from '../lib/sync'
import type { SegmentAttempt, Session } from '../types'
import type { Route } from '../App'

type Phase = 'idle' | 'playing' | 'answering'

export default function Simulation({ scenarioId, go }: { scenarioId?: string; go: (r: Route) => void }) {
  const scenario = scenarioId ? getScenario(scenarioId) : undefined
  const [index, setIndex] = useState(0)
  const [phase, setPhase] = useState<Phase>('idle')
  const [answer, setAnswer] = useState('')
  const [attempts, setAttempts] = useState<SegmentAttempt[]>([])
  const [showText, setShowText] = useState(!canSpeak)
  const [recording, setRecording] = useState(false)
  const [busy, setBusy] = useState(false)
  const endedAt = useRef(0)
  const delay = useRef<number | null>(null)
  const typed = useRef(false)
  const stopSpeak = useRef<() => void>(() => {})
  const stopListen = useRef<() => void>(() => {})

  useEffect(() => () => { stopSpeak.current(); stopListen.current() }, [])

  if (!scenario) {
    return <section className="section"><div className="panel"><h2>Simulation room</h2><p>Pick a scenario from the library to begin.</p><button className="primary-button" onClick={() => go({ page: 'library' })}>Open scenario library <span>→</span></button></div></section>
  }
  const seg = scenario.segments[index]
  const last = index === scenario.segments.length - 1

  const markFirstInput = () => { if (delay.current === null) delay.current = Math.round((Date.now() - endedAt.current) / 100) / 10 }

  const play = () => {
    stopListen.current(); setRecording(false)
    setPhase('playing'); setAnswer(''); delay.current = null; typed.current = false
    stopSpeak.current = speak(seg.text, scenario.sourceLang, () => { endedAt.current = Date.now(); setPhase('answering') })
  }

  const toggleMic = () => {
    if (recording) { stopListen.current(); setRecording(false); return }
    setRecording(true)
    stopListen.current = listen(scenario.targetLang, (t) => { markFirstInput(); setAnswer(t) }, () => setRecording(false))
  }

  const next = async () => {
    stopListen.current(); setRecording(false)
    const all = [...attempts.filter((a) => a.segmentIndex !== index), { segmentIndex: index, answer, typed: typed.current, delaySec: delay.current ?? Math.round((Date.now() - endedAt.current) / 100) / 10 }]
    setAttempts(all)
    if (!last) { setIndex(index + 1); setPhase('idle'); setAnswer(''); delay.current = null; typed.current = false; return }
    setBusy(true)
    const assessment = await assess(scenario, all)
    const session: Session = { id: String(Date.now()), date: new Date().toISOString(), scenarioId: scenario.id, scenarioTitle: scenario.title, domain: scenario.domain, attempts: all, assessment }
    saveSession(session)
    const sync = getSync(); if (sync) void syncNow(sync)
    go({ page: 'assessment', sessionId: session.id })
  }

  return (
    <section className="section">
      <div className="section-heading"><div><div className="eyebrow">SIMULATION ROOM · {scenario.pair.replace('-', ' → ')}</div><h2>{scenario.title}</h2></div><span className="muted">Segment {index + 1} / {scenario.segments.length}</span></div>
      <div className="progress-bar"><div style={{ width: `${(index / scenario.segments.length) * 100}%` }} /></div>
      <p className="context">{scenario.context}</p>

      <article className="panel stage">
        <div className="speaker"><div className={`speaker-dot ${phase === 'playing' ? 'live' : ''}`}>🔊</div><div><strong>{seg.speaker}</strong><small>{phase === 'playing' ? 'Speaking… take notes' : phase === 'answering' ? 'Your turn to interpret' : 'Listen, then interpret'}</small></div></div>
        {showText && <blockquote dir={isRtl(scenario.sourceLang) ? 'rtl' : 'ltr'}>{seg.text}</blockquote>}
        <div className="row">
          <button className="primary-button" onClick={play} disabled={phase === 'playing' || busy}>{phase === 'idle' ? '▶ Play speaker' : '↻ Replay'}</button>
          {canSpeak && <label className="check"><input type="checkbox" checked={showText} onChange={(e) => setShowText(e.target.checked)} /> Show transcript</label>}
        </div>
        {!canSpeak && <small className="warn">Your browser has no speech synthesis, so the transcript is shown instead.</small>}

        <label className="field-label" htmlFor="ans">Your interpretation ({scenario.targetLang.slice(0, 2).toUpperCase()})</label>
        <textarea id="ans" rows={4} dir={isRtl(scenario.targetLang) ? 'rtl' : 'ltr'} lang={scenario.targetLang} value={answer} disabled={phase !== 'answering' || busy} placeholder={phase === 'answering' ? 'Speak with the microphone or type…' : 'Play the speaker first'}
          onChange={(e) => { typed.current = true; markFirstInput(); setAnswer(e.target.value) }} />
        <div className="row">
          {canListen && <button className={`ghost-button ${recording ? 'rec' : ''}`} onClick={toggleMic} disabled={phase !== 'answering' || busy}>{recording ? '■ Stop recording' : '🎙 Dictate'}</button>}
          <button className="primary-button" onClick={next} disabled={phase !== 'answering' || busy}>{busy ? 'Assessing…' : last ? 'Finish & assess' : 'Next segment'} <span>→</span></button>
        </div>
      </article>
    </section>
  )
}
