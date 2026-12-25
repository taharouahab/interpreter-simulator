// Real-voice recordings. A recording is a file /voices/<key>.mp3 where the key is made from the line's language and text,
// so the same line is shared by every scenario that uses it. The server lists which keys exist.

/** 53-bit string hash (cyrb53), written out as 14 hex characters. Must stay identical to tools/voice-key.mjs. */
export function lineKey(lang: string, text: string): string {
  const str = lang.slice(0, 2).toLowerCase() + '|' + text.trim().replace(/\s+/g, ' ')
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0')
}

export const clipUrl = (lang: string, text: string) => `/voices/${lineKey(lang, text)}.mp3`

let cache: Promise<Set<string>> | null = null
/** The keys of all recordings on the server (empty when there are none or the server cannot be reached). */
export function loadRecordings(): Promise<Set<string>> {
  cache ??= fetch('/api/voices', { signal: AbortSignal.timeout(8000) })
    .then((r) => (r.ok ? (r.json() as Promise<{ keys?: string[] }>) : { keys: [] }))
    .then((j) => new Set(j.keys ?? []))
    .catch(() => { cache = null; return new Set<string>() })
  return cache
}
