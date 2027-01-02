import { authHeaders } from './auth'
import type { Assessment, Scenario, SegmentAttempt, SegmentScore } from '../types'

const norm = (s: string) =>
  s.toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f\u064B-\u065F\u0670\u0640]/g, '') // accents, Arabic diacritics, tatweel
    .replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s']/gu, ' ').replace(/\s+/g, ' ').trim()

// Arabic: drop the definite article so "المحكمة" and "محكمة" match.
const stripAl = (s: string) => s.split(' ').map((w) => w.replace(/^ال(?=.{3,})/, '')).join(' ')

// Delay is only meaningful for spoken answers; typing time is not interpreting delay.
const combine = (acc: number, term: number, comp: number, reg: number, delay: number | null) =>
  delay === null
    ? clamp(acc * 0.4118 + term * 0.2353 + comp * 0.2353 + reg * 0.1176)
    : clamp(acc * 0.35 + term * 0.2 + comp * 0.2 + reg * 0.1 + delay * 0.15)

const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0)
const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)))

export function delayScore(sec: number): number {
  if (sec <= 3) return 100
  if (sec <= 8) return clamp(100 - ((sec - 3) / 5) * 40)
  return Math.max(20, clamp(60 - (sec - 8) * 5))
}

/** Offline heuristic scoring, used when no AI server is reachable. */
export function assessLocal(scenario: Scenario, attempts: SegmentAttempt[]): Assessment {
  const french = scenario.pair === 'FR-AR' // the report of French → Arabic calls is in French
  const segments: SegmentScore[] = scenario.segments.map((seg, i) => {
    const a = attempts.find((x) => x.segmentIndex === i)
    const outLang = seg.back ? scenario.sourceLang : scenario.targetLang
    const arabic = outLang.startsWith('ar')
    const fix = (x: string) => (arabic ? stripAl(norm(x)) : norm(x))
    const answer = fix(a?.answer ?? '')
    if (!answer) {
      return { segmentIndex: i, accuracy: 0, terminology: 0, completeness: 0, register: 0, missingTerms: seg.terms.map((t) => t.target), feedback: french ? 'Aucune interprétation n’a été donnée pour ce segment.' : 'No interpretation was given for this segment.' }
    }
    const refTokens = fix(seg.reference).split(' ').filter((w) => w.length > (arabic ? 2 : 3))
    const ansSet = new Set(answer.split(' '))
    const accuracy = refTokens.length ? clamp((refTokens.filter((w) => ansSet.has(w)).length / refTokens.length) * 100 + 8) : 80
    // A term ending in the Arabic ta marbuta also matches its attached forms (حقيبة -> حقيبتك).
    const has = (t: string) => { const f = fix(t); return answer.includes(f) || (f.length > 4 && f.endsWith('ه') && answer.includes(f.slice(0, -1))) }
    const missing = seg.terms.filter((t) => !has(t.target)).map((t) => t.target)
    const terminology = seg.terms.length ? clamp(((seg.terms.length - missing.length) / seg.terms.length) * 100) : 100
    const ratio = answer.split(' ').length / Math.max(1, fix(seg.reference).split(' ').length)
    const completeness = clamp(ratio >= 1 ? 100 - Math.max(0, ratio - 1.5) * 40 : ratio * 110)
    const informal = outLang.startsWith('fr') && /\b(tu|ton|ta|tes|toi)\b/.test(answer)
    const register = informal ? 55 : 90
    const bits: string[] = []
    if (missing.length) bits.push(french ? `Termes manquants ou différents : ${missing.join(', ')}.` : `Missing or different terms: ${missing.join(', ')}.`)
    if (completeness < 70) bits.push(french ? 'Omissions possibles : votre version est nettement plus courte que prévu.' : 'Possible omissions: your version is noticeably shorter than expected.')
    if (informal) bits.push(french ? 'Tutoiement détecté : en contexte professionnel, il faut vouvoyer.' : 'Informal "tu" forms detected; professional settings call for "vous".')
    if (!bits.length) bits.push(french ? 'Bonne interprétation de ce segment.' : 'Solid rendering of this segment.')
    return { segmentIndex: i, accuracy, terminology, completeness, register, missingTerms: missing, feedback: bits.join(' ') }
  })
  const voice = attempts.filter((a) => !a.typed && a.answer.trim())
  const delay = voice.length ? avg(voice.map((a) => delayScore(a.delaySec))) : null
  const accuracy = avg(segments.map((s) => s.accuracy))
  const terminology = avg(segments.map((s) => s.terminology))
  const completeness = avg(segments.map((s) => s.completeness))
  const register = avg(segments.map((s) => s.register))
  const overall = combine(accuracy, terminology, completeness, register, delay)
  return {
    overall, accuracy, terminology, completeness, register, delay, segments, source: 'local',
    summary: french ? 'La notation automatique compare vos formulations à une interprétation de référence. Une évaluation fondée sur le sens, qui accepte d’autres formulations correctes, nécessite que le service d’IA soit disponible.' : 'Automatic scoring compares your wording with a reference interpretation. Start the AI server for meaning-based feedback that accepts valid alternative renderings.',
  }
}

export async function assess(scenario: Scenario, attempts: SegmentAttempt[]): Promise<Assessment> {
  const local = assessLocal(scenario, attempts)
  try {
    const res = await fetch('/api/assess', {
      method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({ scenario, attempts }),
      signal: AbortSignal.timeout(45000),
    })
    if (!res.ok) throw new Error(String(res.status))
    const ai = (await res.json()) as Partial<Assessment> & { segments?: SegmentScore[] }
    if (!ai.segments?.length) throw new Error('bad shape')
    const list = (x: unknown) => (Array.isArray(x) ? x.map(String).filter(Boolean) : [])
    const segments = ai.segments.map((s) => ({
      ...s,
      missingTerms: list(s.missingTerms), omissions: list(s.omissions), additions: list(s.additions), distortions: list(s.distortions),
      corrected: typeof s.corrected === 'string' ? s.corrected : '',
    }))
    const accuracy = avg(segments.map((s) => s.accuracy))
    const terminology = avg(segments.map((s) => s.terminology))
    const completeness = avg(segments.map((s) => s.completeness))
    const register = avg(segments.map((s) => s.register))
    const delay = local.delay
    const overall = combine(accuracy, terminology, completeness, register, delay)
    return { overall, accuracy, terminology, completeness, register, delay, segments, summary: ai.summary ?? '', priorities: list(ai.priorities), source: 'ai' }
  } catch {
    return local
  }
}
