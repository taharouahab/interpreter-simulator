// Minimal assessment server. No dependencies. Node 20+.
// Run:  node server/index.mjs   (keys come from server/.env: GEMINI_API_KEY or ANTHROPIC_API_KEY)
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// Tiny .env loader (no dependency): looks in server/ then the repo root.
const here = path.dirname(fileURLToPath(import.meta.url))
for (const dir of [here, path.join(here, '..')]) {
  try {
    for (const line of fs.readFileSync(path.join(dir, '.env'), 'utf8').split('\n')) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)
      if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '')
    }
  } catch { /* no .env here */ }
}

const PORT = process.env.PORT || 8787
const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5'
const KEY = process.env.ANTHROPIC_API_KEY
const GEMINI_KEY = process.env.GEMINI_API_KEY
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash'
const GEMINI_API = process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com'
const PROVIDER = GEMINI_KEY ? 'gemini' : KEY ? 'anthropic' : null
const API = process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com'

function prompt({ scenario, attempts }) {
  const rows = scenario.segments.map((s, i) => {
    const a = attempts.find((x) => x.segmentIndex === i)
    return `Segment ${i}\nSpeaker (${scenario.sourceLang}): ${s.text}\nReference (${scenario.targetLang}): ${s.reference}\nKey terms: ${s.terms.map((t) => `${t.source} = ${t.target}`).join('; ') || 'none'}\nTrainee interpretation: ${a?.answer?.trim() || '(nothing)'}`
  }).join('\n\n')
  return `You are an experienced interpreter trainer assessing consecutive interpreting (${scenario.pair}) in the ${scenario.domain} domain.
Context: ${scenario.context}

Judge meaning, not word-for-word match: valid alternative renderings and synonyms are correct. Penalise omissions, additions, distortions, wrong terminology and a register unsuited to the setting (e.g. French professional settings need "vous").

${rows}

Return ONLY JSON, no markdown, in this shape:
{"summary":"2-3 sentence overall feedback in English","segments":[{"segmentIndex":0,"accuracy":0-100,"terminology":0-100,"completeness":0-100,"register":0-100,"missingTerms":["key terms that were missed or wrong"],"feedback":"one or two specific sentences in English"}]}
Include one entry per segment, in order. An empty interpretation scores 0.`
}

function parseJson(text) {
  return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1))
}

async function viaAnthropic(body) {
  const r = await fetch(`${API}/v1/messages`, {
    method: 'POST',
    headers: { 'x-api-key': KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: MODEL, max_tokens: 2000, messages: [{ role: 'user', content: prompt(body) }] }),
  })
  if (!r.ok) throw new Error(`Anthropic API ${r.status}: ${await r.text()}`)
  const data = await r.json()
  return parseJson(data.content?.map((c) => c.text ?? '').join('') ?? '')
}

async function viaGemini(body) {
  const r = await fetch(`${GEMINI_API}/v1beta/models/${GEMINI_MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'x-goog-api-key': GEMINI_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt(body) }] }],
      generationConfig: { temperature: 0.2, responseMimeType: 'application/json' },
    }),
  })
  if (!r.ok) throw new Error(`Gemini API ${r.status}: ${await r.text()}`)
  const data = await r.json()
  return parseJson(data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '')
}

const assess = (body) => (PROVIDER === 'gemini' ? viaGemini(body) : viaAnthropic(body))

http.createServer(async (req, res) => {
  const send = (code, obj) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(obj)) }
  if (req.method === 'GET' && req.url === '/api/health') return send(200, { ok: true, ai: !!PROVIDER, provider: PROVIDER })
  if (req.method !== 'POST' || req.url !== '/api/assess') return send(404, { error: 'not found' })
  if (!PROVIDER) return send(503, { error: 'Set GEMINI_API_KEY or ANTHROPIC_API_KEY' })
  let raw = ''
  for await (const chunk of req) { raw += chunk; if (raw.length > 200_000) return send(413, { error: 'too large' }) }
  try { send(200, await assess(JSON.parse(raw))) } catch (e) { console.error(e); send(500, { error: String(e.message ?? e) }) }
}).listen(PORT, () => console.log(`Assessment server on :${PORT} (AI ${PROVIDER ? 'enabled via ' + PROVIDER : 'DISABLED - set GEMINI_API_KEY or ANTHROPIC_API_KEY'})`))
