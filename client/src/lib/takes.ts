// Your opening and closing recordings, kept in memory only so you can hear them on the results page.
// Never saved to storage or synced; they disappear when the page is reloaded.
export type TakeKind = 'operator' | 'opening' | 'closing' | 'ask'
const takes: Partial<Record<TakeKind, string>> = {}
export function setTake(kind: TakeKind, url: string) {
  if (takes[kind]) URL.revokeObjectURL(takes[kind]!)
  takes[kind] = url
}
export const getTake = (kind: TakeKind) => takes[kind]
export function clearTakes() {
  for (const k of ['operator', 'opening', 'closing', 'ask'] as const) { if (takes[k]) URL.revokeObjectURL(takes[k]!); delete takes[k] }
}
