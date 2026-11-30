/** One listing, from the first words to the post. The screen only draws this state. */
import type { CaptureResult } from '@/lib/capture'
import { LABEL, QUESTION, SAY, spoken } from '@/lib/copy'
import { join, L } from '@/lib/lang'
import { deleteListing, newId, saveListing } from '@/lib/db'
import {
  allNumbers, cleanTranscript, extractFields, ownWords, priceOptions, reviseListing, writeListing, yesNo,
} from '@/lib/listing'
import { shareText, shareToWhatsApp } from '@/lib/share'
import { hush, say, show } from '@/lib/speech'
import { getEngine, transcribe } from '@/lib/stt'
import {
  CONFIDENCE_MIN, emptyFields, hasValue, isNumKey, needsAsk, REQUIRED,
  type FieldKey, type Fields, type Listing, type Platform,
} from '@/lib/types'
import { sleep } from '@/lib/utils'

export type Step = 'speak' | 'thinking' | 'fields' | 'review' | 'post' | 'done' | 'saved'

export type Ask =
  | { kind: 'describe' }
  | { kind: 'field'; key: FieldKey }
  | { kind: 'price'; options: [number, number] }
  | { kind: 'confirm' }
  | { kind: 'change' }

export interface FlowState {
  step: Step
  photo: Blob
  photoUrl: string
  transcript: string
  fields: Fields
  listing: Listing | null
  ask: Ask | null
  busy: boolean
  /** true after two unclear recordings: the app asks short questions, one field each */
  guided: boolean
  /** fields that the last correction changed, for the highlight and the read-back */
  changed: FieldKey[]
  platform: Platform | null
  /** true when speech-to-text cannot reach the network: record the audio and save it */
  recordOnly: boolean
}

const MIN_SPEECH_MS = 3000

export class Flow {
  private state: FlowState
  private listeners = new Set<() => void>()
  private alive = true
  private failures = 0
  private tries: Partial<Record<FieldKey, number>> = {}
  private priceChecked = false
  private askedDays = false
  private unclearTries = 0
  private posting = false
  private pendingId: string | null

  /** Started from "Try a sample": the screen offers a sample voice at each step. */
  readonly demo: boolean

  constructor(photo: Blob, opts: { pendingId?: string; transcript?: string; demo?: boolean } = {}) {
    this.pendingId = opts.pendingId ?? null
    this.demo = !!opts.demo
    this.state = {
      step: 'speak',
      photo,
      photoUrl: URL.createObjectURL(photo),
      transcript: opts.transcript ?? '',
      fields: emptyFields(),
      listing: null,
      ask: { kind: 'describe' },
      busy: false,
      guided: false,
      changed: [],
      platform: null,
      recordOnly: !navigator.onLine,
    }
  }

  getState = () => this.state
  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => void this.listeners.delete(fn)
  }
  private set(patch: Partial<FlowState>) {
    if (!this.alive) return
    this.state = { ...this.state, ...patch }
    this.listeners.forEach((fn) => fn())
  }

  start() {
    if (this.state.transcript) void this.understand()
    else void say(this.state.recordOnly ? SAY.describeOffline : SAY.describe)
  }

  /**
   * The weaver leaves before the end. Words already spoken are not lost:
   * the listing waits on the home page as "saved" and can be finished later.
   */
  async park() {
    const { step, photo, transcript } = this.state
    if (this.demo || !transcript || step === 'done' || step === 'saved') return
    await saveListing({ id: this.pendingId ?? newId(), createdAt: Date.now(), status: 'pending', photo, transcript })
  }

  dispose() {
    this.alive = false
    hush()
    URL.revokeObjectURL(this.state.photoUrl)
  }

  async onSpeech(take: CaptureResult) {
    const { ask } = this.state
    if (!this.alive || !ask || this.state.busy) return
    if (take.error === 'mic-denied') return void say(SAY.micDenied)

    if (this.state.recordOnly || !navigator.onLine) {
      if (ask.kind !== 'describe') return this.saveForLater()
      // An accidental tap is not a recording.
      if (!take.audio || take.durationMs < 1500) return void say(SAY.describeOffline)
      return this.saveForLater(take.audio)
    }
    const res = await this.hear(take)
    if (!this.alive) return
    const unclear = !res.transcript || (res.confidence >= 0 && res.confidence < CONFIDENCE_MIN)

    switch (ask.kind) {
      case 'describe': {
        // Released at once (for example to answer the browser's mic prompt): not an attempt.
        if (!res.transcript && res.durationMs < 2000) return void say(SAY.describe)
        if (unclear || res.durationMs < MIN_SPEECH_MS) {
          this.failures++
          if (this.failures < 2) return void say(SAY.speakAgain)
          // Two unclear recordings: stop asking for a long description.
          this.set({ guided: true, step: 'fields', ask: null })
          await say(SAY.guided)
          return this.askNext()
        }
        this.set({ transcript: res.transcript })
        return this.understand()
      }
      case 'field': {
        // Ask again once. On loom noise the score stays low, so the second answer is taken as heard.
        if (!res.transcript || (unclear && this.unclearTries++ < 1)) return void say(join(SAY.speakAgain, QUESTION[ask.key]))
        this.unclearTries = 0
        return this.answerField(ask.key, res.transcript)
      }
      case 'price': {
        // "ढाई सौ नहीं, पच्चीस सौ": the last number is the one they mean.
        const n = res.transcript ? allNumbers(cleanTranscript(res.transcript)).at(-1) : undefined
        if (n == null) return void say(SAY.priceCheck(...ask.options))
        return this.choosePrice(Math.round(n))
      }
      case 'confirm':
      case 'change': {
        if (unclear) return void say(SAY.speakAgain)
        const v = yesNo(res.transcript)
        if (v === 'yes' && ask.kind === 'confirm') return this.confirm(true)
        if (v === 'no') return this.confirm(false)
        return this.revise(res.transcript)
      }
    }
  }

  /** The final words of a take: Wispr Flow's transcript when it is set up, else the browser's. */
  private async hear(take: CaptureResult): Promise<CaptureResult> {
    if (!take.audio || getEngine() !== 'wispr') return take
    const describing = this.state.ask?.kind === 'describe'
    this.set(describing ? { busy: true, step: 'thinking', ask: null } : { busy: true })
    show(SAY.thinking)
    const text = await transcribe(take.audio)
    this.set(describing ? { busy: false, step: 'speak', ask: { kind: 'describe' } } : { busy: false })
    if (!text) return take
    // The parser reads Devanagari. If Wispr wrote Hindi in Latin letters, keep the browser's words.
    const deva = /[\u0900-\u097f]/
    if (!deva.test(text) && deva.test(take.transcript)) return take
    // Wispr gives no score, so the confidence rule does not apply to its text.
    return { ...take, transcript: cleanTranscript(text), confidence: -1 }
  }

  private async understand() {
    this.set({ step: 'thinking', busy: true, ask: null })
    show(SAY.thinking)
    const fields = extractFields({ transcript: this.state.transcript })
    this.set({ fields, listing: null, step: 'fields', busy: false })
    await this.askNext(true)
  }

  /** Ask for the next thing that is missing or unclear. One question at a time. */
  private async askNext(first = false) {
    if (!this.alive) return
    const { fields, guided } = this.state
    const key = REQUIRED.find((k) => needsAsk(fields, k))
    if (key) {
      this.set({ step: 'fields', ask: { kind: 'field', key } })
      return void say(QUESTION[key])
    }
    if (!this.priceChecked) {
      const options = priceOptions(fields.price.value!, fields.product_type.hi)
      if (options) {
        this.set({ step: 'fields', ask: { kind: 'price', options } })
        return void say(SAY.priceCheck(...options))
      }
      this.priceChecked = true
    }
    if (guided && fields.days.value == null && !this.askedDays) {
      this.askedDays = true
      this.set({ step: 'fields', ask: { kind: 'field', key: 'days' } })
      return void say(QUESTION.days)
    }
    this.set({ ask: null })
    if (first) {
      // Everything was clear in one go. Let the weaver see the cards for a moment.
      await say(SAY.gotIt)
      await sleep(700)
      // The weaver left, or tapped a card to say a field again.
      if (!this.alive || this.state.ask) return
    }
    return this.compose()
  }

  private async answerField(key: FieldKey, answer: string) {
    let fields = extractFields({ transcript: answer, focus: key, current: this.state.fields })
    if (!hasValue(fields, key)) {
      const n = (this.tries[key] = (this.tries[key] ?? 0) + 1)
      const optional = !REQUIRED.includes(key)
      if (!optional && (n < 2 || isNumKey(key))) {
        this.set({ busy: false })
        return void say(join(SAY.notClear, QUESTION[key]))
      }
      // Second try for a text field: keep the weaver's own words. They said it, so it is true to them.
      if (!optional && !isNumKey(key)) {
        fields = { ...fields, [key]: ownWords(answer) }
      }
    }
    if (key === 'price') this.priceChecked = false
    this.set({ fields, listing: null, busy: false })
    return this.askNext()
  }

  /** The weaver taps a field card to say that field again. */
  editField(key: FieldKey) {
    if (this.state.busy || this.state.step !== 'fields') return
    this.set({ ask: { kind: 'field', key } })
    void say(QUESTION[key])
  }

  choosePrice(value: number) {
    if (this.state.busy) return
    this.priceChecked = true
    this.set({ fields: { ...this.state.fields, price: { value, confidence: 1 } }, listing: null })
    void this.askNext()
  }

  private async compose() {
    const listing = writeListing(this.state.fields)
    this.set({ listing, step: 'review', busy: false, ask: { kind: 'confirm' }, changed: [] })
    return this.readBack()
  }

  readBack() {
    const { listing, fields } = this.state
    if (!listing || !this.alive) return
    return say(SAY.listen, { speak: readBackText(listing, fields) })
  }

  confirm(yes: boolean) {
    if (this.state.busy || this.state.step !== 'review') return
    if (yes) {
      this.set({ step: 'post', ask: null, changed: [] })
      return void say(SAY.where)
    }
    this.set({ ask: { kind: 'change' } })
    void say(SAY.whatChange)
  }

  private async revise(utterance: string) {
    const { fields, listing } = this.state
    if (!listing) return
    const r = reviseListing(fields, cleanTranscript(utterance))
    if (!r.changed.length) {
      this.set({ busy: false, ask: { kind: 'change' } })
      return void say(SAY.changeUnclear)
    }
    // A new price that looks wrong gets the same "which one?" question as the first one.
    if (r.changed.includes('price') && r.fields.price.value != null && priceOptions(r.fields.price.value, r.fields.product_type.hi)) {
      this.priceChecked = false
      this.set({ fields: r.fields, listing: null, changed: [], busy: false })
      return this.askNext()
    }
    this.set({ fields: r.fields, listing: r.listing, changed: r.changed, busy: false, ask: { kind: 'confirm' } })
    // Read back only the part that changed.
    const parts = r.changed.map((k) => {
      const v = spoken(r.fields, k)
      return L(`${LABEL[k].en}: ${v.en}.`, `${LABEL[k].hi} ${v.hi}।`)
    })
    void say(join(SAY.changed, ...parts, SAY.nowRight))
  }

  shareText() {
    return this.state.listing ? shareText(this.state.listing, this.state.fields) : ''
  }

  async postToWhatsApp() {
    if (!this.state.listing || this.posting) return
    this.posting = true
    hush()
    const ok = await shareToWhatsApp(this.state.photo, this.shareText())
    this.posting = false
    if (ok) await this.finish('whatsapp')
  }

  async finish(platform: Platform) {
    const { photo, transcript, fields, listing, step } = this.state
    if (!listing || step === 'done') return
    this.set({ step: 'done', platform, ask: null })
    await saveListing({ id: newId(), createdAt: Date.now(), status: 'posted', platform, photo, transcript, fields, listing })
    if (this.pendingId) await deleteListing(this.pendingId)
    this.pendingId = null
    void say(SAY.done)
  }

  /** No network: keep the photo and the audio (or the words so far) on the phone. */
  private async saveForLater(audio?: Blob) {
    const { photo, transcript } = this.state
    await saveListing({
      id: this.pendingId ?? newId(),
      createdAt: Date.now(),
      status: 'pending',
      photo,
      audio,
      transcript,
    })
    this.set({ step: 'saved', ask: null })
    void say(SAY.savedOffline)
  }
}

/**
 * What the app says when it reads the listing back. Price and days must always
 * be heard, but only once: they are added only if the description leaves them out.
 */
export function readBackText(listing: Listing, fields: Fields): string {
  const text = listing.description_hi
  const has = (n: number) => text.includes(String(n)) || text.includes(n.toLocaleString('en-IN'))
  const parts = [`${listing.title_hi}।`, text]
  if (fields.price.value != null && !has(fields.price.value)) parts.push(`दाम ${fields.price.value} रुपये।`)
  if (fields.days.value != null && !has(fields.days.value)) parts.push(`बनाने में ${fields.days.value} दिन लगे।`)
  parts.push(SAY.isItRight.hi)
  return parts.join(' ')
}
