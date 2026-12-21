import { useEffect, useRef, useState } from 'react'
import { authHeaders } from '../lib/auth'
import { canRecord, startRecording, toWavBase64 } from '../lib/recorder'
import { canListen, listen } from '../lib/speech'
import { setTake, type TakeKind } from '../lib/takes'

interface Props { id: string; value: string; onChange: (t: string) => void; placeholder: string; example: string; disabled?: boolean; lang?: string; kind: TakeKind; auto?: boolean; onAuto?: (text: Promise<string>) => void }

/** Record your own voice, hear it back, and get an editable transcript for the protocol checklist. */
export default function ScriptRecorder({ id, value, onChange, placeholder, example, disabled, lang = 'EN', kind, auto = false, onAuto }: Props) {
  const [recording, setRecording] = useState(false)
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [showExample, setShowExample] = useState(false)
  const stop = useRef<() => void>(() => {})
  const urlRef = useRef('')
  const startedRef = useRef(false)
  // How long you must be quiet before the call moves on: 3 s after the opening, 1.8 s after the closing.
  const quietMs = kind === 'opening' ? 3000 : 1800
  const silenceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const autoRef = useRef(auto); autoRef.current = auto
  const onAutoRef = useRef(onAuto); onAutoRef.current = onAuto

  useEffect(() => () => { stop.current(); clearTimeout(silenceRef.current) }, [])

  const transcribe = async (blob: Blob): Promise<string> => {
    setBusy(true); setMsg('')
    let result = ''
    try {
      const audio = await toWavBase64(blob)
      const res = await fetch('/api/transcribe', { method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeaders() }, body: JSON.stringify({ audio }), signal: AbortSignal.timeout(30000) })
      if (res.status === 401) setMsg('Unlock AI (lock button at the top) to transcribe automatically, or type what you said below.')
      else if (res.status === 429) setMsg('Daily AI limit reached. Type what you said below.')
      else if (!res.ok) setMsg('Could not transcribe this time. Type what you said below.')
      else {
        const { text } = (await res.json()) as { text?: string }
        if (text) { result = text; onChange(text); setMsg('Check the transcript and correct it if needed.') } else setMsg('No speech detected. Record again, or type your script.')
      }
    } catch { setMsg('Could not transcribe this time. Type what you said below.') } finally { setBusy(false) }
    return result
  }

  const toggle = async () => {
    if (recording) { stop.current(); return }
    setMsg('')
    try {
      stop.current = await startRecording((rec) => {
        setRecording(false)
        urlRef.current = rec.url; setUrl(rec.url); setTake(kind, rec.url)
        // Hands-free: the call moves on the moment your voice ends; the transcript finishes in the background.
        const pending = transcribe(rec.blob)
        if (autoRef.current) onAutoRef.current?.(pending)
      }, 40000, auto ? quietMs : 0)
      setRecording(true)
    } catch { setMsg('Microphone not available. Allow microphone access in your browser, or type your script.') }
  }

  // Browsers without recording fall back to plain dictation.
  const dictate = () => {
    if (recording) { stop.current(); setRecording(false); return }
    setRecording(true)
    stop.current = listen('en-US', (t) => {
      onChange(t)
      clearTimeout(silenceRef.current)
      if (autoRef.current) silenceRef.current = setTimeout(() => { stop.current(); setRecording(false); if (t.trim()) onAutoRef.current?.(Promise.resolve(t.trim())) }, quietMs)
    }, () => setRecording(false))
  }

  // Hands-free: the mic opens by itself when the script screen appears.
  useEffect(() => {
    if (!auto || disabled || startedRef.current || !(canRecord || canListen)) return
    const t = setTimeout(() => { if (startedRef.current) return; startedRef.current = true; void (canRecord ? toggle() : dictate()) }, 700)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, disabled])

  return (
    <>
      {(() => {
        const can = canRecord || canListen
        const status = busy ? 'Transcribing…' : recording ? (auto ? 'Listening… just stop speaking when you are done' : 'Speaking… tap when you are done') : !can ? 'Type your script below' : url ? 'Tap to record again' : 'Your turn: tap to speak'
        const inner = <><div className={`speaker-dot ${recording ? 'live' : ''}`}>🎙</div><div><strong>Interpreter · {lang}</strong><small>{status}</small></div></>
        return can
          ? <button type="button" className="speaker speaker-btn" onClick={canRecord ? toggle : dictate} disabled={disabled || busy} aria-pressed={recording}>{inner}</button>
          : <div className="speaker">{inner}</div>
      })()}
      <div className="row">
        <button className="ghost-button" onClick={() => setShowExample(!showExample)}>{showExample ? 'Hide example' : 'Show example'}</button>
      </div>
      {showExample && <blockquote>{example}</blockquote>}
      {url && <div className="hear"><small className="muted">Hear yourself</small><audio controls src={url} /></div>}
      {busy && <small className="muted" role="status">Transcribing…</small>}
      {msg && <small className="muted" role="status">{msg}</small>}
      <label className="field-label" htmlFor={id}>Transcript (you can edit it)</label>
      <textarea id={id} rows={3} lang="en" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} disabled={disabled} />
    </>
  )
}
