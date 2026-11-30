import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Mic, Play, Square } from 'lucide-react'
import { micSupported, startCapture, sttSupported, type Capture, type CaptureResult } from '@/lib/capture'
import { SAY, UI } from '@/lib/copy'
import { useLang } from '@/lib/lang'
import { hush, say } from '@/lib/speech'
import { warmUp } from '@/lib/stt'
import { cn } from '@/lib/utils'
import { FlowBars } from './Art'

interface Props {
  mode: 'live' | 'record'
  maxMs: number
  disabled?: boolean
  sample?: string
  nudge?: boolean
  onText: (text: string) => void
  onResult: (res: CaptureResult) => void
  onListening?: (on: boolean) => void
  left?: ReactNode
  right?: ReactNode
}

const HOLD_MS = 450

/**
 * Hold to talk, release to send. A short click toggles instead, so nobody
 * has to hold for a minute. On a keyboard, hold Space.
 */
export function MicPanel({ mode, maxMs, disabled, sample, nudge, onText, onResult, onListening, left, right }: Props) {
  const t = UI[useLang()]
  const [listening, setListening] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const cap = useRef<Capture | null>(null)
  const downAt = useRef(0)
  const latest = useRef({ onText, onResult, onListening, disabled, mode, sample })
  latest.current = { onText, onResult, onListening, disabled, mode, sample }

  useEffect(() => {
    if (!listening) return
    const t0 = Date.now()
    setSeconds(0)
    const id = setInterval(() => setSeconds(Math.floor((Date.now() - t0) / 1000)), 250)
    return () => clearInterval(id)
  }, [listening])

  function begin(asSample = false) {
    const now = latest.current
    if (cap.current || now.disabled) return
    if (!asSample && !sttSupported && !micSupported) return void say(SAY.noSpeechSupport)
    hush()
    if (!asSample) warmUp()
    now.onText('')
    setListening(true)
    now.onListening?.(true)
    const c = startCapture({
      mode: asSample ? 'sample' : now.mode,
      maxMs,
      sample: now.sample,
      onText: (text) => latest.current.onText(text),
      onRemind: () => say(SAY.stillThere, { transient: true }),
    })
    cap.current = c
    void c.done.then((res) => {
      cap.current = null
      setListening(false)
      latest.current.onListening?.(false)
      latest.current.onResult(res)
    })
  }
  const stop = () => cap.current?.stop()
  const press = () => {
    if (cap.current) {
      downAt.current = 0
      return stop()
    }
    downAt.current = Date.now()
    begin()
  }
  const release = () => {
    if (downAt.current && Date.now() - downAt.current > HOLD_MS) stop()
    downAt.current = 0
  }

  // Hold Space to talk, like a walkie-talkie. Only when no other control has the focus.
  const handlers = useRef({ press, release })
  handlers.current = { press, release }
  useEffect(() => {
    const free = () => document.activeElement === document.body || document.activeElement?.id === 'mic'
    const down = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || !free()) return
      e.preventDefault()
      if (!e.repeat) handlers.current.press()
    }
    const up = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || !free()) return
      e.preventDefault()
      handlers.current.release()
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      cap.current?.stop()
    }
  }, [])

  const fraction = Math.min(1, (seconds * 1000) / maxMs)
  const R = 54

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 lg:static lg:z-auto">
      <div className="glass glass-strong rounded-t-[32px] px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:rounded-[28px] lg:pb-5">
        <div className="flex h-11 items-center justify-center">
          {listening ? (
            <div className="flex animate-pop items-center gap-3 rounded-full bg-ink py-2.5 pr-4 pl-5 text-white">
              <FlowBars active count={13} />
              <span className="text-[15px] font-semibold tabular-nums">0:{String(seconds).padStart(2, '0')}</span>
            </div>
          ) : (
            <p className="text-center text-base font-semibold">
              {t.holdToTalk}
              <span className="hidden lg:inline"> · {t.orSpace}</span>
            </p>
          )}
        </div>

        <div className={cn('flex items-center justify-center gap-7 transition-[margin] duration-200', listening ? 'mt-6 mb-3' : 'mt-2')}>
          <div className="flex w-[60px] justify-center">{!listening && left}</div>

          <button
            id="mic"
            type="button"
            aria-label={t.holdToTalk}
            aria-pressed={listening}
            disabled={disabled}
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={(e) => {
              if (e.button !== 0) return
              e.currentTarget.setPointerCapture(e.pointerId)
              press()
            }}
            onPointerUp={release}
            onPointerCancel={() => {
              if (downAt.current) stop()
              downAt.current = 0
            }}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return
              e.preventDefault()
              if (cap.current) stop()
              else begin()
            }}
            className={cn(
              'relative grid size-[88px] touch-none place-items-center rounded-full bg-ember text-white select-none',
              'shadow-[0_16px_34px_-12px_rgb(232_80_46/0.85),inset_0_2px_0_rgb(255_255_255/0.35)] transition-transform duration-150',
              listening ? 'scale-105 bg-ember-deep' : 'hover:bg-ember-deep active:scale-95',
              nudge && !listening && !disabled && 'animate-nudge',
              disabled && 'opacity-60',
            )}
          >
            {listening && (
              <>
                <span className="absolute inset-0 animate-ring rounded-full bg-ember" />
                <span className="absolute inset-0 animate-ring rounded-full bg-ember [animation-delay:0.9s]" />
                <svg viewBox="0 0 120 120" className="absolute -inset-3 -rotate-90">
                  <circle cx="60" cy="60" r={R} fill="none" stroke="#15130f" strokeOpacity="0.12" strokeWidth="4" />
                  <circle
                    cx="60" cy="60" r={R} fill="none" stroke="#15130f" strokeWidth="4" strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * R}
                    strokeDashoffset={2 * Math.PI * R * (1 - fraction)}
                    className="transition-[stroke-dashoffset] duration-300"
                  />
                </svg>
              </>
            )}
            {listening ? <Square className="relative size-8 fill-white" /> : <Mic className="relative size-10" strokeWidth={2.1} />}
          </button>

          <div className="flex w-[60px] justify-center">{!listening && right}</div>
        </div>

        {sample && !listening && (
          <div className="mt-4 flex justify-center">
            <button
              type="button"
              disabled={disabled}
              onClick={() => begin(true)}
              className="flex h-10 items-center gap-2 rounded-full bg-white px-4 text-[15px] font-semibold ring-[1.5px] ring-ink hover:bg-wash-butter disabled:opacity-60"
            >
              <Play className="size-3.5 fill-ink" />
              {t.sampleVoice}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
