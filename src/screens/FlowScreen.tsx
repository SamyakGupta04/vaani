import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { ArrowLeft, Camera, Check, LayoutGrid, MessageCircle, Mic, ShoppingBag, X } from 'lucide-react'
import { FlowBars, Thinking } from '@/components/Art'
import { FieldCard } from '@/components/FieldCard'
import { FieldIcon } from '@/components/FieldIcon'
import { ListingCard } from '@/components/ListingCard'
import { MicPanel } from '@/components/MicPanel'
import { VoiceBubble } from '@/components/VoiceBubble'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import type { Flow, FlowState, Step } from '@/flow/flow'
import { sttSupported } from '@/lib/capture'
import { EXAMPLE, LABEL, SAMPLE, SAY, UI } from '@/lib/copy'
import { useLang } from '@/lib/lang'
import { heardSoFar } from '@/lib/listing'
import { say, voice } from '@/lib/speech'
import { hasValue, REQUIRED, rupees, type FieldKey } from '@/lib/types'
import { cn } from '@/lib/utils'

const PROGRESS: Record<Step, number> = { speak: 0, thinking: 0, saved: 0, fields: 1, review: 2, post: 3, done: 3 }
const OPTIONAL: FieldKey[] = ['motif', 'origin', 'extras']
const HINTS: FieldKey[] = [...REQUIRED, 'days']

interface Props {
  flow: Flow
  onClose: () => void
  onNew: () => void
  onListings: () => void
}

// Left: photo, voice and mic. Right: what has been heard so far. Stacked on a phone.
export function FlowScreen({ flow, onClose, onNew, onListings }: Props) {
  const s = useSyncExternalStore(flow.subscribe, flow.getState)
  const ui = useLang()
  const t = UI[ui]
  const [heard, setHeard] = useState('')
  const [listening, setListening] = useState(false)
  const [lang, setLang] = useState<'hi' | 'en'>(ui)
  const [meesho, setMeesho] = useState(false)

  // Clear the last words when the app moves to a new question.
  const askKey = s.ask?.kind === 'field' ? `field:${s.ask.key}` : s.ask?.kind
  useEffect(() => {
    setHeard('')
  }, [s.step, askKey])

  const micOn = !!s.ask && !s.busy
  const showMic = micOn || (s.step === 'review' && s.busy)
  // A sample answer for the "Try a sample" flow, and for browsers that can't listen.
  const sample = flow.demo || !sttSupported ? sampleFor(s) : undefined

  // Click the voice bubble to hear the line again.
  const replay = () => {
    const line = voice.get().line
    if (s.step === 'review' && s.ask?.kind === 'confirm' && !s.changed.length) void flow.readBack()
    else if (line) void say(line)
  }

  return (
    <div className={cn('mx-auto max-w-6xl px-4 pt-6 sm:px-6', showMic ? 'pb-[260px] lg:pb-16' : 'pb-16')}>
      <div className="flex items-center gap-4">
        <Button variant="glass" size="icon" onClick={onClose} aria-label={t.back}>
          <ArrowLeft className="size-5" strokeWidth={2.5} />
        </Button>
        <ol className="flex flex-1 items-center gap-2 sm:gap-3">
          {t.stepper.map((label, i) => {
            const at = PROGRESS[s.step]
            return (
              <li key={label} className="flex flex-1 items-center gap-2 sm:gap-3">
                <span
                  className={cn(
                    'grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold ring-[1.5px] ring-ink transition-colors duration-500',
                    i < at ? 'bg-ink text-white' : i === at ? 'bg-ember text-white ring-ember' : 'bg-white',
                  )}
                >
                  {i < at ? <Check className="size-4" strokeWidth={3.2} /> : i + 1}
                </span>
                <span className={cn('hidden text-[15px] sm:block', i === at ? 'font-bold' : 'font-semibold')}>{label}</span>
                {i < 3 && <span className={cn('h-[1.5px] flex-1 rounded-full bg-ink transition-opacity duration-500', i < at ? 'opacity-100' : 'opacity-20')} />}
              </li>
            )
          })}
        </ol>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[380px_1fr] lg:items-start lg:gap-7">
        {/* The conversation */}
        <aside className="space-y-4 lg:sticky lg:top-24">
          {/* On a phone the photo shows once: here while speaking, inside the listing after that. */}
          <div className={cn('surface overflow-hidden rounded-[28px] p-2', s.step !== 'speak' && s.step !== 'thinking' && 'hidden lg:block')}>
            <img src={s.photoUrl} alt="" className="aspect-[16/10] w-full rounded-[22px] object-cover lg:aspect-[4/3]" />
          </div>
          <VoiceBubble onReplay={replay} />
          {showMic && (
            <MicPanel
              mode={s.recordOnly ? 'record' : 'live'}
              maxMs={s.ask?.kind === 'describe' ? 60_000 : 25_000}
              disabled={s.busy}
              sample={sample}
              nudge={s.ask?.kind !== 'confirm'}
              onText={setHeard}
              onListening={setListening}
              onResult={(res) => void flow.onSpeech(res)}
              left={
                s.step === 'review' && (
                  <Button variant="outline" size="icon-lg" disabled={s.busy} onClick={() => flow.confirm(false)} aria-label={t.wrong} title={t.wrong} className="text-ember-deep ring-ember-deep">
                    <X className="size-7" strokeWidth={2.8} />
                  </Button>
                )
              }
              right={
                s.step === 'review' && (
                  <Button variant="leaf" size="icon-lg" disabled={s.busy} onClick={() => flow.confirm(true)} aria-label={t.right} title={t.right}>
                    <Check className="size-7" strokeWidth={2.8} />
                  </Button>
                )
              }
            />
          )}
        </aside>

        {/* What it produced */}
        <section className="min-w-0 space-y-4">
          {s.step === 'speak' && <SpeakView heard={heard} listening={listening} recordOnly={s.recordOnly} />}

          {s.step === 'thinking' && (
            <div className="surface rounded-[28px] p-6">
              <Thinking label={SAY.thinking[ui]} />
              {s.transcript && s.step === 'thinking' && <p className="mx-auto max-w-prose text-center text-lg leading-relaxed font-medium">{s.transcript}</p>}
            </div>
          )}

          {s.step === 'fields' && (
            <>
              {s.ask?.kind === 'price' && (
                <div className="grid animate-rise grid-cols-2 gap-4">
                  {s.ask.options.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => flow.choosePrice(n)}
                      className="digits grid h-32 place-items-center rounded-[28px] bg-white text-[52px] ring-2 ring-ink transition-colors hover:bg-ink hover:text-white active:scale-[0.98]"
                    >
                      {rupees(n)}
                    </button>
                  ))}
                </div>
              )}
              <Answer text={heard} listening={listening} label={t.youSaid} />
              <div className="spec grid-cols-2 xl:grid-cols-3">
                {(['price', 'days', ...REQUIRED.filter((k) => k !== 'price'), ...OPTIONAL] as FieldKey[])
                  .filter((k) => REQUIRED.includes(k) || hasValue(s.fields, k) || (s.ask?.kind === 'field' && s.ask.key === k))
                  .filter((k) => !(s.ask?.kind === 'price' && k === 'price'))
                  .map((k, i) => (
                    <FieldCard
                      key={k}
                      field={k}
                      fields={s.fields}
                      delay={i * 55}
                      asking={s.ask?.kind === 'field' && s.ask.key === k}
                      onTap={s.busy ? undefined : () => flow.editField(k)}
                    />
                  ))}
              </div>
            </>
          )}

          {s.step === 'review' && s.listing && (
            <>
              <Answer text={heard} listening={listening} label={t.youSaid} />
              {s.changed.length > 0 && (
                <div className="spec grid-cols-2 xl:grid-cols-3">
                  {s.changed.map((k) => (
                    <FieldCard key={k} field={k} fields={s.fields} changed />
                  ))}
                </div>
              )}
              <ListingCard photoUrl={s.photoUrl} listing={s.listing} fields={s.fields} lang={lang} onLang={setLang} />
              {/* On a wide screen the facts stay in view under the listing. */}
              <div className="spec hidden grid-cols-3 lg:grid">
                {(['product_type', 'fabric', 'technique', 'colour', ...OPTIONAL] as FieldKey[])
                  .filter((k) => hasValue(s.fields, k) && !s.changed.includes(k))
                  .map((k, i) => (
                    <FieldCard key={k} field={k} fields={s.fields} delay={120 + i * 50} />
                  ))}
              </div>
            </>
          )}

          {s.step === 'post' && s.listing && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => void flow.postToWhatsApp()}
                  className="flex h-56 animate-rise flex-col items-start justify-between rounded-[30px] bg-whatsapp p-6 text-left text-white shadow-[0_20px_40px_-18px_rgb(31_168_85/0.9)] transition-transform hover:-translate-y-1 active:scale-[0.98]"
                >
                  <span className="grid size-14 place-items-center rounded-full bg-white text-whatsapp">
                    <MessageCircle className="size-7" strokeWidth={2.3} />
                  </span>
                  <span className="display text-[34px]">{t.whatsapp}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMeesho(true)
                    void say(SAY.meesho)
                  }}
                  className="flex h-56 animate-rise flex-col items-start justify-between rounded-[30px] bg-meesho p-6 text-left text-white shadow-[0_20px_40px_-18px_rgb(159_32_137/0.9)] transition-transform [animation-delay:80ms] hover:-translate-y-1 active:scale-[0.98]"
                >
                  <span className="grid size-14 place-items-center rounded-full bg-white text-meesho">
                    <ShoppingBag className="size-7" strokeWidth={2.3} />
                  </span>
                  <span className="display text-[34px]">{t.meesho}</span>
                </button>
              </div>
              <ListingCard photoUrl={s.photoUrl} listing={s.listing} fields={s.fields} lang={lang} onLang={setLang} className="[animation-delay:140ms]" />
            </>
          )}

          {s.step === 'done' && s.listing && (
            <>
              <div className="flex animate-pop flex-wrap items-center gap-4 rounded-[28px] bg-leaf p-5 text-white">
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-white text-leaf">
                  <Check className="size-6" strokeWidth={3.2} />
                </span>
                <p className="display text-[34px]">{t.doneTitle}</p>
                <span className="ml-auto rounded-full bg-white px-4 py-2 text-[15px] font-bold text-ink">
                  {s.platform === 'meesho' ? t.meesho : t.whatsapp}
                </span>
              </div>
              <ListingCard photoUrl={s.photoUrl} listing={s.listing} fields={s.fields} lang={lang} onLang={setLang} />
              <div className="flex flex-wrap gap-3">
                <Button size="lg" onClick={onNew}>
                  <Camera className="size-6" strokeWidth={2.1} /> {t.newListing}
                </Button>
                <Button size="lg" variant="glass" onClick={onListings}>
                  <LayoutGrid className="size-5" strokeWidth={2.2} /> {t.listings}
                </Button>
              </div>
            </>
          )}

          {s.step === 'saved' && (
            <div className="surface animate-rise rounded-[28px] p-8">
              <span className="grid size-14 place-items-center rounded-full bg-ink text-white">
                <Check className="size-7" strokeWidth={3} />
              </span>
              <p className="display mt-6 text-[40px]">{t.savedTitle}</p>
              <Button size="lg" className="mt-7" onClick={onClose}>
                {t.back}
              </Button>
            </div>
          )}
        </section>
      </div>

      <Sheet open={meesho} onOpenChange={setMeesho}>
        <SheetContent title={t.meeshoPreview} closeLabel={t.close}>
          {s.listing && (
            <div className="space-y-5">
              <p className="flex items-center gap-3 pr-12">
                <span className="grid size-11 place-items-center rounded-full bg-meesho text-white">
                  <ShoppingBag className="size-5" strokeWidth={2.3} />
                </span>
                <span className="display text-[30px]">{t.meeshoPreview}</span>
              </p>
              <MeeshoPreview s={s} />
              <Button
                variant="leaf"
                size="lg"
                className="sticky bottom-0 w-full ring-[6px] ring-white"
                onClick={() => {
                  setMeesho(false)
                  void flow.finish('meesho')
                }}
              >
                <Check className="size-6" strokeWidth={3} /> {t.ok}
              </Button>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}

function sampleFor(s: FlowState): string | undefined {
  switch (s.ask?.kind) {
    case 'describe': return SAMPLE.describe
    case 'field': return SAMPLE.field[s.ask.key]
    case 'price': return SAMPLE.price
    case 'confirm':
    case 'change': return SAMPLE.change
  }
}

function SpeakView({ heard, listening, recordOnly }: { heard: string; listening: boolean; recordOnly: boolean }) {
  const ui = useLang()
  const t = UI[ui]
  const got = useMemo(() => heardSoFar(heard), [heard])
  const box = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    // Newer Chrome returns a promise from scrollTo. An effect must not return it.
    if (box.current) box.current.scrollTop = box.current.scrollHeight
  }, [heard])

  return (
    <div className="surface animate-rise rounded-[28px] p-5 sm:p-7">
      <p className="eyebrow flex items-center gap-2.5">
        <span className={cn('grid size-7 place-items-center rounded-full text-white', listening ? 'bg-ember' : 'bg-ink')}>
          {listening ? <FlowBars active count={3} className="h-3.5 gap-[2px] [&>span]:w-[2px]" /> : <Mic className="size-3.5" strokeWidth={2.6} />}
        </span>
        {heard || listening ? t.heard : t.sayLike}
      </p>

      <p ref={box} className="display mt-5 max-h-[300px] min-h-[190px] overflow-y-auto text-[clamp(26px,3vw,38px)] leading-[1.3] text-pretty">
        {heard || (listening ? '' : `“${EXAMPLE}”`)}
        {listening && <span className="ml-1.5 inline-block h-[0.9em] w-[3px] animate-pulse rounded-full bg-ember align-middle" />}
      </p>

      {/* Each cell fills in the moment that fact is heard. Recording offline has no live words, so no meter. */}
      {!recordOnly && (
        <ul className="spec mt-6 grid-cols-3 sm:grid-cols-6">
          {HINTS.map((k) => {
            const ok = got[k]
            return (
              <li
                key={k}
                className={cn(
                  'relative flex flex-col items-center gap-2 px-2 pt-4 pb-3.5 text-center text-[14px] font-semibold transition-colors duration-300',
                  ok ? 'bg-ink text-white' : 'bg-white',
                )}
                style={ok ? { boxShadow: 'inset -1px 0 0 0 rgb(255 255 255 / 0.2), inset 0 -1px 0 0 rgb(255 255 255 / 0.2)' } : undefined}
              >
                <FieldIcon field={k} className="size-6" />
                {LABEL[k][ui]}
                {ok && <Check className="absolute top-2 right-2 size-3.5 animate-pop" strokeWidth={3.2} />}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function Answer({ text, listening, label }: { text: string; listening: boolean; label: string }) {
  if (!text && !listening) return null
  return (
    <div className="animate-rise rounded-[24px] bg-ink px-6 py-4 text-white">
      <p className="eyebrow">{label}</p>
      <p className="display mt-1.5 min-h-9 text-[28px] leading-snug">
        {text}
        {listening && <span className="ml-1.5 inline-block h-[0.9em] w-[3px] animate-pulse rounded-full bg-ember align-middle" />}
      </p>
    </div>
  )
}

// Roughly how Meesho shows a product page.
function MeeshoPreview({ s }: { s: FlowState }) {
  const l = s.listing!
  const rows: [string, string | null][] = [
    ['Type', s.fields.product_type.en],
    ['Fabric', s.fields.fabric.en],
    ['Work', s.fields.technique.en],
    ['Colour', s.fields.colour.en],
    ['Pattern', s.fields.motif.en],
    ['Origin', s.fields.origin.en],
  ]
  return (
    <div className="overflow-hidden rounded-[24px] ring-[1.5px] ring-ink sm:grid sm:grid-cols-[2fr_3fr]">
      <img src={s.photoUrl} alt="" className="aspect-[16/10] size-full object-cover sm:aspect-auto" />
      <div className="space-y-3 p-5">
        <p className="text-lg leading-snug font-bold">{l.title_en}</p>
        {s.fields.price.value != null && <p className="digits text-[36px]">{rupees(s.fields.price.value)}</p>}
        <p className="text-[15px] leading-relaxed font-medium">{l.description_en}</p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-1 border-t border-ink pt-3 text-[15px]">
          {rows.filter(([, v]) => v).map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="font-bold">{k}</dt>
              <dd className="font-medium first-letter:uppercase">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  )
}
