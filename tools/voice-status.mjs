// Shows, for every built-in scenario, how many of each speaker's lines already have a recorded voice file.
// A speaker plays from recordings only when ALL of their lines are done.
import fs from 'node:fs'
import path from 'node:path'
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const have = new Set(fs.readdirSync(path.join(root, 'client', 'public', 'voices')).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)))
const list = JSON.parse(fs.readFileSync(path.join(root, 'tools', 'voice-scenarios.json'), 'utf8'))
let full = 0
for (const s of list) {
  const r = s.requester.filter((k) => have.has(k)).length, o = s.other.filter((k) => have.has(k)).length
  const rOk = r === s.requester.length, oOk = o === s.other.length
  if (rOk && oOk) full++
  console.log(`${rOk && oOk ? '✅' : rOk ? '🟡' : '⬜'} ${s.pair} ${s.title}: caller (${s.who}) ${r}/${s.requester.length}${rOk ? ' ✓' : ''} · other ${o}/${s.other.length}${oOk ? ' ✓' : ''}`)
}
console.log(`\n${full} of ${list.length} scenarios fully recorded. ✅ both done · 🟡 caller done · ⬜ caller not done`)
