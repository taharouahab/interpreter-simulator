// Makes recorded voice files for every built-in scenario line, once, so the app does not need the voice service while people practise.
// Run it from the project folder while the server is running (see README-VOICES.md). It is safe to run again: lines that already
// have a file are skipped, so after a rate-limit stop you simply run it again later.
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const out = path.join(root, 'client', 'public', 'voices')
const base = process.env.SIM_URL || 'http://localhost:' + (process.env.PORT || 8787)
const lines = JSON.parse(fs.readFileSync(path.join(root, 'tools', 'voice-lines.json'), 'utf8'))
const redo = process.argv.includes('redo') // 'redo' makes the files that were recorded with the old setting again
const only = process.argv.slice(2).find((a) => ['ar', 'fr', 'en'].includes(a)) // optional: a language (ar, fr, en) to do first
const freshFile = path.join(root, 'tools', 'voices-fresh.json') // keys already made with the current setting
const fresh = new Set(fs.existsSync(freshFile) ? JSON.parse(fs.readFileSync(freshFile, 'utf8')) : [])
const hasFile = (k) => fs.existsSync(path.join(out, k + '.mp3')) && fs.statSync(path.join(out, k + '.mp3')).size > 500
const password = process.env.APP_PASSWORD || (() => {
  try { return /^APP_PASSWORD=(.*)$/m.exec(fs.readFileSync(path.join(root, 'server', '.env'), 'utf8'))?.[1].trim().replace(/^["']|["']$/g, '') ?? '' } catch { return '' }
})()
fs.mkdirSync(out, { recursive: true })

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
  throw new Error('Could not get ffmpeg. Try: sudo apt-get install -y ffmpeg')
}
const ffmpeg = findFfmpeg()

// When redoing, fix first the scenarios that are already complete, so they sound right as soon as possible.
const prio = new Set()
try { for (const sc of JSON.parse(fs.readFileSync(path.join(root, 'tools', 'voice-scenarios.json'), 'utf8'))) if ([...sc.requester, ...sc.other].every(hasFile)) [...sc.requester, ...sc.other].forEach((k) => prio.add(k)) } catch { /* no list: normal order */ }
const wanted = lines.filter((l) => (!only || l.lang === only) && (redo ? hasFile(l.key) && !fresh.has(l.key) : !hasFile(l.key)))
if (redo) wanted.sort((x, y) => Number(prio.has(y.key)) - Number(prio.has(x.key)))
console.log(`${lines.length} lines in total, ${wanted.length} to make.`)
let made = 0, failed = 0, streak = 0
for (const l of wanted) {
  const lang = { ar: 'ar-SA', fr: 'fr-FR', en: 'en-GB' }[l.lang]
  let audio = null
  for (let attempt = 0; attempt < 2 && !audio; attempt++) {
    try {
      const r = await fetch(base + '/api/speak', { method: 'POST', headers: { 'content-type': 'application/json', 'x-app-password': password }, body: JSON.stringify({ text: l.text, lang, who: l.who }) })
      if (r.status === 401) { console.error('The server wants the password: set APP_PASSWORD (or keep it in server/.env).'); process.exit(1) }
      if (r.ok) audio = (await r.json()).audio
      else { console.log(`  ${l.key} answered ${r.status}, waiting...`); await new Promise((ok) => setTimeout(ok, 20000)) }
    } catch (e) { console.error('Cannot reach the server at', base, '- is it running?'); process.exit(1) }
  }
  if (!audio) {
    failed++; streak++
    console.log(`  FAILED ${l.lang}/${l.who}: ${l.text.slice(0, 50)}`)
    if (streak >= 2) { console.log('\nThe voice quota seems used up for now. Everything made so far is saved. Run this again later.'); break }
    continue
  }
  streak = 0
  const wav = path.join(out, l.key + '.tmp.wav')
  fs.writeFileSync(wav, Buffer.from(audio, 'base64'))
  const enc = spawnSync(ffmpeg, ['-y', '-loglevel', 'error', '-i', wav, '-af', 'loudnorm=I=-19:TP=-2:LRA=11', '-ac', '1', '-b:a', '64k', path.join(out, l.key + '.new.mp3')])
  fs.rmSync(wav, { force: true })
  if (enc.status !== 0) { failed++; fs.rmSync(path.join(out, l.key + '.new.mp3'), { force: true }); console.log('  encode failed for', l.key, String(enc.stderr ?? '').slice(0, 200)); continue }
  fs.renameSync(path.join(out, l.key + '.new.mp3'), path.join(out, l.key + '.mp3'))
  fresh.add(l.key); fs.writeFileSync(freshFile, JSON.stringify([...fresh]))
  made++
  console.log(`  ${made + failed}/${wanted.length} ${l.lang} ${l.who}: ${l.text.slice(0, 46)}`)
}
console.log(`\nDone. Made ${made}, failed ${failed}. ${failed ? 'Run it again later for the failed ones.' : 'All lines have a voice file.'}`)
