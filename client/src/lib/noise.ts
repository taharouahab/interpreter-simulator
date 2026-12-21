/** A quiet bed of line noise played while a speaker talks, to simulate a poor connection. Returns a stop function. */
export function startNoise(): () => void {
  try {
    const ctx = new AudioContext()
    void ctx.resume()
    const len = ctx.sampleRate * 2
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 2400
    const gain = ctx.createGain(); gain.gain.value = 0.06
    src.connect(filter); filter.connect(gain); gain.connect(ctx.destination)
    src.start()
    let done = false
    return () => { if (done) return; done = true; try { src.stop() } catch { /* ignore */ } ctx.close().catch(() => {}) }
  } catch { return () => {} }
}
