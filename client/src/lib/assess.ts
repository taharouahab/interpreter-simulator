import type { Assessment, Scenario, SegmentAttempt, SegmentScore } from '../types'

const norm = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9\s']/g, ' ').replace(/\s+/g, ' ').trim()

const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0)
const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)))

export function delayScore(sec: number): number {
  if (sec <= 3) return 100
  if (sec <= 8) return clamp(100 - ((sec - 3) / 5) * 40)
  return Math.max(20, clamp(60 - (sec - 8) * 5))
}

/** Offline heuristic scoring, used when no AI server is reachable. */
export function assessLocal(scenario: Scenario, attempts: SegmentAttempt[]): Assessment {
  const segments: SegmentScore[] = scenario.segments.map((seg, i) => {
    const a = attempts.find((x) => x.segmentIndex === i)
    const answer = norm(a?.answer ?? '')
    if (!answer) {
      return { segmentIndex: i, accuracy: 0, terminology: 0, completeness: 0, register: 0, missingTerms: seg.terms.map((t) => t.target), feedback: 'No interpretation was given for this segment.' }
    }
    const refTokens = norm(seg.reference).split(' ').filter((w) => w.length > 3)
    const ansSet = new Set(answer.split(' '))
    const accuracy = refTokens.length ? clamp((refTokens.filter((w) => ansSet.has(w)).length / refTokens.length) * 100 + 8) : 80
    const missing = seg.terms.filter((t) => !answer.includes(norm(t.target))).map((t) => t.target)
    const terminology = seg.terms.length ? clamp(((seg.terms.length - missing.length) / seg.terms.length) * 100) : 100
    const ratio = answer.split(' ').length / Math.max(1, norm(seg.reference).split(' ').length)
    const completeness = clamp(ratio >= 1 ? 100 - Math.max(0, ratio - 1.5) * 40 : ratio * 110)
    const informal = /\b(tu|ton|ta|tes|toi)\b/.test(answer)
    const register = informal ? 55 : 90
    const bits: string[] = []
    if (missing.length) bits.push(`Missing or different terms: ${missing.join(', ')}.`)
    if (completeness < 70) bits.push('Possible omissions: your version is noticeably shorter than expected.')
    if (informal) bits.push('Informal "tu" forms detected; professional settings call for "vous".')
    if (!bits.length) bits.push('Solid rendering of this segment.')
    return { segmentIndex: i, accuracy, terminology, completeness, register, missingTerms: missing, feedback: bits.join(' ') }
  })
  const delay = avg(attempts.map((a) => delayScore(a.delaySec)))
  const accuracy = avg(segments.map((s) => s.accuracy))
  const terminology = avg(segments.map((s) => s.terminology))
  const completeness = avg(segments.map((s) => s.completeness))
  const register = avg(segments.map((s) => s.register))
  const overall = clamp(accuracy * 0.35 + terminology * 0.2 + completeness * 0.2 + register * 0.1 + delay * 0.15)
  return {
    overall, accuracy, terminology, completeness, register, delay, segments, source: 'local',
    summary: 'Automatic scoring compares your wording with a reference interpretation. Start the AI server for meaning-based feedback that accepts valid alternative renderings.',
  }
}

export async function assess(scenario: Scenario, attempts: SegmentAttempt[]): Promise<Assessment> {
  const local = assessLocal(scenario, attempts)
  try {
    const res = await fetch('/api/assess', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scenario, attempts }),
      signal: AbortSignal.timeout(45000),
    })
    if (!res.ok) throw new Error(String(res.status))
    const ai = (await res.json()) as Partial<Assessment> & { segments?: SegmentScore[] }
    if (!ai.segments?.length) throw new Error('bad shape')
    const segments = ai.segments.map((s) => ({ ...s, missingTerms: s.missingTerms ?? [] }))
    const accuracy = avg(segments.map((s) => s.accuracy))
    const terminology = avg(segments.map((s) => s.terminology))
    const completeness = avg(segments.map((s) => s.completeness))
    const register = avg(segments.map((s) => s.register))
    const delay = local.delay
    const overall = clamp(accuracy * 0.35 + terminology * 0.2 + completeness * 0.2 + register * 0.1 + delay * 0.15)
    return { overall, accuracy, terminology, completeness, register, delay, segments, summary: ai.summary ?? '', source: 'ai' }
  } catch {
    return local
  }
}
