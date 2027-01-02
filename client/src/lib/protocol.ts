import type { PairId, ProtocolResult } from '../types'
import type { Profile } from './profile'

const clean = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim()

const LANGS: Record<PairId, { names: string[]; label: string }> = {
  'EN-FR': { names: ['french'], label: 'French' },
  'EN-AR': { names: ['arabic'], label: 'Arabic' },
  'FR-AR': { names: ['arabic', 'french'], label: 'Arabic' },
}

export type SpeechLang = 'en' | 'fr' | 'ar'
export const speechLangName: Record<SpeechLang, string> = { en: 'English', fr: 'French', ar: 'Arabic' }

/** The introduction is given twice: once to each party, in that party's language. */
export function openingExample(pair: PairId, p: Profile, lang: SpeechLang = 'en', withId = true): string {
  const arabic = pair !== 'EN-FR'
  if (lang === 'fr') return `${withId ? 'Merci pour votre appel' : 'Bonjour'}. Je m'appelle ${p.name || '[votre nom]'}, votre interprète ${arabic ? 'arabe' : 'français'}${withId ? `, identifiant ${p.id || '[votre identifiant]'}` : ''}. Tout ce qui sera dit sera interprété et restera confidentiel.`
  if (lang === 'ar') return `مرحباً. اسمي ${p.name || '[اسمك]'}، وأنا مترجمكم للغة العربية${withId ? `، رقم التعريف ${p.id || '[رقمك]'}` : ''}. سأترجم كل ما يقال، وسيبقى كل شيء سرياً.`
  return `Thank you for calling. This is ${p.name || '[your name]'}, your ${LANGS[pair].label} interpreter${withId ? `, ID ${p.id || '[your ID]'}` : ''}. Everything said will be interpreted and kept confidential.`
}
/** Your short greeting to the agency's operator: name and language, no ID. */
export function operatorExample(pair: PairId, p: Profile, lang: ClosingLang = 'en'): string {
  if (lang === 'fr') return `Ici ${p.name.trim().split(/\s+/)[0] || '[votre prénom]'}, l'interprète arabe.`
  return `This is ${p.name.trim().split(/\s+/)[0] || '[your name]'}, the ${LANGS[pair].label} interpreter.`
}
/** The closing is spoken in the requester's language: English, or French on French → Arabic calls. */
export type ClosingLang = 'en' | 'fr'
export const askExample: Record<ClosingLang, string> = {
  en: 'Is there anything else the interpreter can assist you with?',
  fr: 'Y a-t-il autre chose que l’interprète puisse faire pour vous assister ?',
}
export const closingExample: Record<ClosingLang, string> = {
  en: 'Thank you for choosing our services. I have been glad to assist you. Have a nice day.',
  fr: "Merci d'avoir fait appel à nos services. C'était un plaisir de vous aider. Bonne journée.",
}

const cleanArabic = (s: string) => s.toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim()

export function checkOpening(text: string, pair: PairId, p: Profile, lang: SpeechLang = 'en'): ProtocolResult {
  const norm = lang === 'ar' ? cleanArabic : clean
  const t = norm(text)
  const name = norm(p.name), id = norm(p.id).replace(/\s/g, '')
  const noSpaces = t.replace(/\s/g, '')
  const hasId = id !== '' && noSpaces.includes(id)
  // In French and Arabic the transcript may spell your name differently, so a clear "my name is" also counts.
  const nameParts = name.split(' ').filter((w) => w.length >= 3)
  const ok = lang === 'fr' ? {
    greeting: /\b(bonjour|bonsoir|merci|salut|bienvenue)\b/.test(t),
    name: nameParts.some((w) => t.includes(w)) || /\b(je m appelle|mon nom est) [a-z]{2,}/.test(t),
    language: /interpr/.test(t) && /(francais|anglais|arabe)/.test(t),
    id: id ? hasId || /\b(identifiant|matricule|badge|numero)\b/.test(t) : /\b(identifiant|matricule|badge)\b|\b\d{3,}\b/.test(t),
    confidential: /confidenti/.test(t),
  } : lang === 'ar' ? {
    greeting: /(مرحبا|اهلا|السلام عليكم|صباح الخير|مساء الخير|شكرا)/.test(t),
    name: nameParts.some((w) => t.includes(w)) || /(اسمي|معك|معكم) \S{2,}/.test(t),
    language: /(مترجم|ترجمان|اترجم)/.test(t) && /(عربي|فرنسي|انجليزي)/.test(t),
    id: id ? hasId || /(رقم|تعريف)/.test(t) : /(رقم|تعريف)|\d{3,}/.test(t),
    confidential: /(سري|خصوصيه)/.test(t),
  } : {
    greeting: /\b(thank|thanks|hello|hi|good morning|good afternoon|good evening|welcome)\b/.test(t),
    name: name ? t.includes(name) : /\b(this is|my name is|i am|im)\s+[a-z]{2,}/.test(t),
    language: LANGS[pair].names.some((n) => t.includes(n)) && /interpret/.test(t),
    id: id ? hasId : /\b(id|identification|badge)\b|\b\d{3,}\b/.test(t),
    confidential: /confidential/.test(t),
  }
  const checks = [
    { id: 'greeting', label: 'Greets the listener', ok: ok.greeting },
    { id: 'name', label: 'States your name', ok: ok.name },
    { id: 'language', label: 'Says your language and that you are the interpreter', ok: ok.language },
    { id: 'id', label: 'Gives your interpreter ID', ok: ok.id },
    { id: 'confidential', label: 'Says everything is interpreted and kept confidential', ok: ok.confidential },
  ]
  return { text: text.trim(), checks }
}

const FRENCH_WORDS = /\b(bonjour|bonsoir|je|suis|votre|merci|interprete|tout|sera|et|restera|confidentiel|identifiant|mon|nom|est|appelle|vais|ce|qui|madame|monsieur)\b/g
const ENGLISH_WORDS = /\b(i|am|this|is|your|thank|thanks|you|will|be|and|said|everything|hello|hi|good|my|name|for|calling|interpreter|kept|the)\b/g

/** Sorts the sentences of one continuous introduction by the language they are in. */
function splitByLanguage(text: string, [a, b]: [SpeechLang, SpeechLang]): Partial<Record<SpeechLang, string>> {
  const parts: Partial<Record<SpeechLang, string>> = {}
  let current = a
  for (const sentence of text.split(/(?<=[.!?؟])\s+|\n+/).filter((x) => x.trim())) {
    if (/[\u0600-\u06FF]/.test(sentence)) current = b === 'ar' ? b : a
    else if (b === 'ar') current = a
    else {
      const t = clean(sentence)
      const fr = t.match(FRENCH_WORDS)?.length ?? 0, en = t.match(ENGLISH_WORDS)?.length ?? 0
      if (fr !== en) current = fr > en ? 'fr' : 'en'
    }
    parts[current] = `${parts[current] ?? ''} ${sentence}`.trim()
  }
  return parts
}

/** The greeting to the operator: your name (the first name is enough) and your language. */
export function checkOperator(text: string, pair: PairId, p: Profile, lang: ClosingLang = 'en'): ProtocolResult {
  const t = clean(text)
  const name = clean(p.name)
  const named = name ? name.split(' ').filter((w) => w.length >= 3).some((w) => t.split(' ').includes(w)) || t.includes(name) : (lang === 'fr' ? /\b(ici|je m appelle|mon nom est|c est)\s+[a-z]{2,}/ : /\b(this is|my name is|i am|im)\s+[a-z]{2,}/).test(t)
  const language = checkOpening(text, pair, p, lang).checks.filter((c) => c.id === 'language')
  return { text: text.trim(), checks: [{ id: 'name', label: 'States your name', ok: named }, ...language] }
}

/** The interpreter introduces himself in both languages in one go; each language is marked separately. */
export function checkBothLanguages(text: string, langs: [SpeechLang, SpeechLang], pair: PairId, p: Profile): ProtocolResult {
  const parts = splitByLanguage(text, langs)
  return {
    text: text.trim(),
    // The second person does not need your interpreter ID.
    checks: langs.flatMap((lang, i) => checkOpening(parts[lang] ?? '', pair, p, lang).checks.filter((c) => i === 0 || c.id !== 'id').map((c) => ({ ...c, id: `${lang}-${c.id}`, label: `${speechLangName[lang]}: ${c.label}` }))),
  }
}

export function checkClosing(text: string, lang: ClosingLang = 'en'): ProtocolResult {
  const t = clean(text)
  const checks = lang === 'fr' ? [
    { id: 'ask', label: 'Asks if there is anything else you can assist with', ok: /(autre chose|quelque chose d autre|autre question|d autres questions|encore (vous )?aider|besoin d autre)/.test(t) },
    { id: 'thanks', label: 'Thanks the parties', ok: /\b(merci|remercie|remercions)\b/.test(t) },
    { id: 'goodbye', label: 'Says goodbye or wishes a good day', ok: /\bau revoir\b|\b(bonne|excellente|agreable) (journee|soiree|continuation|fin de journee)\b|\ba bientot\b|\bprenez soin\b/.test(t) },
  ] : [
    { id: 'ask', label: 'Asks if there is anything else you can assist with', ok: /(anything|something) (else|further|more)|anything more|else (can|may) i|else .*(assist|help)/.test(t) },
    { id: 'thanks', label: 'Thanks the parties', ok: /\b(thank|thanks|appreciate)\b/.test(t) },
    { id: 'goodbye', label: 'Says goodbye or wishes a good day', ok: /have a (nice|good|great|wonderful)|\b(goodbye|good bye|bye|take care|good day|farewell)\b/.test(t) },
  ]
  return { text: text.trim(), checks }
}
