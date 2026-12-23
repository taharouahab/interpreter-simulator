import { authHeaders } from './auth'

export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

/** Who is talking: the requester (doctor, officer...) is a man; the other party has a different voice. 'otherF' is a woman. */
export type Who = 'requester' | 'other' | 'otherF'

const MALE = /\b(male|man|homme|masculin|thomas|daniel|james|george|henri|jean|paul|mathieu|david|maged|tarik|hamed|naayf|majed|ahmed|omar|mohamed|reed|rishi|fred|alex|google uk english male)\b/i
const FEMALE = /\b(female|femme|woman|f[eé]minin|amelie|amélie|audrey|marie|julie|virginie|samantha|karen|moira|tessa|kate|serena|zoe|victoria|laila|salma|zira|hazel|susan|google uk english female)\b/i
/** Best installed device voice for this speaker. Returns null when the device offers no way to tell the genders apart. */
function pickVoice(lang: string, who: Who): SpeechSynthesisVoice | null {
  const all = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith(lang.slice(0, 2).toLowerCase()))
  const male = all.filter((v) => MALE.test(v.name) && !FEMALE.test(v.name))
  const female = all.filter((v) => FEMALE.test(v.name))
  const men = male.length ? male : []
  if (who === 'otherF') return female[0] ?? null
  if (who === 'requester') return men[0] ?? null
  return (men[1] ?? men[0]) ?? null
}

export function speak(text: string, lang: string, onEnd: () => void, rate = 0.95, who: Who = 'other'): () => void {
  if (!canSpeak) { onEnd(); return () => {} }
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = lang
  u.rate = rate
  const v = pickVoice(lang, who)
  if (v) u.voice = v
  // When no matching voice exists, pitch still separates the speakers: deeper for the requester, higher for the other party.
  u.pitch = who === 'requester' ? (v ? 0.9 : 0.8) : who === 'otherF' ? (v ? 1.1 : 1.25) : (v ? 1 : 1.12)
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

function fetchClip(text: string, lang: string, who: Who): Promise<string | null> {
  const key = lang.slice(0, 2) + '|' + who + '|' + text
  const hit = clips.get(key)
  if (hit) return hit
  const p = (async () => {
    try {
      const res = await fetch('/api/speak', {
        method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ text, lang, who }), signal: AbortSignal.timeout(20000),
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
export function warmVoice(text: string, lang: string, who: Who = 'other') { if (wantsBetter(lang)) void fetchClip(text, lang, who) }

/** Speak with the natural voice when available (Arabic), otherwise with the device voice. */
export function speakNice(text: string, lang: string, onEnd: () => void, rate = 0.95, who: Who = 'other'): () => void {
  if (!wantsBetter(lang)) return speak(text, lang, onEnd, rate, who)
  let stopped = false
  let audio: HTMLAudioElement | null = null
  let fallback: (() => void) | null = null
  const finish = () => { if (!stopped) { stopped = true; onEnd() } }
  void fetchClip(text, lang, who).then((src) => {
    if (stopped) return
    if (!src) { fallback = speak(text, lang, finish, rate, who); return }
    audio = new Audio(src)
    audio.playbackRate = Math.min(2, Math.max(0.5, rate / 0.95))
    audio.onended = finish
    audio.onerror = () => { audio = null; if (!stopped) fallback = speak(text, lang, finish, rate, who) }
    audio.play().catch(() => { audio = null; if (!stopped) fallback = speak(text, lang, finish, rate, who) })
  })
  return () => { stopped = true; audio?.pause(); fallback?.() }
}
