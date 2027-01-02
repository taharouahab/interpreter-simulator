import { HeadsetIcon, PhoneIcon } from '../components/Icons'
import { useEffect, useRef, useState } from 'react'
import { getScenario, isRtl } from '../data/scenarios'
import { assess } from '../lib/assess'
import ScriptRecorder from '../components/ScriptRecorder'
import { clearTakes } from '../lib/takes'
import { canListen, canSpeak, lacksVoice, listen, prepareVoices, speakNice, voiceNote, warmVoice } from '../lib/speech'
import type { Mood } from '../lib/speech'
import { clipUrl, lineKey, loadRecordings } from '../lib/recorded'
import { requesterWho } from '../data/speakers'
import { askExample, checkClosing, checkBothLanguages, checkOperator, operatorExample, closingExample, openingExample, speechLangName, type ClosingLang, type SpeechLang } from '../lib/protocol'
import { getHandsFree, setHandsFree, getProfile, getProtocolOn, setProfile, setProtocolOn } from '../lib/profile'
import { saveSession } from '../lib/storage'
import { getSync, syncNow } from '../lib/sync'
import { startNoise } from '../lib/noise'
import type { Conditions, ProtocolResult, SegmentAttempt, Session } from '../types'
import type { Route } from '../App'

type Phase = 'idle' | 'playing' | 'answering'
type Stage = 'incoming' | 'operator' | 'opening' | 'segments' | 'closing'

const AGENCY: Record<string, string> = {
  medical: 'City General Hospital · Patient services',
  legal: 'Metropolitan Police · Custody suite',
  community: 'Riverside Community Services',
  hse: 'Northfield Industrial Site · Safety office',
}
// Calls that come from somewhere else than their domain's usual place.
const AGENCY_FOR: Record<string, string> = {
  'legal-bail': 'City Magistrates’ Court · Courtroom 2',
  'comm-asylum': 'Immigration Service · Interview unit',
}
const agencyOf = (id: string, domain: string) => AGENCY_FOR[id.replace(/(-fr)?-ar$/, '')] ?? AGENCY[domain]
const CONDITIONS: { id: Conditions; label: string; hint: string }[] = [
  { id: 'clear', label: 'Clear line', hint: 'Normal pace, good connection' },
  { id: 'fast', label: 'Fast speaker', hint: 'The speakers talk quickly' },
  { id: 'noisy', label: 'Noisy line', hint: 'Background noise on the line' },
  { id: 'upset', label: 'Upset speaker', hint: 'The other party is stressed or angry throughout: stay calm, keep to first person' },
  { id: 'hesitant', label: 'Hesitant speaker', hint: 'The other party is slow and unsure, with pauses: do not fill the gaps' },
  { id: 'mixed', label: 'Mixed', hint: 'Conditions change during the call' },
]
// Upset and hesitant describe the other party for the WHOLE call, so each person keeps one voice and one tone. Mixed only varies speed and line noise.
// The agency's operator (a woman, with her own voice). She speaks the caller's language: English, or French on French → Arabic calls.
// The interpreter greets her first, then she puts the caller through.
const FRENCH_ROLE: Record<string, string> = {
  Doctor: 'le médecin', Officer: "l'agent de police", 'Social worker': "l'assistante sociale", Supervisor: 'le superviseur',
  Surgeon: 'le chirurgien', Administrator: 'la responsable administrative', 'Safety officer': 'la responsable de la sécurité',
  Judge: 'le juge', 'Immigration officer': "l'agente de l'immigration", 'First aider': 'la secouriste',
}
const operatorLine = (role: string, lang: ClosingLang) => lang === 'fr'
  ? `Merci, interprète. Ici l'opératrice. Un instant, s'il vous plaît. Je vous mets en relation avec ${FRENCH_ROLE[role] ?? 'votre interlocuteur'}.`
  : `Thank you, interpreter. This is the operator. One moment, please. I'll connect you to the ${role.toLowerCase()}.`
// What the requester says when asked whether there is anything else, in the requester's own language.
const REPLIES: Record<string, string> = { en: "There's nothing else. Thank you, interpreter.", fr: "Non, c'est tout. Merci, interprète." }
// A woman's closing line is worded slightly differently so that her recording (a different voice) never shares a file with the man's.
const REPLIES_F: Record<string, string> = { en: "There is nothing else. Thank you, interpreter.", fr: "Non, c'est tout. Merci beaucoup, interprète." }
// What the caller says once, right after the interpreter has answered and given the opening script (a woman's wording differs slightly, so her recording is a different file).
// Set to true to add a one-time spoken introduction from the caller at the start of the call (off for now).
const INTRO = false
const introLine = (domain: string, lang: string, who: string) => {
  if (!INTRO) return ''
  const org = (AGENCY[domain] ?? '').split(' · ')[0]
  if (!org) return ''
  const f = who === 'requesterF'
  return lang.startsWith('fr')
    ? (f ? `Bonjour, ici ${org}. Il me faut un interprète pour cet appel.` : `Bonjour, ici ${org}. J'ai besoin d'un interprète pour cet appel.`)
    : (f ? `Hello, ${org} speaking. I need an interpreter for this call.` : `Hello, this is ${org}. I need an interpreter for this call.`)
}
const MIXED: Conditions[] = ['clear', 'fast', 'noisy']
const condFor = (c: Conditions, i: number, back?: boolean): Conditions => (c === 'mixed' ? MIXED[i % MIXED.length] : (c === 'upset' || c === 'hesitant') && !back ? 'clear' : c)
const moodOf = (c: Conditions): Mood => (c === 'upset' ? 'upset' : c === 'hesitant' ? 'hesitant' : 'calm')
const callerId = (id: string) => '+44 7700 900' + String(Array.from(id).reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 1000, 7)).padStart(3, '0')

export default function Simulation({ scenarioId, go }: { scenarioId?: string; go: (r: Route) => void }) {
  const scenario = scenarioId ? getScenario(scenarioId) : undefined
  const [index, setIndex] = useState(0)
  const [phase, setPhase] = useState<Phase>('idle')
  const [answer, setAnswer] = useState('')
  const [attempts, setAttempts] = useState<SegmentAttempt[]>([])
  const [showText, setShowText] = useState(!canSpeak)
  const [recording, setRecording] = useState(false)
  const [busy, setBusy] = useState(false)
  const [protocolOn, setProtocolOnState] = useState(getProtocolOn)
  const [stage, setStage] = useState<Stage>('incoming')
  const [profile, setProfileState] = useState(getProfile)
  const [openText, setOpenText] = useState('')
  const [opText, setOpText] = useState('')
  const [opStep, setOpStep] = useState<'greet' | 'connect'>('greet')
  // During the introduction: has the interpreter moved on from the requester to the other party?
  const [onSecond, setOnSecond] = useState(false)
  const [closeText, setCloseText] = useState('')
  const [askText, setAskText] = useState('')
  const [closeStep, setCloseStep] = useState<'ask' | 'reply' | 'end'>('ask')
  const askP = useRef<Promise<string>>(Promise.resolve(''))
  const [conditions, setConditions] = useState<Conditions>('clear')
  const [voiceMsg, setVoiceMsg] = useState('')
  const reqWho = scenario ? requesterWho(scenario.id) : 'requester'
  const REQUESTER_REPLY = (reqWho === 'requesterF' ? REPLIES_F : REPLIES)[scenario?.sourceLang.slice(0, 2) ?? 'en'] ?? REPLIES.en
  const replyLang = scenario?.sourceLang ?? 'en-GB'
  const intro = scenario ? introLine(scenario.domain, scenario.sourceLang, reqWho) : ''
  const introDone = useRef(false)
  const [recKeys, setRecKeys] = useState<Set<string>>(new Set())
  useEffect(() => { void loadRecordings().then(setRecKeys) }, [])
  // A speaker uses real recordings only when EVERY line of that speaker in this scenario is recorded, so one person never switches between a real voice and a machine voice.
  const rec = (() => {
    const need = { requester: [lineKey(replyLang, REQUESTER_REPLY), ...(intro ? [lineKey(replyLang, intro)] : [])], other: [] as string[] }
    for (const s of scenario?.segments ?? []) (s.back ? need.other : need.requester).push(lineKey(s.back ? scenario!.targetLang : scenario!.sourceLang, s.text))
    return { requester: scenario !== undefined && need.requester.every((k) => recKeys.has(k)), other: scenario !== undefined && conditions !== 'upset' && conditions !== 'hesitant' && need.other.length > 0 && need.other.every((k) => recKeys.has(k)) }
  })()
  const [elapsed, setElapsed] = useState(0)
  const callStart = useRef(0)
  const helps = useRef({ repeat: 0, slow: 0 })
  const stopNoise = useRef<() => void>(() => {})
  const operatorP = useRef<Promise<ProtocolResult | undefined>>(Promise.resolve(undefined))
  const openingP = useRef<Promise<ProtocolResult | undefined>>(Promise.resolve(undefined))
  const endedAt = useRef(0)
  const delay = useRef<number | null>(null)
  const typed = useRef(false)
  const stopSpeak = useRef<() => void>(() => {})
  const stopListen = useRef<() => void>(() => {})
  const answerRef = useRef('')
  const autoRef = useRef(false)
  const playRef = useRef<() => void>(() => {})
  const silenceTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const advancing = useRef(false)
  const micOn = useRef(false)
  const [handsFree, setHandsFreeState] = useState(getHandsFree)
  const handsFreeRef = useRef(handsFree)
  handsFreeRef.current = handsFree

  // The microphone reports "ended" a moment after it is stopped. These two stop that late report from finishing a call twice,
  // or from carrying on after the trainee has left the screen.
  const gone = useRef(false)
  const finished = useRef(false)
  // Each time the microphone opens it gets a number; anything it reports after you have started typing or moved on is ignored.
  const micId = useRef(0)
  useEffect(() => {
    gone.current = false
    return () => { gone.current = true; stopSpeak.current(); stopListen.current(); stopNoise.current(); clearTimeout(silenceTimer.current) }
  }, [])
  useEffect(() => {
    if (stage !== 'segments') return
    if (!callStart.current) callStart.current = Date.now()
    const t = setInterval(() => setElapsed(Math.round((Date.now() - callStart.current) / 1000)), 1000)
    return () => clearInterval(t)
  }, [stage])
  // Prepare every natural-voice line before the call starts, so each speaker keeps one voice throughout.
  useEffect(() => {
    if (!scenario) return
    const t = setTimeout(() => void prepareVoices([...(intro && !rec.requester ? [{ text: intro, lang: scenario.sourceLang, who: reqWho, mood: 'calm' as const }] : []), ...scenario.segments.filter((s) => !(s.back ? rec.other : rec.requester)).map((s, i) => ({ text: s.text, lang: s.back ? scenario.targetLang : scenario.sourceLang, who: s.back ? 'other' as const : reqWho, mood: moodOf(condFor(conditions, i, s.back)) }))]).then(() => setVoiceMsg(voiceNote())), 900)
    return () => clearTimeout(t)
  }, [scenario, conditions, rec.requester, rec.other])
  useEffect(() => {
    const nx = scenario?.segments[index + 1]
    if (scenario && nx) if (!(nx.back ? rec.other : rec.requester)) warmVoice(nx.text, nx.back ? scenario.targetLang : scenario.sourceLang, nx.back ? 'other' : reqWho, moodOf(condFor(conditions, index + 1, nx.back)))
  }, [index, scenario, conditions, rec.requester, rec.other])
  // The call flows on its own: after each answer the next speaker is played automatically.
  useEffect(() => {
    if (stage === 'segments' && autoRef.current) {
      autoRef.current = false
      const t = setTimeout(() => playRef.current(), 500)
      return () => clearTimeout(t)
    }
  }, [index, stage])

  if (!scenario) {
    return <section className="section"><div className="panel"><h2>Simulation room</h2><p>Pick a scenario from the library to begin.</p><button className="primary-button" onClick={() => go({ page: 'library' })}>Open scenario library <span>→</span></button></div></section>
  }
  const seg = scenario.segments[index]
  const last = index === scenario.segments.length - 1
  const code = (l: string) => l.slice(0, 2).toUpperCase()
  const speakLang = seg.back ? scenario.targetLang : scenario.sourceLang
  const answerLang = seg.back ? scenario.sourceLang : scenario.targetLang

  const markFirstInput = () => { if (delay.current === null) delay.current = Math.round((Date.now() - endedAt.current) / 100) / 10 }

  const cur = condFor(conditions, index, seg.back)

  // mode: 'first' plays the line; 'repeat' and 'slow' are the interpreter asking the speaker to repeat or slow down.
  const play = (mode: 'first' | 'repeat' | 'slow' = 'first') => {
    stopListen.current(); micOn.current = false; setRecording(false)
    stopSpeak.current(); stopNoise.current()
    if (mode === 'repeat') helps.current.repeat++
    if (mode === 'slow') helps.current.slow++
    if (lacksVoice(speakLang)) setShowText(true)
    setPhase('playing'); setAnswer(''); answerRef.current = ''; delay.current = null; typed.current = false
    advancing.current = false; clearTimeout(silenceTimer.current)
    const rate = mode === 'slow' ? 0.72 : cur === 'fast' ? 1.3 : cur === 'upset' ? 1.12 : cur === 'hesitant' ? 0.8 : 0.95
    if (cur === 'noisy') stopNoise.current = startNoise()
    const sayLine = () => speakNice(seg.text, speakLang, () => { stopNoise.current(); endedAt.current = Date.now(); setPhase('answering'); if (handsFreeRef.current && canListen) setTimeout(startMic, 300) }, rate, seg.back ? 'other' : reqWho, moodOf(cur), (seg.back ? rec.other : rec.requester) ? clipUrl(speakLang, seg.text) : undefined)
    if (mode === 'first' && index === 0 && intro && !introDone.current) {
      introDone.current = true
      stopSpeak.current = speakNice(intro, scenario.sourceLang, () => { stopSpeak.current = sayLine() }, 0.95, reqWho, 'calm', rec.requester ? clipUrl(scenario.sourceLang, intro) : undefined)
    } else stopSpeak.current = sayLine()
  }

  playRef.current = () => play('first')

  // The interpreter's turn: the mic opens by itself, and when you stop speaking the call moves on.
  const SILENCE_MS = 2200
  const TYPE_IDLE_MS = 5000 // typed answers: the call moves on after this long without a keystroke
  const finishSpeech = () => {
    clearTimeout(silenceTimer.current)
    if (advancing.current || gone.current) return
    stopListen.current(); micOn.current = false; setRecording(false)
    if (!answerRef.current.trim()) return
    advancing.current = true
    setTimeout(() => { const t = answerRef.current.trim(); if (t && !gone.current) void next(t) }, 500)
  }
  function startMic() {
    if (!canListen || micOn.current || advancing.current) return
    micOn.current = true; setRecording(true)
    const id = ++micId.current
    stopListen.current = listen(answerLang, (t) => {
      if (id !== micId.current) return
      markFirstInput(); answerRef.current = t; setAnswer(t)
      clearTimeout(silenceTimer.current)
      if (handsFreeRef.current) silenceTimer.current = setTimeout(finishSpeech, SILENCE_MS)
    }, () => {
      if (id !== micId.current) return
      micOn.current = false; setRecording(false)
      if (handsFreeRef.current && answerRef.current.trim()) finishSpeech()
    })
  }
  const toggleMic = () => { if (micOn.current) finishSpeech(); else startMic() }

  const next = async (said?: string) => {
    if (gone.current || finished.current) return
    if (last) advancing.current = true
    micId.current++
    stopListen.current(); micOn.current = false; setRecording(false); clearTimeout(silenceTimer.current)
    const given = typeof said === 'string' ? said : answer
    const all = [...attempts.filter((a) => a.segmentIndex !== index), { segmentIndex: index, answer: given, typed: typed.current, repeats: helps.current.repeat, slowed: helps.current.slow, condition: cur, delaySec: delay.current ?? Math.round((Date.now() - endedAt.current) / 100) / 10 }]
    setAttempts(all)
    if (!last) { autoRef.current = true; setIndex(index + 1); setPhase('idle'); setAnswer(''); answerRef.current = ''; delay.current = null; typed.current = false; advancing.current = false; helps.current = { repeat: 0, slow: 0 }; return }
    if (protocolOn) { setStage('closing'); return }
    await finish(all)
  }

  const finish = async (all: SegmentAttempt[], closing?: Promise<string>) => {
    if (finished.current) return
    finished.current = true
    setBusy(true)
    // The assessment and the closing transcript are produced in parallel.
    const [assessment, closeTxt, askTxt, operator, opening] = await Promise.all([assess(scenario, all), closing ?? Promise.resolve(closeText), askP.current, operatorP.current, openingP.current])
    const protocol = protocolOn ? { operator, opening, closing: checkClosing(`${askTxt} ${closeTxt}`, scenario.sourceLang.startsWith('fr') ? 'fr' : 'en') } : undefined
    const session: Session = { id: String(Date.now()), date: new Date().toISOString(), scenarioId: scenario.id, scenarioTitle: scenario.title, domain: scenario.domain, attempts: all, assessment, conditions, durationSec: callStart.current ? Math.round((Date.now() - callStart.current) / 1000) : undefined, ...(protocol ? { protocol } : {}) }
    saveSession(session)
    const sync = getSync(); if (sync) void syncNow(sync)
    if (!gone.current) go({ page: 'assessment', sessionId: session.id })
  }

  const hangUp = () => {
    advancing.current = true
    micId.current++
    stopSpeak.current(); stopListen.current(); stopNoise.current(); micOn.current = false; setRecording(false); clearTimeout(silenceTimer.current)
    const said = answerRef.current.trim()
    const all = said ? [...attempts.filter((a) => a.segmentIndex !== index), { segmentIndex: index, answer: said, typed: typed.current, repeats: helps.current.repeat, slowed: helps.current.slow, condition: cur, delaySec: delay.current ?? 0 }] : attempts
    if (!all.length) { go({ page: 'library' }); return }
    setAttempts(all)
    if (protocolOn) setStage('closing'); else void finish(all)
  }

  const goReply = (said?: Promise<string>) => {
    stopListen.current(); setRecording(false)
    askP.current = said ?? Promise.resolve(askText)
    setCloseStep('reply')
  }
  const requesterName = scenario.segments.find((g) => !g.back)?.speaker ?? 'Requester'
  // The requester answers the interpreter's question, then the interpreter closes the call.
  useEffect(() => {
    if (stage !== 'closing' || closeStep !== 'reply') return
    let done = false
    const next = () => { if (!done) { done = true; setTimeout(() => setCloseStep('end'), 500) } }
    const stop = speakNice(REQUESTER_REPLY, replyLang, next, 0.95, reqWho, 'calm', rec.requester ? clipUrl(replyLang, REQUESTER_REPLY) : undefined)
    const t = setTimeout(next, canSpeak ? 12000 : 3000)
    return () => { done = true; clearTimeout(t); stop() }
  }, [stage, closeStep])

  // After your greeting the operator answers, then your opening script begins.
  useEffect(() => {
    if (stage !== 'operator' || opStep !== 'connect') return
    const opLang: ClosingLang = replyLang.startsWith('fr') ? 'fr' : 'en'
    const line = operatorLine(requesterName, opLang)
    let done = false
    const after = () => { if (!done) { done = true; setStage('opening') } }
    const stop = speakNice(line, replyLang, after, 0.95, 'operator', 'calm', recKeys.has(lineKey(opLang, line)) ? clipUrl(opLang, line) : undefined)
    const t = setTimeout(() => { stop(); after() }, canSpeak ? 20000 : 3000)
    return () => { done = true; clearTimeout(t); stop() }
  }, [stage, opStep])

  // While the call is ringing, the phone vibrates like a real incoming call (where the browser allows it).
  useEffect(() => {
    if (stage !== 'incoming' || !navigator.vibrate) return
    let rings = 0
    const ring = () => { if (++rings > 8) return clearInterval(timer); navigator.vibrate([400, 200, 400]) }
    const timer = setInterval(ring, 2400)
    ring()
    return () => { clearInterval(timer); navigator.vibrate(0) }
  }, [stage])

  const answerCall = () => {
    introDone.current = false
    setOnSecond(false)
    clearTakes()
    setProtocolOn(protocolOn)
    if (protocolOn) { setProfile(profile); setOpStep('greet'); setStage('operator') } else { autoRef.current = true; setStage('segments') }
  }
  const openLangs: [SpeechLang, SpeechLang] = [scenario.sourceLang.slice(0, 2) as SpeechLang, scenario.targetLang.slice(0, 2) as SpeechLang]
  // The two languages of this call, e.g. "FR ↔ AR", and the one the closing is spoken in.
  const pairLabel = `${openLangs[0].toUpperCase()} ↔ ${openLangs[1].toUpperCase()}`
  const reqLang: ClosingLang = openLangs[0] === 'fr' ? 'fr' : 'en'
  const tellOperator = (said?: Promise<string>) => {
    stopListen.current(); setRecording(false)
    operatorP.current = (said ?? Promise.resolve(opText)).then((t) => checkOperator(t, scenario.pair, profile, reqLang))
    setOpStep('connect')
  }
  const startCall = (said?: Promise<string>) => {
    stopListen.current(); setRecording(false)
    if (protocolOn) openingP.current = (said ?? Promise.resolve(openText)).then((t) => checkBothLanguages(t, openLangs, scenario.pair, profile))
    autoRef.current = true
    setStage('segments')
  }

  const handsFreeToggle = <label className="check"><input type="checkbox" checked={handsFree} onChange={(e) => { setHandsFreeState(e.target.checked); setHandsFree(e.target.checked) }} /> Hands-free: the mic opens by itself, and the call moves on when you stop speaking or finish typing (Enter, or a short pause)</label>

  if (stage === 'incoming') {
    return (
      <section className="section">
        <div className="section-heading"><div><div className="eyebrow">SIMULATION ROOM · {scenario.pair.replace('-', ' → ')}</div><h2>{scenario.title}</h2></div><span className="muted">Incoming call</span></div>
        <div className="progress-bar"><div style={{ width: '0%' }} /></div>
        <article className="panel stage">
          <div className="speaker"><div className="speaker-dot live">📞</div><div><strong>Incoming call · ringing…</strong><small>{agencyOf(scenario.id, scenario.domain) ?? 'Interpreting request'}</small></div></div>
          <div className="brief">
            <div className="eyebrow">JOB BRIEFING</div>
            <p><strong>Caller ID:</strong> {callerId(scenario.id)}<br /><strong>Language line:</strong> {scenario.pair.replace('-', ' → ')} · consecutive, by phone<br /><strong>Expect:</strong> about {scenario.segments.length} exchanges, around {Math.max(2, Math.round(scenario.segments.length * 0.7))} minutes</p>
            <p>{scenario.context}</p>
          </div>
          <div>
            <div className="eyebrow">LINE CONDITIONS</div>
            <div className="chips">{CONDITIONS.map((c) => <button key={c.id} type="button" className={`chip ${conditions === c.id ? 'on' : ''}`} title={c.hint} onClick={() => setConditions(c.id)}>{c.label}</button>)}</div>
            <small className="muted">{CONDITIONS.find((c) => c.id === conditions)?.hint}</small>
            {(rec.requester || rec.other) && <small className="muted voice-note">🎙 Real voice recordings: {[rec.requester && 'requester', rec.other && 'other party'].filter(Boolean).join(' and ')}.</small>}
            {voiceMsg && <small className="muted voice-note">{voiceMsg}</small>}
          </div>
          <label className="check"><input type="checkbox" checked={protocolOn} onChange={(e) => setProtocolOnState(e.target.checked)} /> Practise with the operator and the opening script when I answer, and the closing script at the end</label>
          {protocolOn && (
            <>
              <div className="sync-row">
                <input id="prof-name" placeholder="Your name" value={profile.name} onChange={(e) => setProfileState({ ...profile, name: e.target.value })} autoComplete="off" />
                <input id="prof-id" placeholder="Your interpreter ID" value={profile.id} onChange={(e) => setProfileState({ ...profile, id: e.target.value })} autoComplete="off" />
              </div>
              <small className="muted">Saved on this device and used to check your script.</small>
            </>
          )}
          <div className="row"><button className="primary-button answer-ringing" onClick={answerCall}><span className="ring-phone" aria-hidden="true">📞</span> Answer the call <span>→</span></button></div>
        </article>
      </section>
    )
  }

  if (stage === 'operator') {
    return (
      <section className="section">
        <div className="section-heading"><div><div className="eyebrow">SIMULATION ROOM · {scenario.pair.replace('-', ' → ')}</div><h2>{scenario.title}</h2></div><span className="muted">Operator</span></div>
        <div className="progress-bar"><div style={{ width: '0%' }} /></div>
        <article className="panel stage">
          <p>You have accepted the call and the operator is on the line. Greet her with your name and language. No ID here.</p>
          <div className={`speaker ${opStep === 'connect' ? '' : 'idle'}`}>
            <div className={`speaker-dot ${opStep === 'connect' ? 'live' : ''}`}><HeadsetIcon /></div>
            <div><strong>Operator · {reqLang.toUpperCase()}</strong><small>{opStep === 'connect' ? 'Speaking…' : 'Listening to you'}</small></div>
          </div>
          {opStep === 'connect' && <blockquote lang={reqLang}>{operatorLine(requesterName, reqLang)}</blockquote>}
          {opStep === 'greet' && <>
            <ScriptRecorder key="operator" kind="operator" id="operator-script" speech={reqLang} value={opText} onChange={setOpText} placeholder={reqLang === 'fr' ? 'Ici…' : 'This is…'} example={operatorExample(scenario.pair, profile, reqLang)} disabled={busy} lang={reqLang.toUpperCase()} auto={handsFree} onAuto={(t) => tellOperator(t)} />
            {handsFreeToggle}
            <div className="row"><button className="primary-button" onClick={() => tellOperator()} disabled={opText.trim().length < 3}>Greet the operator <span>→</span></button></div>
          </>}
        </article>
      </section>
    )
  }

  if (stage === 'opening') {
    return (
      <section className="section">
        <div className="section-heading"><div><div className="eyebrow">SIMULATION ROOM · {scenario.pair.replace('-', ' → ')}</div><h2>{scenario.title}</h2></div><span className="muted">Opening script</span></div>
        <div className="progress-bar"><div style={{ width: '0%' }} /></div>
        <article className="panel stage">
          <p>You have answered the call. Introduce yourself to the {requesterName.toLowerCase()} in {speechLangName[openLangs[0]]}, then turn to the {(scenario.segments.find((g) => g.back)?.speaker ?? 'other party').toLowerCase()} in {speechLangName[openLangs[1]]}, without your ID. It is one recording.</p>
          {(() => {
            const second = onSecond || (openLangs[1] === 'ar' ? /[\u0600-\u06FF]/.test(openText) : /\bbonjour\b/i.test(openText))
            const party = (name: string, l: SpeechLang, active: boolean, waiting: string) => (
              <div className={`speaker ${active ? '' : 'idle'}`}>
                <div className={`speaker-dot ${active ? 'live' : ''}`}><PhoneIcon /></div>
                <div><strong>{name} · {l.toUpperCase()}</strong><small>{active ? 'Listening to you' : waiting}</small></div>
              </div>
            )
            return <>
              {party(requesterName, openLangs[0], !second, 'Has heard your introduction')}
              {party(scenario.segments.find((g) => g.back)?.speaker ?? 'Other party', openLangs[1], second, 'Next: introduce yourself')}
            </>
          })()}
          <p className="muted">Say it out loud: record your voice, then listen back to how you sound.</p>
          <ScriptRecorder key="opening" kind="opening" id="open-script" value={openText} onChange={setOpenText} bilingual={openLangs} onStart={() => setOnSecond(false)} onFirstPause={() => setOnSecond(true)} placeholder={reqLang === 'fr' ? 'Merci pour votre appel, je m’appelle…' : 'Thank you for calling…'} example={openLangs.map((l, i) => openingExample(scenario.pair, profile, l, i === 0)).join('\n')} disabled={busy} lang={pairLabel} auto={handsFree} onAuto={(t) => startCall(t)} />
          {handsFreeToggle}
          <div className="row"><button className="primary-button" onClick={() => startCall()} disabled={openText.trim().length < 5}>Connect the parties <span>→</span></button></div>
        </article>
      </section>
    )
  }

  if (stage === 'closing') {
    const head = (label: string) => <><div className="section-heading"><div><div className="eyebrow">SIMULATION ROOM · {scenario.pair.replace('-', ' → ')}</div><h2>{scenario.title}</h2></div><span className="muted">{label}</span></div><div className="progress-bar"><div style={{ width: '100%' }} /></div></>
    if (closeStep === 'ask') {
      return (
        <section className="section">
          {head('Closing · 1 of 2')}
          <article className="panel stage">
            <p>The conversation is over. Before you hang up, ask the {requesterName.toLowerCase()} whether there is anything else, in {speechLangName[reqLang]}.</p>
            <ScriptRecorder kind="ask" id="ask-script" value={askText} onChange={setAskText} speech={reqLang} placeholder={reqLang === 'fr' ? 'Y a-t-il autre chose que l’interprète puisse faire pour vous assister ?' : 'Is there anything else…'} example={askExample[reqLang]} disabled={busy} lang={pairLabel} auto={handsFree} onAuto={(t) => goReply(t)} />
            {handsFreeToggle}
            <div className="row"><button className="primary-button" onClick={() => goReply()} disabled={askText.trim().length < 3}>Ask the {requesterName.toLowerCase()} <span>→</span></button></div>
          </article>
        </section>
      )
    }
    if (closeStep === 'reply') {
      return (
        <section className="section">
          {head('Closing · 1 of 2')}
          <article className="panel stage">
            <div className="speaker"><div className="speaker-dot live"><PhoneIcon /></div><div><strong>{requesterName} · {reqLang.toUpperCase()}</strong><small>Speaking…</small></div></div>
            <blockquote lang={reqLang}>{REQUESTER_REPLY}</blockquote>
          </article>
        </section>
      )
    }
    return (
      <section className="section">
        {head('Closing · 2 of 2')}
        <article className="panel stage">
          <p>The {requesterName.toLowerCase()} has nothing else. End the call the way you do in real life, in {speechLangName[reqLang]}.</p>
          <ScriptRecorder kind="closing" id="close-script" value={closeText} onChange={setCloseText} speech={reqLang} placeholder={reqLang === 'fr' ? 'Merci d’avoir fait appel à nos services…' : 'Thank you for choosing our services…'} example={closingExample[reqLang]} disabled={busy} lang={pairLabel} auto={handsFree} onAuto={(t) => { stopListen.current(); setRecording(false); void finish(attempts, t) }} />
          {handsFreeToggle}
          <div className="row"><button className="primary-button" onClick={() => { stopListen.current(); setRecording(false); void finish(attempts) }} disabled={busy || closeText.trim().length < 3}>{busy ? 'Assessing…' : 'End the call & assess'} <span>→</span></button></div>
        </article>
      </section>
    )
  }

  return (
    <section className="section">
      <div className="section-heading"><div><div className="eyebrow">SIMULATION ROOM · {scenario.pair.replace('-', ' → ')}</div><h2>{scenario.title}</h2></div><span className="muted">Segment {index + 1} / {scenario.segments.length} · ⏱ {String(Math.floor(elapsed / 60)).padStart(2, '0')}:{String(elapsed % 60).padStart(2, '0')}</span></div>
      <div className="progress-bar"><div style={{ width: `${(index / scenario.segments.length) * 100}%` }} /></div>
      <p className="context">{scenario.context}{cur !== 'clear' && <> <span className="cond-tag">{{ fast: '⚡ Fast speaker', noisy: '📶 Noisy line', upset: '😠 Upset speaker', hesitant: '😟 Hesitant speaker', clear: '', mixed: '' }[cur]}</span></>}</p>

      <article className="panel stage">
        {(() => {
          const req = scenario.segments.find((g) => !g.back)?.speaker ?? 'Speaker'
          const oth = scenario.segments.find((g) => g.back)?.speaker ?? 'Other party'
          const party = (name: string, lang: string, active: boolean) => (
            <div className={`speaker ${active ? '' : 'idle'}`}>
              <div className={`speaker-dot ${active && phase === 'playing' ? 'live' : ''}`}><PhoneIcon /></div>
              <div><strong>{name} · {code(lang)}</strong><small>{!active ? 'Listening' : phase === 'playing' ? 'Speaking… take notes' : phase === 'answering' ? 'Finished: your turn to interpret' : 'Next to speak: press Play'}</small></div>
            </div>
          )
          return <>{party(req, scenario.sourceLang, !seg.back)}{party(oth, scenario.targetLang, !!seg.back)}</>
        })()}
        {showText && index === 0 && intro && <p className="muted">📞 {intro}</p>}
        {showText && <blockquote dir={isRtl(speakLang) ? 'rtl' : 'ltr'} lang={speakLang}>{seg.text}</blockquote>}
        <div className="row">
          {phase === 'idle'
            ? <button className="primary-button" onClick={() => play('first')} disabled={busy}>▶ Play speaker</button>
            : <>
                <button className="primary-button" onClick={() => play('repeat')} disabled={phase === 'playing' || busy}>↻ Ask to repeat</button>
                <button className="ghost-button" onClick={() => play('slow')} disabled={phase === 'playing' || busy}>🐢 Ask to slow down</button>
              </>}
          {canSpeak && <label className="check"><input type="checkbox" checked={showText} onChange={(e) => setShowText(e.target.checked)} /> Show transcript</label>}
        </div>
        {<label className="check"><input type="checkbox" checked={handsFree} onChange={(e) => { setHandsFreeState(e.target.checked); setHandsFree(e.target.checked) }} /> Hands-free: the mic opens by itself, and the call moves on when you stop speaking or finish typing (Enter, or a short pause)</label>}
        {!canSpeak && <small className="warn">Your browser has no speech synthesis, so the transcript is shown instead.</small>}

        {(() => {
          const status = recording ? handsFree ? 'Listening… just stop speaking and the call moves on' : 'Speaking… tap again when you are done' : phase === 'answering' ? (canListen ? `Your turn: interpret into ${code(answerLang)}, tap to speak or type` : `Your turn: interpret into ${code(answerLang)}, type below`) : 'Waiting for the speaker'
          const dot = <div className={`speaker-dot ${recording ? 'live' : ''}`}><HeadsetIcon /></div>
          const text = <div><strong>Interpreter · {pairLabel}</strong><small>{status}</small></div>
          return canListen
            ? <button type="button" className="speaker speaker-btn" onClick={toggleMic} disabled={phase !== 'answering' || busy} aria-pressed={recording}>{dot}{text}</button>
            : <div className="speaker">{dot}{text}</div>
        })()}
        <textarea id="ans" aria-label={`Interpreter (${code(answerLang)}) - your interpretation`} rows={4} dir={isRtl(answerLang) ? 'rtl' : 'ltr'} lang={answerLang} value={answer} disabled={phase !== 'answering' || busy} placeholder={phase === 'answering' ? 'Tap Interpreter and speak, or type…' : 'Play the speaker first'}
          onChange={(e) => { typed.current = true; markFirstInput(); if (micOn.current) { micId.current++; stopListen.current(); micOn.current = false; setRecording(false) } answerRef.current = e.target.value; setAnswer(e.target.value); clearTimeout(silenceTimer.current); if (handsFreeRef.current && e.target.value.trim().length >= 3) silenceTimer.current = setTimeout(finishSpeech, TYPE_IDLE_MS) }} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && handsFreeRef.current && answerRef.current.trim()) { e.preventDefault(); finishSpeech() } }} enterKeyHint="send" />
        <div className="row">
          <button className="primary-button" onClick={() => void next()} disabled={phase !== 'answering' || busy}>{busy ? 'Assessing…' : last ? 'Finish & assess' : 'Next segment'} <span>→</span></button>
          <button className="ghost-button hang" onClick={hangUp} disabled={busy}>☎ Hang up</button>
        </div>
      </article>
    </section>
  )
}
