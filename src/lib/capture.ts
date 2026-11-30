/**
 * Microphone capture. Each take is recorded as 16 kHz mono WAV, the format
 * Wispr Flow takes. Meanwhile the browser's recognizer shows the words live;
 * when Wispr is set up, its transcript replaces them.
 */
import { cleanTranscript } from './listing'

export interface CaptureResult {
  /** What the browser recognizer heard. Empty when it was not running. */
  transcript: string
  /** 0..1, or -1 when there is no score. */
  confidence: number
  durationMs: number
  reason: 'stopped' | 'silence' | 'max' | 'error'
  error?: 'mic-denied'
  /** 16 kHz mono WAV of the whole take. */
  audio?: Blob
}

export interface CaptureOptions {
  /** live: record and show words. record: record only (no network). sample: play a scripted answer. */
  mode: 'live' | 'record' | 'sample'
  maxMs: number
  onText: (text: string) => void
  /** Called once after 5 s of silence. Capture pauses while it runs, so the app does not record itself. */
  onRemind: () => Promise<void>
  sample?: string
}

export interface Capture {
  stop: () => void
  done: Promise<CaptureResult>
}

interface SRAlt { transcript: string; confidence: number }
interface SRResult { isFinal: boolean; 0: SRAlt }
interface SR {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((e: { results: ArrayLike<SRResult> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}
type SRWindow = { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR }
const win = typeof window !== 'undefined' ? (window as unknown as SRWindow) : undefined
const SRClass = win?.SpeechRecognition ?? win?.webkitSpeechRecognition

export const sttSupported = !!SRClass
export const micSupported = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia

const REMIND_AFTER = 5000
const STOP_AFTER = 15000
const TARGET_RATE = 16000

export function startCapture(opts: CaptureOptions): Capture {
  return opts.mode === 'sample' ? playSample(opts) : record(opts)
}

class Recorder {
  private stream?: MediaStream
  private ctx?: AudioContext
  private blocks: Float32Array[] = []
  paused = false
  level = 0

  async open() {
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    })
    try {
      this.ctx = new AudioContext({ sampleRate: TARGET_RATE })
      await this.wire()
    } catch {
      // Some browsers refuse a mic at a different rate. Record at the native rate and resample at the end.
      await this.ctx?.close()
      this.ctx = new AudioContext()
      await this.wire()
    }
  }

  private async wire() {
    const ctx = this.ctx!
    await ctx.audioWorklet.addModule('/pcm-worklet.js')
    const source = ctx.createMediaStreamSource(this.stream!)
    const tap = new AudioWorkletNode(ctx, 'pcm-tap')
    tap.port.onmessage = (e: MessageEvent<Float32Array>) => {
      let sum = 0
      for (const v of e.data) sum += v * v
      this.level = Math.sqrt(sum / e.data.length)
      if (!this.paused) this.blocks.push(e.data)
    }
    const mute = ctx.createGain()
    mute.gain.value = 0
    source.connect(tap).connect(mute).connect(ctx.destination)
    if (ctx.state === 'suspended') await ctx.resume()
  }

  async close(): Promise<Blob | undefined> {
    this.stream?.getTracks().forEach((t) => t.stop())
    const rate = this.ctx?.sampleRate ?? TARGET_RATE
    await this.ctx?.close().catch(() => {})
    const length = this.blocks.reduce((n, b) => n + b.length, 0)
    if (!length) return undefined
    const all = new Float32Array(length)
    let at = 0
    for (const b of this.blocks) {
      all.set(b, at)
      at += b.length
    }
    return toWav(resample(all, rate, TARGET_RATE), TARGET_RATE)
  }
}

function resample(x: Float32Array, from: number, to: number): Float32Array {
  if (from === to) return x
  const step = from / to
  const out = new Float32Array(Math.floor(x.length / step))
  for (let i = 0; i < out.length; i++) {
    const pos = i * step
    const i0 = Math.floor(pos)
    const f = pos - i0
    out[i] = x[i0] * (1 - f) + (x[i0 + 1] ?? x[i0]) * f
  }
  return out
}

function toWav(samples: Float32Array, rate: number): Blob {
  const buf = new ArrayBuffer(44 + samples.length * 2)
  const v = new DataView(buf)
  const ascii = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)))
  ascii(0, 'RIFF')
  v.setUint32(4, 36 + samples.length * 2, true)
  ascii(8, 'WAVE')
  ascii(12, 'fmt ')
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true) // PCM
  v.setUint16(22, 1, true) // mono
  v.setUint32(24, rate, true)
  v.setUint32(28, rate * 2, true)
  v.setUint16(32, 2, true)
  v.setUint16(34, 16, true)
  ascii(36, 'data')
  v.setUint32(40, samples.length * 2, true)
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]))
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true)
  }
  return new Blob([buf], { type: 'audio/wav' })
}

/** The browser recognizer, restarted whenever it stops on its own. */
class LiveWords {
  private rec = new SRClass!()
  private done: string[] = []
  private final = ''
  private interim = ''
  private scores: number[] = []
  private sessionScores: number[] = []
  private on = false
  dead = false
  ended?: () => void

  constructor(onWords: (text: string) => void, onDenied: () => void) {
    const r = this.rec
    r.lang = 'hi-IN' // the Hindi model also takes English words in the same sentence
    r.interimResults = true
    // Android Chrome repeats results in continuous mode, so there it runs short sessions back to back.
    r.continuous = !/Android/i.test(navigator.userAgent)
    r.onresult = (e) => {
      let fin = ''
      let interim = ''
      const scores: number[] = []
      for (let i = 0; i < e.results.length; i++) {
        const res = e.results[i]
        if (res.isFinal) {
          fin += res[0].transcript + ' '
          if (res[0].confidence > 0) scores.push(res[0].confidence)
        } else interim += res[0].transcript
      }
      this.final = fin
      this.interim = interim
      this.sessionScores = scores
      onWords(this.text())
    }
    r.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') onDenied()
      // 'no-speech' and 'aborted' are normal. Anything else ('network', 'audio-capture'):
      // the recording goes on without live words.
      if (e.error !== 'no-speech' && e.error !== 'aborted') this.dead = true
    }
    r.onend = () => {
      this.done.push(this.final + this.interim)
      this.scores.push(...this.sessionScores)
      this.final = this.interim = ''
      this.sessionScores = []
      if (this.on && !this.dead) this.safeStart()
      else this.ended?.()
    }
  }

  private safeStart() {
    try {
      this.rec.start()
    } catch {
      // already running
    }
  }
  start() {
    this.on = true
    this.safeStart()
  }
  pause() {
    this.on = false
    this.rec.abort()
  }
  stop(): Promise<void> {
    this.on = false
    return new Promise((resolve) => {
      const t = setTimeout(resolve, 1500)
      this.ended = () => {
        clearTimeout(t)
        resolve()
      }
      try {
        this.rec.stop() // delivers the last words before onend
      } catch {
        resolve()
      }
    })
  }
  text() {
    return [...this.done, this.final, this.interim].join(' ').replace(/\s+/g, ' ').trim()
  }
  confidence() {
    return this.scores.length ? this.scores.reduce((a, b) => a + b, 0) / this.scores.length : -1
  }
}

function record(opts: CaptureOptions): Capture {
  const startedAt = Date.now()
  const recorder = micSupported ? new Recorder() : null
  let words: LiveWords | null = null
  let lastHeard = startedAt
  let reminded = false
  let active = true
  let paused = false
  let denied = false
  let reason: CaptureResult['reason'] = 'stopped'
  let resolve!: (r: CaptureResult) => void
  const done = new Promise<CaptureResult>((r) => (resolve = r))

  if (opts.mode === 'live' && SRClass) {
    words = new LiveWords(
      (text) => {
        lastHeard = Date.now()
        reminded = false
        opts.onText(cleanTranscript(text))
      },
      () => (denied = true),
    )
    words.start()
  }
  const opened = recorder
    ? recorder.open().then(
        () => true,
        () => false,
      )
    : Promise.resolve(false)

  const timer = setInterval(async () => {
    if (!active || paused) return
    const now = Date.now()
    // Without live words, loudness stands in for speech.
    if ((!words || words.dead) && recorder && recorder.level > 0.03) {
      lastHeard = now
      reminded = false
    }
    if (now - startedAt > opts.maxMs) return finish('max')
    if (now - lastHeard > STOP_AFTER) return finish('silence')
    if (now - lastHeard > REMIND_AFTER && !reminded) {
      reminded = true
      paused = true
      if (recorder) recorder.paused = true
      words?.pause()
      await opts.onRemind()
      paused = false
      if (recorder) recorder.paused = false
      lastHeard = Math.max(lastHeard, Date.now() - REMIND_AFTER + 1000)
      if (active) words?.start()
    }
  }, 300)

  async function finish(why: CaptureResult['reason']) {
    if (!active) return
    active = false
    reason = why
    clearInterval(timer)
    const gotMic = await opened
    await words?.stop()
    const audio = gotMic ? await recorder!.close() : undefined
    const transcript = words ? cleanTranscript(words.text()) : ''
    const noMic = !gotMic && (!words || words.dead || denied)
    resolve({
      transcript,
      confidence: words?.confidence() ?? -1,
      durationMs: Date.now() - startedAt,
      reason: noMic ? 'error' : reason,
      error: noMic ? 'mic-denied' : undefined,
      audio,
    })
  }

  // Microphone refused and no recognizer to fall back on: end at once.
  void opened.then((ok) => {
    if (!ok && (!words || denied)) void finish('error')
  })

  return { stop: () => void finish('stopped'), done }
}

/** The words of a sample answer arrive one by one, like live speech. */
function playSample(opts: CaptureOptions): Capture {
  const words = (opts.sample ?? '').split(/\s+/).filter(Boolean)
  const startedAt = Date.now()
  let i = 0
  let ended = false
  let resolve!: (r: CaptureResult) => void
  const done = new Promise<CaptureResult>((r) => (resolve = r))
  const end = () => {
    if (ended) return
    ended = true
    clearInterval(timer)
    const text = cleanTranscript(words.join(' '))
    opts.onText(text)
    resolve({ transcript: text, confidence: 0.93, durationMs: Math.max(Date.now() - startedAt, 3200), reason: 'stopped' })
  }
  const timer = setInterval(() => {
    i++
    opts.onText(cleanTranscript(words.slice(0, i).join(' ')))
    if (i >= words.length) setTimeout(end, 350)
  }, 130)
  return { stop: end, done }
}
