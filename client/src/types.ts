export type PairId = 'EN-FR' | 'EN-AR' | 'FR-AR'

export type DomainId = 'medical' | 'legal' | 'community' | 'hse'

export interface Term { source: string; target: string; note?: string }

export interface Segment {
  speaker: string        // who is speaking
  back?: boolean         // spoken by the other party in the target language; interpret back into the source language
  text: string           // source-language utterance
  reference: string      // model interpretation (target language)
  terms: Term[]          // key terms expected in the interpretation
}

export interface Scenario {
  id: string
  generated?: boolean
  domain: DomainId
  title: string
  level: 'Beginner' | 'Intermediate' | 'Advanced'
  pair: PairId
  sourceLang: string     // BCP-47 for speech
  targetLang: string
  context: string
  segments: Segment[]
}

export interface SegmentAttempt {
  segmentIndex: number
  answer: string
  delaySec: number       // time from end of speaker audio to first input
  typed?: boolean        // answer was typed (delay is not meaningful)
  repeats?: number       // times the interpreter asked the speaker to repeat
  slowed?: number        // times the interpreter asked the speaker to slow down
  condition?: Conditions // line condition for this segment
}

export type Conditions = 'clear' | 'fast' | 'noisy' | 'upset' | 'hesitant' | 'mixed'

export interface SegmentScore {
  segmentIndex: number
  accuracy: number       // 0-100
  terminology: number
  completeness: number
  register: number
  missingTerms: string[]
  omissions?: string[]     // source information left out
  additions?: string[]     // information not in the source
  distortions?: string[]   // meaning changed (wrong term, number, modality...)
  corrected?: string       // suggested stronger rendering
  feedback: string
}

export interface Assessment {
  overall: number
  accuracy: number
  terminology: number
  completeness: number
  register: number
  delay: number | null   // null when every answer was typed
  segments: SegmentScore[]
  summary: string
  priorities?: string[]    // what to work on next
  source: 'ai' | 'local'
}

export interface ProtocolCheck { id: string; label: string; ok: boolean }
export interface ProtocolResult { text: string; checks: ProtocolCheck[] }
export interface Protocol { operator?: ProtocolResult; opening?: ProtocolResult; closing?: ProtocolResult }

export interface Session {
  id: string
  date: string
  scenarioId: string
  scenarioTitle: string
  domain: DomainId
  attempts: SegmentAttempt[]
  assessment: Assessment
  protocol?: Protocol     // opening and closing scripts, when practised
  conditions?: Conditions // line conditions chosen for the call
  durationSec?: number    // how long the call lasted
}
