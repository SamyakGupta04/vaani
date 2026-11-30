/**
 * Hindi text-to-speech with the browser's voice. Every line the app shows, it also says,
 * so say() does both: it sets the voice bubble and speaks the Hindi.
 */
import type { Line } from './lang'

const synth: SpeechSynthesis | undefined = typeof window !== 'undefined' ? window.speechSynthesis : undefined

/** The line in the voice bubble. `line.hi` is what the voice says. */
export interface VoiceState { line: Line | null; speaking: boolean }
let state: VoiceState = { line: null, speaking: false }
const listeners = new Set<() => void>()
const set = (patch: Partial<VoiceState>) => {
  state = { ...state, ...patch }
  listeners.forEach((fn) => fn())
}
export const voice = {
  get: () => state,
  subscribe(fn: () => void) {
    listeners.add(fn)
    return () => void listeners.delete(fn)
  },
}

function hindiVoice(): SpeechSynthesisVoice | null {
  const all = synth?.getVoices() ?? []
  const hi = all.filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith('hi'))
  return hi.find((v) => /google/i.test(v.name)) ?? hi[0] ?? null
}
// Voices load late in Chrome. Ask early so the first sentence already has the Hindi voice.
synth?.getVoices()
synth?.addEventListener?.('voiceschanged', () => synth.getVoices())

/** Long text in one piece can stop mid-way in Chrome, so speak sentence by sentence. */
function sentences(text: string): string[] {
  return text
    .split(/(?<=[।?!.])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
}

let turn = 0
// Chrome drops the end event of an utterance nobody holds on to.
let current: SpeechSynthesisUtterance | null = null

function speakOne(text: string): Promise<void> {
  return new Promise((resolve) => {
    if (!synth) return resolve()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'hi-IN'
    const v = hindiVoice()
    if (v) u.voice = v
    u.rate = 0.92
    const guard = setTimeout(done, 3000 + text.length * 150)
    function done() {
      clearTimeout(guard)
      if (current === u) current = null
      resolve()
    }
    u.onend = done
    u.onerror = done
    current = u
    synth.speak(u)
  })
}

export interface SayOptions {
  /** Hindi to speak when it is longer than the line on screen (the listing read-back). */
  speak?: string
  /** Speak only. Leave the bubble as it is. */
  quiet?: boolean
  /** Put the earlier bubble line back when this one ends (used for short reminders). */
  transient?: boolean
}

/** Show the line and speak its Hindi. Resolves when the speech ends or another say() replaces it. */
export async function say(line: Line, opts: SayOptions = {}): Promise<void> {
  const my = ++turn
  const before = state.line
  synth?.cancel()
  set({ speaking: true, ...(opts.quiet ? {} : { line }) })
  for (const part of sentences(opts.speak ?? line.hi)) {
    if (my !== turn) return
    await speakOne(part)
  }
  if (my !== turn) return
  set({ speaking: false, ...(opts.transient ? { line: before } : {}) })
}

/** Show a status line without speaking it. */
export function show(line: Line) {
  set({ line })
}

/** Stop speaking at once, for example when the weaver presses the mic. */
export function hush() {
  turn++
  synth?.cancel()
  current = null
  if (state.speaking) set({ speaking: false })
}

