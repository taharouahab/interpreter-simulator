import { useState } from 'react'
import { auditionVoice } from '../lib/speech'
import { ROLES, VOICE_LIST, getVoicePrefs, setVoicePref } from '../lib/voicePrefs'

const SAMPLES = [
  { label: 'Arabic', lang: 'ar-SA', text: 'صباح الخير. كيف يمكنني مساعدتك اليوم؟ أنا هنا للإجابة عن أسئلتك.' },
  { label: 'French', lang: 'fr-FR', text: "Bonjour. Comment puis-je vous aider aujourd'hui ? Je suis là pour répondre à vos questions." },
  { label: 'English', lang: 'en-GB', text: 'Good morning. How can I help you today? I am here to answer your questions.' },
] as const

export default function Voices() {
  const [prefs, setPrefs] = useState(getVoicePrefs())
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState<Record<string, string>>({})

  const choose = (who: (typeof ROLES)[number]['who'], name: string) => {
    setVoicePref(who, name)
    setPrefs(getVoicePrefs())
    setMsg((m) => ({ ...m, [who]: name ? 'Saved on this device.' : 'Back to the default voice.' }))
  }
  const play = async (who: (typeof ROLES)[number]['who'], def: string, s: (typeof SAMPLES)[number]) => {
    const id = who + s.lang
    setBusy(id)
    setMsg((m) => ({ ...m, [who]: 'Loading the voice…' }))
    const r = await auditionVoice(prefs[who] ?? def, who, s.lang, s.text)
    setMsg((m) => ({ ...m, [who]: r.ok ? '' : `Could not play the natural voice (${r.reason}).` }))
    setBusy('')
  }

  return (
    <section className="section">
      <div className="section-heading"><div><div className="eyebrow">NATURAL VOICES</div><h2>Choose the voices</h2></div></div>
      <p className="muted-note">Each person in a scenario keeps one voice for the whole call. Listen to the options in each language and choose the one that sounds most natural to you. Your choice is saved on this device and used in every call. Samples need AI access (unlock, or use the demo).</p>
      {ROLES.map((r) => {
        const cur = prefs[r.who] ?? r.def
        return (
          <article className="panel voice-role" key={r.who}>
            <h3>{r.label}</h3>
            <select value={prefs[r.who] ?? ''} onChange={(e) => choose(r.who, e.target.value)} aria-label={r.label}>
              <option value="">Default ({r.def})</option>
              {VOICE_LIST[r.gender].map(([name, note]) => <option key={name} value={name}>{name} · {note}</option>)}
            </select>
            <div className="glance-row">
              {SAMPLES.map((s) => (
                <button key={s.lang} className="ghost-button" disabled={busy !== ''} onClick={() => void play(r.who, r.def, s)}>{busy === r.who + s.lang ? '…' : '▶'} {s.label}</button>
              ))}
            </div>
            <small className="muted">Playing: {cur}. {msg[r.who] ?? ''}</small>
          </article>
        )
      })}
    </section>
  )
}
