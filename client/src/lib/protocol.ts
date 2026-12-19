import type { PairId, ProtocolResult } from '../types'
import type { Profile } from './profile'

const clean = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim()

const LANGS: Record<PairId, { names: string[]; label: string }> = {
  'EN-FR': { names: ['french'], label: 'French' },
  'EN-AR': { names: ['arabic'], label: 'Arabic' },
  'FR-AR': { names: ['arabic', 'french'], label: 'Arabic' },
}

export function openingExample(pair: PairId, p: Profile): string {
  return `Thank you for calling, this is ${p.name || '[your name]'}, your ${LANGS[pair].label} interpreter, ID ${p.id || '[your ID]'}. I'm ready to assist you.`
}
export const closingExample = 'Thank you for choosing our services. Have a nice day.'

export function checkOpening(text: string, pair: PairId, p: Profile): ProtocolResult {
  const t = clean(text)
  const name = clean(p.name), id = clean(p.id).replace(/\s/g, '')
  const noSpaces = t.replace(/\s/g, '')
  const checks = [
    { id: 'greeting', label: 'Greets and thanks the caller', ok: /\b(thank|thanks|hello|hi|good morning|good afternoon|good evening|welcome)\b/.test(t) },
    { id: 'name', label: 'States your name', ok: name ? t.includes(name) : /\b(this is|my name is|i am|im)\s+[a-z]{2,}/.test(t) },
    { id: 'language', label: `Says your language (${LANGS[pair].label}) and that you are the interpreter`, ok: LANGS[pair].names.some((n) => t.includes(n)) && /interpret/.test(t) },
    { id: 'id', label: 'Gives your interpreter ID', ok: id ? noSpaces.includes(id) : /\b(id|identification|badge)\b|\b\d{3,}\b/.test(t) },
    { id: 'ready', label: 'Offers to assist', ok: /(ready|here|happy|glad) to (assist|help)|how (can|may) i (assist|help)|(assist|help) you/.test(t) },
  ]
  return { text: text.trim(), checks }
}

export function checkClosing(text: string): ProtocolResult {
  const t = clean(text)
  const checks = [
    { id: 'thanks', label: 'Thanks the parties', ok: /\b(thank|thanks|appreciate)\b/.test(t) },
    { id: 'goodbye', label: 'Says goodbye or wishes a good day', ok: /have a (nice|good|great|wonderful)|\b(goodbye|good bye|bye|take care|good day|farewell)\b/.test(t) },
  ]
  return { text: text.trim(), checks }
}
