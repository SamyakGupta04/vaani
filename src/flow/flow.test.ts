import { beforeAll, describe, expect, it } from 'vitest'
import type { CaptureResult } from '@/lib/capture'
import { voice } from '@/lib/speech'
import { Flow, readBackText } from './flow'

beforeAll(() => {
  Object.defineProperty(globalThis.navigator, 'onLine', { value: true, configurable: true })
})

const speech = (transcript: string, over: Partial<CaptureResult> = {}): CaptureResult => ({
  transcript, confidence: 0.92, durationMs: 6000, reason: 'stopped', ...over,
})
const photo = new Blob(['x'], { type: 'image/jpeg' })
/** Wait until the flow is idle and asks something (or reaches a step with no question). */
async function settle(flow: Flow) {
  for (let i = 0; i < 400; i++) {
    await new Promise((r) => setTimeout(r, 10))
    const s = flow.getState()
    if (!s.busy && (s.ask || s.step === 'post')) return s
  }
  throw new Error('flow did not settle')
}

describe('voice flow', () => {
  it('asks for the missing price, checks an odd price, then reads the listing back', async () => {
    const flow = new Flow(photo)
    flow.start()
    await flow.onSpeech(speech('यह चंदेरी की सिल्क कॉटन साड़ी है लाल रंग की हाथ से बुनी है बनाने में पांच दिन लगे'))
    let s = await settle(flow)
    expect(s.step).toBe('fields')
    expect(s.ask).toEqual({ kind: 'field', key: 'price' }) // one question, only for what is missing
    expect(voice.get().line!.hi).toContain('दाम')

    await flow.onSpeech(speech('ढाई सौ रुपये', { durationMs: 1200 })) // a short answer is fine here
    s = await settle(flow)
    expect(s.ask).toEqual({ kind: 'price', options: [250, 2500] })

    await flow.onSpeech(speech('पच्चीस सौ', { durationMs: 1000 }))
    s = await settle(flow)
    expect(s.step).toBe('review')
    expect(s.fields.price.value).toBe(2500)
    expect(s.listing!.title_hi.length).toBeLessThanOrEqual(60)

    // The read-back says the price and the days once each.
    const spoken = readBackText(s.listing!, s.fields)
    expect(spoken.match(/2,?500/g)).toHaveLength(1)
    expect(spoken.match(/5 दिन/g)).toHaveLength(1)
  })

  it('changes one field on "no" and reads back only that part', async () => {
    const flow = new Flow(photo)
    await flow.onSpeech(speech('नीली कॉटन की कुर्ती है ब्लॉक प्रिंट वाली दाम 800 रुपये'))
    let s = await settle(flow)
    expect(s.step).toBe('review')

    await flow.onSpeech(speech('नहीं', { durationMs: 700 }))
    s = await settle(flow)
    expect(s.ask).toEqual({ kind: 'change' })

    await flow.onSpeech(speech('रंग हरा है', { durationMs: 1500 }))
    s = await settle(flow)
    expect(s.changed).toEqual(['colour'])
    expect(s.fields.colour.hi).toBe('हरा')
    expect(s.listing!.description_hi).toContain('हरा')
    expect(voice.get().line!.hi).toContain('रंग हरा')
    expect(voice.get().line!.en).toContain('Colour: green')
    expect(voice.get().line!.hi).not.toContain('800') // only the changed part

    await flow.onSpeech(speech('हाँ सही है', { durationMs: 900 }))
    expect(flow.getState().step).toBe('post')
  })

  it('switches to one short question per field after two unclear recordings', async () => {
    const flow = new Flow(photo)
    await flow.onSpeech(speech('साड़ी', { durationMs: 1500 })) // under 3 seconds
    expect(flow.getState().step).toBe('speak')
    expect(voice.get().line!.hi).toContain('पास आकर')
    await flow.onSpeech(speech('लाल साड़ी है', { confidence: 0.4 })) // low confidence
    let s = await settle(flow)
    expect(s.guided).toBe(true)
    expect(s.ask).toEqual({ kind: 'field', key: 'product_type' })

    const answers: Record<string, string> = {
      product_type: 'साड़ी है', fabric: 'सिल्क', technique: 'हाथ से बुनी', colour: 'पीला', price: 'तीन हज़ार', days: 'दो हफ्ते',
    }
    for (let i = 0; i < 8 && s.step === 'fields'; i++) {
      const key = s.ask?.kind === 'field' ? s.ask.key : 'none'
      await flow.onSpeech(speech(answers[key], { durationMs: 1000 }))
      s = await settle(flow)
    }
    expect(s.step).toBe('review')
    expect(s.fields.days.value).toBe(14)
    expect(s.fields.price.value).toBe(3000)
  })

  it('keeps the weaver\'s own words when the lexicon does not know them', async () => {
    const flow = new Flow(photo)
    await flow.onSpeech(speech('लाल साड़ी है हाथ से बुनी दाम 2000 रुपये'))
    let s = await settle(flow)
    expect(s.ask).toEqual({ kind: 'field', key: 'fabric' })
    await flow.onSpeech(speech('मूंगा तसरी', { durationMs: 900 }))
    s = await settle(flow)
    expect(s.fields.fabric.hi).toBe('मूंगा तसरी')
  })
})
