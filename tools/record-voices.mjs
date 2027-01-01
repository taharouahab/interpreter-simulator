// Records the built-in scenario lines in BATCHES: up to 10 lines of one speaker per voice request, then cuts the audio into one
// MP3 per line at the long pauses. The free voice quota counts requests (3 a minute, 10 a day), so this is about ten times cheaper.
// Run:  bash tools/voices.sh          (records, then uploads)        bash tools/voices.sh lite   (uses the second voice model)
// No server needed. The key is read from server/.env and is never printed.
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { spawnSync } from 'node:child_process'

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const out = path.join(root, 'client', 'public', 'voices')
const work = path.join(root, 'tools', '.batches') // raw recordings are kept here, so a failed cut never costs a second request
const freshFile = path.join(root, 'tools', 'voices-fresh.json')
// Kept next to the recordings so that it is saved with them: batch sizes that failed, and Arabic vowel marks already added.
const stateFile = path.join(out, 'recorder-state.json')
const pendDir = path.join(out, '_pending') // recordings that could not be cut yet (not listed by the app)

for (const dir of [path.join(root, 'server'), root]) {
  try {
    for (const line of fs.readFileSync(path.join(dir, '.env'), 'utf8').split('\n')) {
      const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line)
      if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '')
    }
  } catch { /* no .env here */ }
}
const KEY = process.env.GEMINI_API_KEY
if (!KEY) { console.error('No GEMINI_API_KEY found in server/.env'); process.exit(1) }
const API = process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com'
const args = process.argv.slice(2)
const MODEL = args.includes('lite') ? 'gemini-3.8-flash-lite-tts' : 'gemini-3.8-flash-tts'
const only = args.find((a) => ['ar', 'fr', 'en'].includes(a))
const GAP = Number(process.env.BATCH_GAP_MS || 25000) // 3 requests a minute
const MAX_LINES = 8, MAX_CHARS = 900
const VOICES = { requester: process.env.TTS_VOICE_REQUESTER || 'Orus', requesterF: process.env.TTS_VOICE_REQUESTER_FEMALE || 'Kore', other: process.env.TTS_VOICE_OTHER || 'Charon', otherF: process.env.TTS_VOICE_OTHER_FEMALE || 'Sulafat', operator: process.env.TTS_VOICE_OPERATOR || 'Aoede' }
const PERSONA = { requester: 'a professional man', requesterF: 'a professional woman', other: 'an ordinary man speaking for himself', otherF: 'an ordinary woman speaking for herself', operator: 'a friendly telephone operator, a woman' }
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms))
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')) } catch { return d } }

fs.mkdirSync(out, { recursive: true })
fs.mkdirSync(work, { recursive: true })
fs.writeFileSync(path.join(work, '.gitignore'), '*\n')
const lines = readJson(path.join(root, 'tools', 'voice-lines.json'), [])
const scenarios = readJson(path.join(root, 'tools', 'voice-scenarios.json'), [])
const fresh = new Set(readJson(freshFile, []))
const saveFresh = () => fs.writeFileSync(freshFile, JSON.stringify([...fresh]))
saveFresh()
const state = readJson(stateFile, { max: {}, vowels: {} })
const saveState = () => fs.writeFileSync(stateFile, JSON.stringify(state))
const hasFile = (k) => fs.existsSync(path.join(out, k + '.mp3')) && fs.statSync(path.join(out, k + '.mp3')).size > 500
// Recordings found to be wrong (listed with a fingerprint, so a good new recording is never removed).
for (const [k, print] of Object.entries(readJson(path.join(root, 'tools', 'voices-redo.json'), {}))) {
  const f = path.join(out, k + '.mp3')
  if (!fs.existsSync(f) || crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex') !== print) continue
  fs.unlinkSync(f)
  fresh.delete(k); saveFresh()
  console.log(`Removed a wrong recording; it will be recorded again: ${k}`)
}

function findFfmpeg() {
  for (const bin of ['ffmpeg', path.join(root, 'tools', '.ffmpeg', 'node_modules', 'ffmpeg-static', 'ffmpeg')]) {
    if (spawnSync(bin, ['-version']).status === 0) return bin
  }
  console.log('ffmpeg not found; downloading a copy (one time)...')
  const dir = path.join(root, 'tools', '.ffmpeg')
  fs.mkdirSync(dir, { recursive: true })
  spawnSync('npm', ['install', '--prefix', dir, 'ffmpeg-static'], { stdio: 'inherit' })
  const bin = path.join(dir, 'node_modules', 'ffmpeg-static', 'ffmpeg')
  if (spawnSync(bin, ['-version']).status === 0) return bin
  console.error('Could not get ffmpeg. Try: sudo apt-get install -y ffmpeg'); process.exit(1)
}
const ffmpeg = findFfmpeg()

// Order: finish whole scenarios one by one (first the ones that already have old recordings, then the nearest to complete).
const todo = lines.filter((l) => !fresh.has(l.key) && (!only || l.lang === only))
const todoKeys = new Set(todo.map((l) => l.key))
const rank = new Map()
const score = (s) => { const all = [...s.requester, ...s.other]; if (s.id.startsWith('hse-toolbox')) return -1 // asked for first: the safety briefing
  return (all.every(hasFile) ? 0 : 1000) + all.filter((k) => todoKeys.has(k)).length }
;[...scenarios].sort((a, b) => score(a) - score(b)).forEach((s, i) => [...s.requester, ...s.other].forEach((k) => { if (!rank.has(k)) rank.set(k, i) }))
const rankOf = (l) => rank.get(l.key) ?? 9999
const groups = new Map()
for (const l of [...todo].sort((a, b) => rankOf(a) - rankOf(b))) {
  const g = l.lang + '|' + l.who
  if (!groups.has(g)) groups.set(g, [])
  groups.get(g).push(l)
}
const queue = []
for (const items of groups.values()) {
  let batch = [], chars = 0
  for (const l of items) {
    if (batch.length && (batch.length + 1 > MAX_LINES || chars + l.text.length > MAX_CHARS)) { queue.push(batch); batch = []; chars = 0 }
    batch.push(l); chars += l.text.length
  }
  if (batch.length) queue.push(batch)
}
queue.sort((a, b) => rankOf(a[0]) - rankOf(b[0]))
// A recording that could not be cut is kept and tried again on every run: the same words are never requested twice.
const kept = new Map()
for (const f of fs.existsSync(pendDir) ? fs.readdirSync(pendDir).filter((x) => x.endsWith('.json')) : []) {
  const saved = readJson(path.join(pendDir, f), [])
  const items = (Array.isArray(saved) ? saved : saved.keys ?? []).map((k) => lines.find((l) => l.key === k))
  const audio = ['.mp3', '.flac'].map((e) => path.join(pendDir, f.replace('.json', e))).find((x) => fs.existsSync(x))
  if (audio && items.length && items.every(Boolean) && items.some((l) => todoKeys.has(l.key))) kept.set(items, audio)
  else for (const e of ['.json', '.mp3', '.flac']) fs.rmSync(path.join(pendDir, f.replace('.json', e)), { force: true })
}
const waiting = new Set([...kept.keys()].flat().map((l) => l.key))
const rest = queue.map((b) => b.filter((l) => !waiting.has(l.key))).filter((b) => b.length)
queue.length = 0
queue.push(...kept.keys(), ...rest)
console.log(`${lines.length} lines in total, ${todo.length} still to record, about ${queue.length} voice requests (model: ${MODEL}).`)

// Arabic vowel marks, one small text request for a whole batch. The words must stay exactly the same.
const strip = (x) => x.replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/\s+/g, ' ').trim()
async function vowels(items) {
  const need = items.filter((l) => !state.vowels[l.key])
  if (need.length) {
    const prompt = `Add full Arabic diacritics (tashkeel: fatha, damma, kasra, sukun, shadda, tanwin) to these spoken Modern Standard Arabic lines so that a text-to-speech voice pronounces every word correctly, including names and medical, legal or technical terms. Do not put case-ending vowels or tanween on the last letter of words (speak it as in natural conversation, pausing form). Do not change, add or remove any word or punctuation mark. Reply with the same ${need.length} lines, in the same order, one per line, with no numbers and nothing else.\n\n${need.map((l) => l.text.replace(/\n/g, ' ')).join('\n')}`
    for (const model of [...new Set([process.env.GEMINI_MODEL, 'gemini-3.5-flash-lite'].filter(Boolean))]) {
      try {
        const r = await fetch(`${API}/v1beta/models/${model}:generateContent`, { method: 'POST', headers: { 'x-goog-api-key': KEY, 'content-type': 'application/json' }, signal: AbortSignal.timeout(40000), body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0 } }) })
        if (!r.ok) continue
        const got = ((await r.json()).candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '').split('\n').map((x) => x.trim()).filter(Boolean)
        if (got.length !== need.length) continue
        need.forEach((l, i) => { state.vowels[l.key] = strip(got[i]) === strip(l.text) ? got[i] : l.text })
        saveState()
        break
      } catch { /* try the next model */ }
    }
    if (need.some((l) => !state.vowels[l.key])) return null
  }
  // no case/tanween marks at the end of words: the voice stumbles on them
  return items.map((l) => state.vowels[l.key].replace(/[\u064B\u064C\u064D](?=[\u0627\u0649]?[\u064B-\u0652]*(?:\s|[.,;:!?؟،؛…]|$))/g, ''))
}

function pcmToWav(pcm, rate) {
  const h = Buffer.alloc(44)
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8)
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22)
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34)
  h.write('data', 36); h.writeUInt32LE(pcm.length, 40)
  return Buffer.concat([h, pcm])
}

let lastStart = 0
function stop(msg) { summary(); console.log('\n' + msg); process.exit(0) }
// One voice request. Waits to stay under 3 a minute; stops the whole run when today's quota is used up.
async function speak(items, spoken) {
  const { lang, who } = items[0]
  const style = `${PERSONA[who]} on a real phone call; relaxed, human and conversational, with natural rhythm and small natural pauses; not an announcer${lang === 'ar' ? '; Arabic with correct vowels and pronunciation' : ''}, at a natural, unhurried pace${items.length > 1 ? '; each paragraph is a separate take: stay silent for three seconds between paragraphs, but pause only briefly between the sentences inside one paragraph' : ''}`
  const body = JSON.stringify({ contents: [{ role: 'user', parts: [{ text: spoken.join(' <long pause> <long pause>\n\n'), speech_metadata: { style } }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { voice: VOICES[who] } } } })
  for (let attempt = 0; attempt < 2; attempt++) {
    await sleep(Math.max(0, lastStart + GAP - Date.now()))
    lastStart = Date.now()
    let r
    try { r = await fetch(`${API}/v1beta/models/${MODEL}:generateContent`, { method: 'POST', headers: { 'x-goog-api-key': KEY, 'content-type': 'application/json' }, signal: AbortSignal.timeout(300000), body }) }
    catch (e) { console.log('  no answer from Google:', String(e.message ?? e).slice(0, 80)); continue }
    if (r.ok) {
      const c = (await r.json()).candidates?.[0]
      const part = c?.content?.parts?.find((x) => x.inlineData?.data || x.inline_data?.data)
      const inl = part?.inlineData ?? part?.inline_data
      if (!inl?.data || (c.finishReason && c.finishReason !== 'STOP')) { console.log(`  Google returned no complete audio (${c?.finishReason ?? 'empty'}).`); return null }
      const buf = Buffer.from(inl.data, 'base64')
      if (buf.subarray(0, 4).toString() === 'RIFF') return buf
      return pcmToWav(buf, Number(/rate=(\d+)/.exec(inl.mimeType ?? inl.mime_type ?? '')?.[1]) || 24000)
    }
    const text = (await r.text()).split(KEY).join('***')
    if (r.status === 429) {
      if (/PerDay/i.test(text)) stop(`Today's quota for ${MODEL} is used up. It restarts around 09:00 Algiers time: run the same command then.`)
      if (attempt === 0) { console.log('  Too fast, waiting one minute...'); await sleep(Number(process.env.BATCH_GAP_MS ? GAP : 65000)); continue }
      stop(`Google still answers "too many requests" for ${MODEL}. Run the same command later.`)
    }
    if (r.status >= 500 && attempt === 0) { console.log(`  Google answered ${r.status}, trying once more...`); continue }
    stop(`Google answered ${r.status}: ${/"message":\s*"([^"]{0,200})/.exec(text)?.[1] ?? 'no details'}`)
  }
  return null
}

// The quiet stretches of a recording.
function pauses(wav, noise) {
  const dur = (fs.statSync(wav).size - 44) / 48000
  const r = spawnSync(ffmpeg, ['-hide_banner', '-nostats', '-i', wav, '-af', `silencedetect=n=${noise}dB:d=0.25`, '-f', 'null', '-'], { encoding: 'utf8' })
  const sil = []
  let from = null
  for (const m of r.stderr.matchAll(/silence_(start|end): (-?[\d.]+)/g)) {
    if (m[1] === 'start') from = Math.max(0, Number(m[2]))
    else if (from !== null) { sil.push([from, Number(m[2])]); from = null }
  }
  if (from !== null) sil.push([from, dur])
  let start = 0, end = dur
  if (sil.length && sil[0][0] < 0.05) start = sil.shift()[1]
  if (sil.length && sil[sil.length - 1][1] > dur - 0.05) end = sil.pop()[0]
  return { sil, start, end, dur }
}
const spansFrom = (chosen, start, end) => [...chosen.map((s, i) => [i ? chosen[i - 1][1] : start, s[0]]), [chosen[chosen.length - 1][1], end]]
// each piece must be about as long as its text suggests
function fits(spans, items, lo, hi, slack) {
  const total = spans.reduce((n, [a, b]) => n + b - a, 0)
  const weight = items.map((l) => l.text.length + 6)
  const sum = weight.reduce((n, w) => n + w, 0)
  return spans.every(([a, b], i) => { const exp = total * weight[i] / sum; return b - a > 0.3 && (((b - a) / exp >= lo && (b - a) / exp <= hi) || Math.abs(b - a - exp) < slack) })
}

// Cuts the recording at the long pauses. Returns one [start, end] per line, or null if it cannot be sure which is which.
function cut(wav, items) {
  const want = items.length
  for (const noise of [-42, -36, -50]) {
    const { sil, start, end } = pauses(wav, noise)
    if (end - start < 0.3) continue
    if (want === 1) return [[start, end]]
    const bySize = [...sil].sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]))
    if (bySize.length < want - 1) continue
    const chosen = bySize.slice(0, want - 1).sort((a, b) => a[0] - b[0])
    const shortest = Math.min(...chosen.map((s) => s[1] - s[0]))
    const other = bySize.length > want - 1 ? bySize[want - 1][1] - bySize[want - 1][0] : 0
    if (shortest < 0.7) continue
    const spans = spansFrom(chosen, start, end)
    if (shortest >= other * 1.25 ? fits(spans, items, 0.55, 1.8, 1.2) : fits(spans, items, 0.75, 1.35, 0.6)) return spans
  }
  return null
}

// When the longest pauses do not fit the text, try the other sets of pauses and keep the one whose pieces fit clearly best.
function bestFit(wav, items) {
  const need = items.length - 1
  const { sil, start, end } = pauses(wav, -42)
  const cand = sil.filter(([a, b]) => b - a >= 0.6).sort((x, y) => (y[1] - y[0]) - (x[1] - x[0])).slice(0, need + 6).sort((x, y) => x[0] - y[0])
  if (need < 1 || cand.length < need) return null
  const weight = items.map((l) => l.text.length + 6)
  const sum = weight.reduce((n, w) => n + w, 0)
  let best = null, second = Infinity
  const pick = (from, chosen) => {
    if (chosen.length === need) {
      const spans = spansFrom(chosen, start, end)
      const total = spans.reduce((n, [a, b]) => n + Math.max(0.01, b - a), 0)
      const score = spans.reduce((n, [a, b], i) => n + Math.log(Math.max(0.01, b - a) / (total * weight[i] / sum)) ** 2, 0)
      if (!best || score < best.score) { if (best) second = best.score; best = { spans, score } } else if (score < second) second = score
      return
    }
    for (let k = from; k <= cand.length - (need - chosen.length); k++) pick(k + 1, [...chosen, cand[k]])
  }
  pick(0, [])
  return best && fits(best.spans, items, 0.7, 1.4, 0.6) && second > best.score * 2 + 0.05 ? best.spans : null
}

// When that is not enough either, a text model listens and says when each line starts; the cut is then made at the nearest pause.
// Returns the pieces, null if that did not work, or 'unavailable' if no model could be asked.
async function locate(wav, items) {
  const mp3 = wav + '.listen.mp3'
  if (spawnSync(ffmpeg, ['-y', '-loglevel', 'error', '-i', wav, '-b:a', '64k', mp3]).status !== 0) return 'unavailable'
  const data = fs.readFileSync(mp3).toString('base64')
  fs.rmSync(mp3, { force: true })
  const prompt = `This recording is one speaker reading the ${items.length} numbered lines below, in order, with a pause between lines. For each line, give the moment the speaker starts saying it, in seconds from the beginning (for example 75.4, not 1:15). Reply with only a JSON array of ${items.length} numbers. If any line is missing, cut off or not spoken, reply with [].\n\n${items.map((l, i) => `${i + 1}. ${l.text.replace(/\n/g, ' ')}`).join('\n')}`
  let times = null, asked = false
  for (const model of [...new Set([process.env.GEMINI_MODEL, 'gemini-3.5-flash-lite'].filter(Boolean))]) {
    try {
      const r = await fetch(`${API}/v1beta/models/${model}:generateContent`, { method: 'POST', headers: { 'x-goog-api-key': KEY, 'content-type': 'application/json' }, signal: AbortSignal.timeout(90000), body: JSON.stringify({ contents: [{ role: 'user', parts: [{ inlineData: { mimeType: 'audio/mp3', data } }, { text: prompt }] }], generationConfig: { temperature: 0, responseMimeType: 'application/json' } }) })
      if (!r.ok) { console.log(`  (listening model ${model} answered ${r.status})`); continue }
      asked = true
      const text = (await r.json()).candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? ''
      times = JSON.parse(/\[[\s\S]*\]/.exec(text)?.[0] ?? 'null')
      break
    } catch { /* try the next model */ }
  }
  if (!asked) return 'unavailable'
  console.log(`  It heard the lines starting at: ${JSON.stringify(times)}`)
  if (!Array.isArray(times) || times.length !== items.length || !times.every((t, i) => typeof t === 'number' && (!i || t > times[i - 1]))) return null
  for (const noise of [-42, -36, -50]) {
    const { sil, start, end } = pauses(wav, noise)
    const chosen = []
    let next = 0
    for (let i = 1; i < items.length; i++) {
      let best = -1, score = Infinity
      for (let k = next; k < sil.length; k++) {
        const off = Math.abs(sil[k][1] - times[i])
        const sc = off - 0.6 * Math.min(sil[k][1] - sil[k][0], 2)
        if (off <= 2.5 && sc < score) { best = k; score = sc }
      }
      if (best < 0) break
      chosen.push(sil[best]); next = best + 1
    }
    if (chosen.length !== items.length - 1) continue
    const spans = spansFrom(chosen, start, end)
    if (fits(spans, items, 0.65, 1.5, 0.8)) return spans
  }
  return null
}

// A second listen: is each piece exactly its own line? Returns one true/false per line, or 'unavailable'.
async function verify(wav, items, spans) {
  const parts = []
  for (let i = 0; i < items.length; i++) {
    const [a, b] = spans[i]
    const clip = `${wav}.${i}.mp3`
    const from = Math.max(0, a - 0.12)
    if (spawnSync(ffmpeg, ['-y', '-loglevel', 'error', '-ss', from.toFixed(3), '-t', (b + 0.2 - from).toFixed(3), '-i', wav, '-b:a', '64k', clip]).status !== 0) return 'unavailable'
    parts.push({ text: `Clip ${i + 1} should say: ${items[i].text.replace(/\n/g, ' ')}` }, { inlineData: { mimeType: 'audio/mp3', data: fs.readFileSync(clip).toString('base64') } })
    fs.rmSync(clip, { force: true })
  }
  parts.push({ text: `For each of the ${items.length} clips, answer true only if it says its whole line from the first word to the last, with no words missing and nothing from another line. Reply with only a JSON array of ${items.length} values, true or false.` })
  for (const model of [...new Set([process.env.GEMINI_MODEL, 'gemini-3.5-flash-lite'].filter(Boolean))]) {
    try {
      const r = await fetch(`${API}/v1beta/models/${model}:generateContent`, { method: 'POST', headers: { 'x-goog-api-key': KEY, 'content-type': 'application/json' }, signal: AbortSignal.timeout(90000), body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { temperature: 0, responseMimeType: 'application/json' } }) })
      if (!r.ok) { console.log(`  (listening model ${model} answered ${r.status})`); continue }
      const got = JSON.parse(/\[[\s\S]*\]/.exec((await r.json()).candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '')?.[0] ?? 'null')
      return Array.isArray(got) && got.length === items.length ? got.map((x) => x === true) : items.map(() => false)
    } catch { /* try the next model */ }
  }
  return 'unavailable'
}

function save(wav, items, spans) {
  const loud = wav + '.loud.wav'
  let ok = spawnSync(ffmpeg, ['-y', '-loglevel', 'error', '-i', wav, '-af', 'loudnorm=I=-19:TP=-2:LRA=11', '-ar', '24000', '-ac', '1', loud]).status === 0
  items.forEach((l, i) => {
    if (!ok) return
    const [a, b] = spans[i]
    const from = Math.max(0, a - 0.12)
    ok = spawnSync(ffmpeg, ['-y', '-loglevel', 'error', '-ss', from.toFixed(3), '-t', (b + 0.2 - from).toFixed(3), '-i', loud, '-ac', '1', '-b:a', '64k', path.join(out, l.key + '.new.mp3')]).status === 0
  })
  fs.rmSync(loud, { force: true })
  if (!ok) { items.forEach((l) => fs.rmSync(path.join(out, l.key + '.new.mp3'), { force: true })); stop('ffmpeg could not write the files. Send these lines to Claude.') }
  for (const l of items) { fs.renameSync(path.join(out, l.key + '.new.mp3'), path.join(out, l.key + '.mp3')); fresh.add(l.key) }
  saveFresh()
}

let made = 0, held = 0
function summary() {
  const full = scenarios.filter((s) => [...s.requester, ...s.other].every((k) => fresh.has(k))).length
  console.log(`\nRecorded ${made} lines in this run. ${lines.filter((l) => !fresh.has(l.key)).length} still to do. ${full} of ${scenarios.length} scenarios have the new voice on every line.`)
  if (held) console.log(`${held} recording(s) are kept and still have to be cut. Tell Claude: they can be looked at without using the voice quota.`)
}

// Saves the pieces that are still needed.
function keepGood(wav, items, spans, good, how) {
  const at = items.map((l, i) => i).filter((i) => good[i] && !fresh.has(items[i].key))
  if (!at.length) return
  save(wav, at.map((i) => items[i]), at.map((i) => spans[i]))
  made += at.length
  console.log(`  ✓ saved ${at.length}${how}`)
}
while (queue.length) {
  const items = queue.shift()
  const id = crypto.createHash('sha1').update(MODEL + items.map((l) => l.key).join()).digest('hex').slice(0, 16)
  const wav = path.join(work, id + '.wav')
  const old = kept.get(items)
  const keep = old ? old.replace(/\.(mp3|flac)$/, '') : path.join(pendDir, id)
  console.log(`\n${items[0].lang} ${items[0].who}: ${items.length} line(s), "${items[0].text.slice(0, 40)}..."${old ? ' (kept recording)' : ''}`)
  if (old) spawnSync(ffmpeg, ['-y', '-loglevel', 'error', '-i', old, '-ar', '24000', '-ac', '1', '-c:a', 'pcm_s16le', wav])
  if (!fs.existsSync(wav)) {
    if (old) continue
    let spoken = items.map((l) => l.text)
    if (items[0].lang === 'ar') {
      spoken = await vowels(items)
      if (!spoken) { console.log('  Could not add Arabic vowel marks right now; these Arabic lines are left for the next run.'); continue }
    }
    const audio = await speak(items, spoken)
    if (!audio) continue
    fs.writeFileSync(wav, audio)
  }
  const forget = () => { for (const e of ['.json', '.mp3', '.flac']) fs.rmSync(keep + e, { force: true }) }
  const clear = cut(wav, items)
  if (clear) { keepGood(wav, items, clear, items.map(() => true), ''); forget(); continue }
  if (items.length === 1) { console.log('  The recording was silent; left for the next run.'); fs.rmSync(wav, { force: true }); forget(); continue }
  const found = pauses(wav, -42).sil.map(([a, b]) => b - a).sort((a, b) => b - a).slice(0, items.length + 3)
  console.log(`  The longest pauses do not match the lines (need ${items.length - 1}; found, in seconds: ${found.map((n) => n.toFixed(1)).join(' ')}).`)
  let done = false
  for (const find of [bestFit, locate]) {
    const spans = await find(wav, items)
    if (!spans || spans === 'unavailable') continue
    const checked = await verify(wav, items, spans)
    if (checked === 'unavailable') continue
    console.log(`  Listening check: ${checked.filter(Boolean).length} of ${items.length} pieces correct.`)
    keepGood(wav, items, spans, checked, ' (checked by listening)')
    if (items.every((l) => fresh.has(l.key))) { done = true; break }
  }
  if (done) { forget(); continue }
  // keep the audio: it can be cut later without a new voice request
  held++
  if (!old) {
    fs.mkdirSync(pendDir, { recursive: true })
    if (spawnSync(ffmpeg, ['-y', '-loglevel', 'error', '-i', wav, '-b:a', '128k', keep + '.mp3']).status === 0) fs.writeFileSync(keep + '.json', JSON.stringify(items.map((l) => l.key)))
  }
  console.log('  Kept this recording to cut later; no new voice request will be needed.')
  fs.rmSync(wav, { force: true })
}
summary()
