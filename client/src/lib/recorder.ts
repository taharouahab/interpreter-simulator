export const canRecord = typeof window !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined'

export interface Recording { blob: Blob; url: string }

/** Starts recording the microphone. Returns a stop function; onStop receives the finished recording. */
export async function startRecording(onStop: (r: Recording) => void, maxMs = 40000, silenceMs = 0, onFirstPause?: () => void): Promise<() => void> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  let vad: ReturnType<typeof setInterval> | undefined
  let vctx: AudioContext | undefined
  const rec = new MediaRecorder(stream)
  const chunks: Blob[] = []
  let timer: ReturnType<typeof setTimeout>
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data) }
  rec.onstop = () => {
    clearTimeout(timer); if (vad) clearInterval(vad); void vctx?.close()
    stream.getTracks().forEach((t) => t.stop())
    const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' })
    onStop({ blob, url: URL.createObjectURL(blob) })
  }
  rec.start()
  // Optional hands-free mode: stop by itself once the speaker has talked and then gone quiet.
  if (silenceMs > 0 || onFirstPause) {
    try {
      vctx = new AudioContext()
      const an = vctx.createAnalyser(); an.fftSize = 1024
      vctx.createMediaStreamSource(stream).connect(an)
      const buf = new Float32Array(an.fftSize)
      const t0 = Date.now(); let lastVoice = 0
      let talked = 0, paused = false
      vad = setInterval(() => {
        an.getFloatTimeDomainData(buf)
        let sum = 0; for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i]
        const now = Date.now()
        if (Math.sqrt(sum / buf.length) > 0.02) { lastVoice = now; talked += 100 }
        // The first real pause, after a few seconds of talking.
        if (!paused && onFirstPause && talked >= 4000 && now - lastVoice >= 900) { paused = true; onFirstPause() }
        if (silenceMs <= 0) return
        const quiet = (lastVoice ? now - lastVoice : 0) >= silenceMs
        const never = !lastVoice && now - t0 > 12000
        if ((quiet || never) && rec.state === 'recording') rec.stop()
      }, 100)
    } catch { /* no analyser: the trainee stops it by tapping */ }
  }
  timer = setTimeout(() => { if (rec.state === 'recording') rec.stop() }, maxMs)
  return () => { if (rec.state === 'recording') rec.stop() }
}

/** Decodes a recording, converts it to 16 kHz mono WAV (a format every speech API accepts) and returns it as base64. */
export async function toWavBase64(blob: Blob): Promise<string> {
  const ctx = new AudioContext()
  const decoded = await ctx.decodeAudioData(await blob.arrayBuffer())
  void ctx.close()
  const rate = 16000
  const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(decoded.duration * rate)), rate)
  const src = off.createBufferSource()
  src.buffer = decoded; src.connect(off.destination); src.start()
  const pcm = (await off.startRendering()).getChannelData(0)

  const view = new DataView(new ArrayBuffer(44 + pcm.length * 2))
  const str = (o: number, t: string) => { for (let i = 0; i < t.length; i++) view.setUint8(o + i, t.charCodeAt(i)) }
  str(0, 'RIFF'); view.setUint32(4, 36 + pcm.length * 2, true); str(8, 'WAVE'); str(12, 'fmt ')
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true)
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true)
  str(36, 'data'); view.setUint32(40, pcm.length * 2, true)
  for (let i = 0; i < pcm.length; i++) view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, pcm[i])) * 0x7fff, true)

  const bytes = new Uint8Array(view.buffer)
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin)
}
