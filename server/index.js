import express from 'express'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import glossary from '../shared/glossary.json' with { type: 'json' }

const here = path.dirname(fileURLToPath(import.meta.url))
const DIST = path.join(here, '..', 'dist')
const PORT = Number(process.env.PORT) || 3000

const WISPR_KEY = (process.env.WISPR_API_KEY || '').trim()
const WISPR_URL = 'https://platform-api.wisprflow.ai/api/v1/dash'
// Hindi, with English words mixed in.
const LANGUAGES = ['hi', 'en']

// Weaving words go to Wispr as dictionary context, so "बूटी" stays बूटी and not "ब्यूटी".
const DICTIONARY = [
  ...new Set(
    ['product_type', 'fabric', 'technique', 'motif', 'origin'].flatMap((cat) =>
      glossary[cat].flatMap((e) => (e.gloss ? [e.hi, e.en] : [e.hi])),
    ),
  ),
]

function wispr(audio, languages) {
  const body = {
    audio,
    context: { app: { name: 'Vaani', type: 'other' }, dictionary_context: DICTIONARY },
    // Older request shape. Wispr ignores it when `context` is present.
    properties: { app_type: 'other', dictionary: DICTIONARY },
  }
  if (languages.length) {
    body.language = languages
    body.properties.language = languages[0]
  }
  return fetch(`${WISPR_URL}/api`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${WISPR_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  })
}

const app = express()
app.disable('x-powered-by')

// A public demo link must not burn through the Wispr quota.
const hits = new Map()
function limit(req, res, next) {
  const now = Date.now()
  const list = (hits.get(req.ip) || []).filter((t) => now - t < 10 * 60_000)
  if (list.length >= 120) return res.status(429).json({ error: 'too_many_requests' })
  list.push(now)
  hits.set(req.ip, list)
  if (hits.size > 5000) hits.clear()
  next()
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, speech: WISPR_KEY ? 'wispr' : 'browser' })
})

// Wispr recommends a warm-up call when the user starts to speak. Once a minute is enough.
let warmedAt = 0
app.post('/api/warmup', (_req, res) => {
  if (WISPR_KEY && Date.now() - warmedAt > 50_000) {
    warmedAt = Date.now()
    fetch(`${WISPR_URL}/warmup_dash`, { signal: AbortSignal.timeout(5_000) }).catch(() => {})
  }
  res.status(204).end()
})

app.post('/api/transcribe', limit, express.raw({ type: () => true, limit: '25mb' }), async (req, res) => {
  if (!WISPR_KEY) return res.status(503).json({ error: 'key_not_set' })
  if (!req.body?.length) return res.status(400).json({ error: 'no_audio' })
  const audio = Buffer.from(req.body).toString('base64')
  try {
    let r = await wispr(audio, LANGUAGES)
    // If the language list is refused, let Wispr detect the language itself.
    if (r.status === 400) r = await wispr(audio, [])
    if (!r.ok) {
      console.error('wispr', r.status, (await r.text()).slice(0, 300))
      return res.status(502).json({ error: 'stt_error', status: r.status })
    }
    const data = await r.json()
    res.json({ text: data.text ?? '', language: data.detected_language ?? null })
  } catch (err) {
    console.error('wispr', err.message)
    res.status(502).json({ error: 'stt_error' })
  }
})

app.use('/api', (_req, res) => res.status(404).json({ error: 'not_found' }))

if (fs.existsSync(DIST)) {
  app.use(
    express.static(DIST, {
      setHeaders(res, file) {
        if (file.endsWith('sw.js') || file.endsWith('index.html')) res.setHeader('Cache-Control', 'no-cache')
      },
    }),
  )
  app.get(/.*/, (_req, res) => res.sendFile(path.join(DIST, 'index.html')))
} else {
  app.get('/', (_req, res) => res.type('text').send('Web app is not built. Run: npm run build'))
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Vaani is ready on http://localhost:${PORT}`)
  console.log(WISPR_KEY ? 'Speech: Wispr Flow' : 'Speech: browser (WISPR_API_KEY not set)')
})
