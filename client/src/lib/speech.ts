import { authHeaders } from './auth'

export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

export function speak(text: string, lang: string, onEnd: () => void, rate = 0.95): () => void {
  if (!canSpeak) { onEnd(); return () => {} }
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = lang
  u.rate = rate
  let done = false
  // Some browsers never fire onend; fall back to an estimated duration.
  const timer = setTimeout(() => finish(), text.split(/\s+/).length * 600 + 4000)
  const finish = () => { if (!done) { done = true; clearTimeout(timer); onEnd() } }
  u.onend = finish
  u.onerror = finish
  window.speechSynthesis.speak(u)
  return () => { done = true; clearTimeout(timer); window.speechSynthesis.cancel() }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Rec = any
const Ctor = typeof window !== 'undefined'
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ? ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition) : undefined

export const canListen = !!Ctor

export function listen(lang: string, onText: (t: string) => void, onEnd: () => void): () => void {
  if (!Ctor) { onEnd(); return () => {} }
  const r: Rec = new Ctor()
  r.lang = lang
  r.continuous = true
  r.interimResults = true
  r.onresult = (e: Rec) => {
    let t = ''
    for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript + ' '
    onText(t.trim())
  }
  r.onend = onEnd
  r.onerror = onEnd
  r.start()
  return () => { try { r.stop() } catch { /* ignore */ } }
}

/** True when the device has no installed voice for this language (so the transcript should be shown). Unknown counts as available. */
export function lacksVoice(lang: string): boolean {
  if (!canSpeak) return true
  const v = window.speechSynthesis.getVoices()
  return v.length > 0 && !v.some((x) => x.lang.toLowerCase().startsWith(lang.slice(0, 2).toLowerCase()))
}

// ---- Natural voice from the server (Arabic lines). Falls back to the device voice on any problem. ----
const clips = new Map<string, Promise<string | null>>()
let betterOff = false

function fetchClip(text: string, lang: string): Promise<string | null> {
  const key = lang.slice(0, 2) + '|' + text
  const hit = clips.get(key)
  if (hit) return hit
  const p = (async () => {
    try {
      const res = await fetch('/api/speak', {
        method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ text, lang }), signal: AbortSignal.timeout(20000),
      })
      if (res.status === 401 || res.status === 503 || res.status === 404) betterOff = true
      if (!res.ok) return null
      const j = (await res.json()) as { audio?: string }
      return j.audio ? 'data:audio/wav;base64,' + j.audio : null
    } catch { return null }
  })()
  clips.set(key, p)
  void p.then((v) => { if (!v) clips.delete(key) })
  return p
}

const wantsBetter = (lang: string) => lang.toLowerCase().startsWith('ar') && !betterOff

/** Start fetching the next line's audio while the trainee is still interpreting. */
export function warmVoice(text: string, lang: string) { if (wantsBetter(lang)) void fetchClip(text, lang) }

/** Speak with the natural voice when available (Arabic), otherwise with the device voice. */
export function speakNice(text: string, lang: string, onEnd: () => void, rate = 0.95): () => void {
  if (!wantsBetter(lang)) return speak(text, lang, onEnd, rate)
  let stopped = false
  let audio: HTMLAudioElement | null = null
  let fallback: (() => void) | null = null
  const finish = () => { if (!stopped) { stopped = true; onEnd() } }
  void fetchClip(text, lang).then((src) => {
    if (stopped) return
    if (!src) { fallback = speak(text, lang, finish, rate); return }
    audio = new Audio(src)
    audio.playbackRate = Math.min(2, Math.max(0.5, rate / 0.95))
    audio.onended = finish
    audio.onerror = () => { audio = null; if (!stopped) fallback = speak(text, lang, finish, rate) }
    audio.play().catch(() => { audio = null; if (!stopped) fallback = speak(text, lang, finish, rate) })
  })
  return () => { stopped = true; audio?.pause(); fallback?.() }
}
