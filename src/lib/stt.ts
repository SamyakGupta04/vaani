import { useEffect, useSyncExternalStore } from 'react'

/** 'wispr' when the server has a Wispr Flow key, else the browser's own recognizer. */
export type SpeechEngine = 'wispr' | 'browser'

let engine: SpeechEngine = 'browser'
const listeners = new Set<() => void>()

export const getEngine = () => engine

export async function checkEngine(): Promise<SpeechEngine> {
  let next: SpeechEngine = 'browser'
  try {
    const r = await fetch('/api/health', { signal: AbortSignal.timeout(4000) })
    if ((await r.json()).speech === 'wispr') next = 'wispr'
  } catch {
    // no server reachable: stay on the browser recognizer
  }
  if (next !== engine) {
    engine = next
    listeners.forEach((fn) => fn())
  }
  return engine
}

export function useEngine() {
  useEffect(() => void checkEngine(), [])
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn)
      return () => void listeners.delete(fn)
    },
    getEngine,
  )
}

export function warmUp() {
  if (engine === 'wispr' && navigator.onLine) void fetch('/api/warmup', { method: 'POST' }).catch(() => {})
}

/** Send a 16 kHz WAV recording to Wispr Flow through the server. Null when it is not available. */
export async function transcribe(wav: Blob): Promise<string | null> {
  if (engine !== 'wispr' || !navigator.onLine) return null
  try {
    const r = await fetch('/api/transcribe', {
      method: 'POST',
      headers: { 'content-type': 'audio/wav' },
      body: wav,
      signal: AbortSignal.timeout(40_000),
    })
    if (!r.ok) return null
    const { text } = await r.json()
    return typeof text === 'string' && text.trim() ? text : null
  } catch {
    return null
  }
}
