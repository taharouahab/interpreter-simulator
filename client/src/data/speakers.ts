import type { Who } from '../lib/speech'

// Scenarios where the requester is a woman. In these the lines never address her as a man, so no wording changes were needed.
const FEMALE_REQUESTER = ['comm-housing', 'comm-school', 'hse-spill', 'comm-asylum', 'hse-injury']

/** Which voice the requester of a scenario has. AI-generated scenarios always use a man. */
export const requesterWho = (scenarioId: string): Who =>
  FEMALE_REQUESTER.some((p) => scenarioId === p || scenarioId.startsWith(p + '-')) ? 'requesterF' : 'requester'
