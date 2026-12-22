import type { PairId, ProtocolResult } from '../types'
import type { Profile } from './profile'

const clean = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim()

const LANGS: Record<PairId, { names: string[]; label: string }> = {
  'EN-FR': { names: ['french'], label: 'French' },
  'EN-AR': { names: ['arabic'], label: 'Arabic' },
  'FR-AR': { names: ['arabic', 'french'], label: 'Arabic' },
}

export function openingExample(pair: PairId, p: Profile): string {
  return `Thank you for calling. This is ${p.name || '[your name]'}, your ${LANGS[pair].label} interpreter, ID ${p.id || '[your ID]'}. Everything said will be interpreted and kept confidential.`
}
export const askExample = 'Is there anything else the interpreter can assist you with?'
export const closingExample = 'Thank you for choosing our services. I have been glad to assist you. Have a nice day.'

export function checkOpening(text: string, pair: PairId, p: Profile): ProtocolResult {
  const t = clean(text)
  const name = clean(p.name), id = clean(p.id).replace(/\s/g, '')
  const noSpaces = t.replace(/\s/g, '')
  const checks = [
    { id: 'greeting', label: 'Greets and thanks the caller', ok: /\b(thank|thanks|hello|hi|good morning|good afternoon|good evening|welcome)\b/.test(t) },
    { id: 'name', label: 'States your name', ok: name ? t.includes(name) : /\b(this is|my name is|i am|im)\s+[a-z]{2,}/.test(t) },
    { id: 'language', label: `Says your language (${LANGS[pair].label}) and that you are the interpreter`, ok: LANGS[pair].names.some((n) => t.includes(n)) && /interpret/.test(t) },
    { id: 'id', label: 'Gives your interpreter ID', ok: id ? noSpaces.includes(id) : /\b(id|identification|badge)\b|\b\d{3,}\b/.test(t) },
    { id: 'confidential', label: 'Says everything is interpreted and kept confidential', ok: /confidential/.test(t) },
  ]
  return { text: text.trim(), checks }
}

export function checkClosing(text: string): ProtocolResult {
  const t = clean(text)
  const checks = [
    { id: 'ask', label: 'Asks if there is anything else you can assist with', ok: /(anything|something) (else|further|more)|anything more|else (can|may) i|else .*(assist|help)/.test(t) },
    { id: 'thanks', label: 'Thanks the parties', ok: /\b(thank|thanks|appreciate)\b/.test(t) },
    { id: 'goodbye', label: 'Says goodbye or wishes a good day', ok: /have a (nice|good|great|wonderful)|\b(goodbye|good bye|bye|take care|good day|farewell)\b/.test(t) },
  ]
  return { text: text.trim(), checks }
}
