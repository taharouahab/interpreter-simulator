import { chosenVoice } from './voicePrefs'
import { authHeaders } from './auth'

export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

/** Who is talking: the requester (doctor, officer...) and the other party each have a fixed voice; 'F' marks a woman. */
export type Who = 'requester' | 'requesterF' | 'other' | 'otherF' | 'operator'
/** How a speaker sounds on a harder call. */
export type Mood = 'calm' | 'upset' | 'hesitant'

const MALE = /\b(male|man|homme|masculin|thomas|daniel|james|george|henri|jean|paul|mathieu|david|maged|tarik|hamed|naayf|majed|ahmed|omar|mohamed|reed|rishi|fred|alex|google uk english male)\b/i
const FEMALE = /\b(female|femme|woman|f[eé]minin|amelie|amélie|audrey|marie|julie|virginie|samantha|karen|moira|tessa|kate|serena|zoe|victoria|laila|salma|zira|hazel|susan|google uk english female)\b/i
/** Phones list their voices late. Wait (briefly) for the list so the first line does not use a different voice from the rest. */
let waited = false // wait at most once: a device with no voices at all should not be slowed on every line
function voicesReady(): Promise<void> {
  if (!canSpeak || waited || window.speechSynthesis.getVoices().length > 0) return Promise.resolve()
  waited = true
  return new Promise((resolve) => {
    const done = () => { window.speechSynthesis.removeEventListener('voiceschanged', done); clearTimeout(t); resolve() }
    const t = setTimeout(done, 1500)
    window.speechSynthesis.addEventListener('voiceschanged', done)
  })
}

type Pick = { v: SpeechSynthesisVoice | null; pitch: number }
const picks = new Map<string, Pick>()
/** Best installed device voice for this speaker, chosen once and then kept for the whole session so a speaker never changes voice. */
function pickVoice(lang: string, who: Who): Pick {
  const l2 = lang.slice(0, 2).toLowerCase()
  const key = l2 + '|' + who
  const hit = picks.get(key)
  if (hit) return hit
  const all = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith(l2))
  if (all.length === 0) return { v: null, pitch: who === 'requester' ? 0.8 : who === 'otherF' || who === 'operator' ? 1.25 : 1.12 } // voice list not loaded yet: do not cache
  const men = all.filter((v) => MALE.test(v.name) && !FEMALE.test(v.name))
  const female = all.filter((v) => FEMALE.test(v.name))
  let v: SpeechSynthesisVoice | null
  if (who === 'otherF' || who === 'operator') v = female[1] ?? female[0] ?? null
  else if (who === 'requesterF') v = female[0] ?? null
  else if (who === 'requester') v = men[0] ?? null
  else v = men[1] ?? men[0] ?? null
  // Same voice for two speakers, or no way to tell the genders apart: separate them by pitch.
  const shared = who === 'other' && !!v && v === (men[0] ?? null)
  const pitch = who === 'requester' ? (v ? 0.88 : 0.8) : who === 'otherF' || who === 'requesterF' || who === 'operator' ? (v ? 1.05 : 1.25) : (shared ? 1.15 : v ? 1 : 1.12)
  const out = { v, pitch }
  picks.set(key, out)
  return out
}

export function speak(text: string, lang: string, onEnd: () => void, rate = 0.95, who: Who = 'other', mood: Mood = 'calm'): () => void {
  if (!canSpeak) { onEnd(); return () => {} }
  let cancelled = false, done = false
  let timer: ReturnType<typeof setTimeout> | undefined
  const finish = () => { if (!done) { done = true; clearTimeout(timer); onEnd() } }
  void voicesReady().then(() => {
    if (cancelled) return
    window.speechSynthesis.cancel()
    // Hesitant speakers pause after commas; upset speakers sound higher and tenser.
    const u = new SpeechSynthesisUtterance((mood === 'hesitant' ? text.replace(/([,;:،؛])\s/g, '$1 … ') : text).replace(/[\u064B\u064C\u064D](?=[\u0627\u0649]?(?:\s|[.,;:!?؟،؛…]|$))/g, ''))
    u.lang = lang
    u.rate = rate
    const { v, pitch } = pickVoice(lang, who)
    if (v) u.voice = v
    u.pitch = Math.min(2, Math.max(0.1, pitch + (mood === 'upset' ? 0.18 : mood === 'hesitant' ? -0.05 : 0)))
    // Some browsers never fire onend; fall back to an estimated duration.
    timer = setTimeout(finish, text.split(/\s+/).length * 600 + 4000)
    u.onend = finish
    u.onerror = finish
    window.speechSynthesis.speak(u)
  })
  return () => { cancelled = true; done = true; clearTimeout(timer); window.speechSynthesis.cancel() }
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

function fetchClip(text: string, lang: string, who: Who, mood: Mood = 'calm', voiceName?: string): Promise<string | null> {
  const voice = voiceName ?? chosenVoice(who)
  const key = lang.slice(0, 2) + '|' + who + '|' + (voice ?? '') + '|' + mood + '|' + text
  const hit = clips.get(key)
  if (hit) return hit
  const p = (async () => {
    // One retry for a passing problem, so a single failed line does not switch that speaker to a different (device) voice.
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetch('/api/speak', {
          method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeaders() },
          body: JSON.stringify({ text, lang, who, mood, voice }), signal: AbortSignal.timeout(20000),
        })
        if (res.status === 401) { betterOff = true; lastIssue = 'password needed: tap Unlock AI or Try the demo'; return null }
        if (res.status === 503 || res.status === 404) { betterOff = true; lastIssue = 'voice is not set up on the server'; return null }
        if (res.status === 429) { lastIssue = 'daily voice limit reached'; return null }
        if (res.status === 400) { lastIssue = 'line rejected'; return null }
        if (res.status >= 500) { const j = (await res.json().catch(() => ({}))) as { reason?: string }; lastIssue = j.reason ?? 'server error' }
        if (res.ok) {
          const j = (await res.json()) as { audio?: string }
          if (j.audio) return 'data:audio/wav;base64,' + j.audio
        }
      } catch { lastIssue = 'no connection'; /* try again */ }
      await new Promise((r) => setTimeout(r, 700))
    }
    return null
  })()
  clips.set(key, p)
  void p.then((v) => { if (!v) clips.delete(key) })
  return p
}

// What happened with the natural voice, so the app can tell the user why a phone voice is being used.
let lastIssue = ''
let lastPrep = { arabic: 0, failed: false } // 'arabic' counts every natural-voice line prepared, in any language
export function voiceNote(): string {
  if (lastPrep.arabic === 0) return ''
  if (!betterOff && !lastPrep.failed) return '🔊 Natural voices are ready.'
  return `🔈 The natural voice is unavailable${lastIssue ? ` (${lastIssue})` : ''}. Your phone's own voices will be used, and they may not match the speaker's gender.`
}

// Natural (server) voices are used for every language, because phone voices cannot be chosen by gender on most phones.
const wantsBetter = (lang: string) => /^(ar|fr|en)/i.test(lang) && !betterOff

const MAX_WAIT = 9000

// A speaker must keep one voice for the whole call. All natural-voice lines are prepared before the call starts;
// if any line of a speaker cannot be prepared, that speaker uses the device voice for the entire call (never a mix).
const deviceOnly = new Set<Who>()
const preps = new Map<Who, Promise<void>>()
export function prepareVoices(lines: { text: string; lang: string; who: Who; mood?: Mood }[]): Promise<void> {
  deviceOnly.clear(); if (!betterOff) lastIssue = ''
  preps.clear()
  const natural = wantsBetter('en') ? lines.filter((l) => wantsBetter(l.lang)) : []
  lastPrep = { arabic: natural.length, failed: false }
  // Each speaker is prepared on its own, so a line only waits for its own speaker's other lines.
  for (const who of new Set(natural.map((l) => l.who))) {
    const queue = natural.filter((l) => l.who === who)
    const worker = async () => { for (;;) { const l = queue.shift(); if (!l || deviceOnly.has(l.who)) return; if (!(await fetchClip(l.text, l.lang, l.who, l.mood))) deviceOnly.add(l.who) } }
    preps.set(who, Promise.all([worker(), worker()]).then(() => undefined))
  }
  const all = Promise.all([...preps.values()]).then(() => { lastPrep.failed = deviceOnly.size > 0 })
  return all
}

/** Start fetching the next line's audio while the trainee is still interpreting. */
export function warmVoice(text: string, lang: string, who: Who = 'other', mood: Mood = 'calm') { if (wantsBetter(lang)) void fetchClip(text, lang, who, mood) }

/** Play a real recording. Only if the file cannot be played does it fall back to the machine voice for that line. */
function playRecording(clip: string, text: string, lang: string, onEnd: () => void, rate: number, who: Who, mood: Mood): () => void {
  let stopped = false
  let audio: HTMLAudioElement | null = new Audio(clip)
  let fallback: (() => void) | null = null
  const finish = () => { if (!stopped) { stopped = true; onEnd() } }
  const failed = () => { audio = null; if (!stopped) fallback = speak(text, lang, finish, rate, who, mood) }
  audio.playbackRate = Math.min(2, Math.max(0.5, rate / 0.95))
  audio.onended = finish
  audio.onerror = failed
  audio.play().catch(failed)
  return () => { stopped = true; audio?.pause(); fallback?.() }
}

/** Speak with the natural voice when available (Arabic), otherwise with the device voice. */
export function speakNice(text: string, lang: string, onEnd: () => void, rate = 0.95, who: Who = 'other', mood: Mood = 'calm', clip?: string): () => void {
  if (clip) return playRecording(clip, text, lang, onEnd, rate, who, mood)
  if (!wantsBetter(lang)) return speak(text, lang, onEnd, rate, who, mood)
  let stopped = false
  let audio: HTMLAudioElement | null = null
  let fallback: (() => void) | null = null
  let watchdog: ReturnType<typeof setTimeout> | undefined
  const finish = () => { if (!stopped) { stopped = true; clearTimeout(watchdog); onEnd() } }
  const phoneVoice = () => { audio = null; if (!stopped && !fallback) fallback = speak(text, lang, finish, rate, who, mood) }
  // The call never waits long for the natural voice: after MAX_WAIT this speaker moves to the phone voice for the rest of the call.
  let gaveUp = false
  const wait = setTimeout(() => { gaveUp = true; deviceOnly.add(who); lastIssue = 'it took too long'; lastPrep.failed = true; phoneVoice() }, MAX_WAIT)
  const mine = preps.get(who)
  void (mine ?? Promise.resolve()).then(() => {
    if (stopped || gaveUp) return null
    if (deviceOnly.has(who) || !wantsBetter(lang)) return ''
    return fetchClip(text, lang, who, mood)
  }).then((src) => {
    clearTimeout(wait)
    if (stopped || gaveUp || src === null) { if (!stopped && !gaveUp && src === null) { deviceOnly.add(who); phoneVoice() } return }
    if (!src) { deviceOnly.add(who); phoneVoice(); return }
    audio = new Audio(src)
    audio.playbackRate = Math.min(2, Math.max(0.5, rate / 0.95))
    audio.onended = finish
    audio.onerror = phoneVoice
    // Some phones never report the end of a clip: move on once it is clearly over.
    audio.onplaying = () => { const d = audio?.duration; if (d && Number.isFinite(d)) watchdog = setTimeout(finish, (d / (audio?.playbackRate || 1)) * 1000 + 3000) }
    audio.play().catch(phoneVoice)
  })
  return () => { stopped = true; clearTimeout(wait); clearTimeout(watchdog); audio?.pause(); fallback?.() }
}

/** Voices page: play a short sample in a chosen voice. Reports why it failed when it does. */
export async function auditionVoice(voice: string, who: Who, lang: string, text: string): Promise<{ ok: boolean; reason?: string }> {
  lastIssue = ''
  const src = await fetchClip(text, lang, who, 'calm', voice)
  if (!src) return { ok: false, reason: lastIssue || 'the natural voice could not be loaded' }
  await new Promise<void>((resolve) => {
    const a = new Audio(src)
    a.onended = () => resolve()
    a.onerror = () => resolve()
    a.play().catch(() => resolve())
  })
  return { ok: true }
}
