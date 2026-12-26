import type { Who } from './speech'

/** Natural voices a person can choose from (Gemini voices), with a short description of how each sounds. */
export const VOICE_LIST = {
  male: [['Orus', 'firm'], ['Charon', 'informative'], ['Umbriel', 'easy-going'], ['Achird', 'friendly'], ['Schedar', 'even'], ['Sadaltager', 'knowledgeable'], ['Iapetus', 'clear'], ['Algieba', 'smooth'], ['Alnilam', 'firm'], ['Zubenelgenubi', 'casual'], ['Rasalgethi', 'informative'], ['Puck', 'upbeat'], ['Fenrir', 'excitable'], ['Sadachbia', 'lively'], ['Enceladus', 'breathy'], ['Algenib', 'gravelly']],
  female: [['Kore', 'firm'], ['Sulafat', 'warm'], ['Vindemiatrix', 'gentle'], ['Callirrhoe', 'easy-going'], ['Despina', 'smooth'], ['Erinome', 'clear'], ['Gacrux', 'mature'], ['Achernar', 'soft'], ['Aoede', 'breezy'], ['Laomedeia', 'upbeat'], ['Zephyr', 'bright'], ['Autonoe', 'bright'], ['Leda', 'youthful'], ['Pulcherrima', 'forward']],
} as const
const ALL = new Set<string>([...VOICE_LIST.male, ...VOICE_LIST.female].map((v) => v[0]))

/** The four people who can speak in a scenario. */
export const ROLES: { who: Who; label: string; gender: 'male' | 'female'; def: string }[] = [
  { who: 'requester', label: 'Requester, a man (doctor, officer, supervisor…)', gender: 'male', def: 'Orus' },
  { who: 'other', label: 'Other party, a man (patient, witness, client…)', gender: 'male', def: 'Charon' },
  { who: 'requesterF', label: 'Requester, a woman (social worker, school administrator, safety officer)', gender: 'female', def: 'Kore' },
  { who: 'otherF', label: 'Other party, a woman', gender: 'female', def: 'Sulafat' },
]

const KEY = 'interpreter-sim-voices'
export function getVoicePrefs(): Partial<Record<Who, string>> {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, string>
    return Object.fromEntries(Object.entries(raw).filter(([, v]) => ALL.has(v))) as Partial<Record<Who, string>>
  } catch { return {} }
}
export function setVoicePref(who: Who, name: string) {
  try {
    const cur = getVoicePrefs()
    if (name && ALL.has(name)) cur[who] = name; else delete cur[who]
    localStorage.setItem(KEY, JSON.stringify(cur))
  } catch { /* ignore */ }
}
export const chosenVoice = (who: Who): string | undefined => getVoicePrefs()[who]
