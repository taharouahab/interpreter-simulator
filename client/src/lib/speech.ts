export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

export function speak(text: string, lang: string, onEnd: () => void): () => void {
  if (!canSpeak) { onEnd(); return () => {} }
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = lang
  u.rate = 0.95
  let done = false
  // Some browsers never fire onend; fall back to an estimated duration.
  const timer = setTimeout(() => finish(), text.split(/\s+/).length * 600 + 4000)
  const finish = () => { if (!done) { done = true; clearTimeout(timer); onEnd() } }
  u.onend = finish
  u.onerror = finish
  window.speechSynthesis.speak(u)
  return () => { done = true; clearTimeout(timer); window.speechSynthesis.cancel() }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Rec = any
const Ctor = typeof window !== 'undefined'
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ? ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition) : undefined

export const canListen = !!Ctor

export function listen(lang: string, onText: (t: string) => void, onEnd: () => void): () => void {
  if (!Ctor) { onEnd(); return () => {} }
  const r: Rec = new Ctor()
  r.lang = lang
  r.continuous = true
  r.interimResults = true
  r.onresult = (e: Rec) => {
    let t = ''
    for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript + ' '
    onText(t.trim())
  }
  r.onend = onEnd
  r.onerror = onEnd
  r.start()
  return () => { try { r.stop() } catch { /* ignore */ } }
}
