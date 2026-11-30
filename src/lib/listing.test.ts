import { describe, expect, it } from 'vitest'
import { firstNumber, normalizeNumbers } from './hindi-numbers'
import { cleanTranscript, extractFields, priceOptions, reviseListing, writeListing, yesNo } from './listing'
import { romanize, wordCount } from './text'

describe('Hindi numbers', () => {
  const cases: [string, number][] = [
    ['ढाई हज़ार', 2500], ['पच्चीस सौ', 2500], ['दो हज़ार पांच सौ', 2500], ['साढ़े तीन हज़ार', 3500],
    ['डेढ़ सौ', 150], ['सवा सौ', 125], ['पौने दो सौ', 175], ['बारह हज़ार पांच सौ', 12500],
    ['एक लाख बीस हज़ार', 120000], ['पंद्रह', 15], ['2,500', 2500], ['५००', 500], ['साढ़े चार सौ', 450],
    ['नौ सौ निन्यानबे', 999], ['अट्ठारह सौ', 1800], ['छै सौ', 600], ['सात सो', 700],
  ]
  it.each(cases)('%s -> %d', (text, n) => expect(firstNumber(text)).toBe(n))

  it('writes digits inside a sentence', () => {
    expect(normalizeNumbers('दाम ढाई हज़ार रुपये है और पांच दिन लगे')).toBe('दाम 2500 रुपये है और 5 दिन लगे')
  })
  it('leaves a lone small word alone', () => {
    expect(normalizeNumbers('यह एक साड़ी है दे दो')).toBe('यह एक साड़ी है दे दो')
  })
})

describe('extraction', () => {
  const said = 'यह चंद्री की सिल्क कॉटन साड़ी है, लाल रंग की, हाथ से बुनी है, इस पर ज़री बॉर्डर और बूटी है, बनाने में पांच दिन लगे, दाम पच्चीस सौ रुपये'
  const f = extractFields({ transcript: said })
  it('fixes misheard craft words', () => expect(cleanTranscript(said)).toContain('चंदेरी'))
  it('finds every field', () => {
    expect(f.product_type.hi).toBe('साड़ी')
    expect(f.fabric.hi).toBe('सिल्क कॉटन')
    expect(f.technique.hi).toBe('हाथ की बुनाई')
    expect(f.colour.hi).toBe('लाल')
    expect(f.origin.hi).toBe('चंदेरी')
    expect(f.motif.hi).toContain('बूटी')
    expect(f.price.value).toBe(2500)
    expect(f.days.value).toBe(5)
  })
  it('keeps the craft word and puts the meaning in brackets', () => {
    expect(f.motif.en).toContain('booti (small woven motif)')
  })
  it('does not invent a missing field', () => {
    const g = extractFields({ transcript: 'नीली साड़ी है' })
    expect(g.fabric.hi).toBeNull()
    expect(g.price.value).toBeNull()
  })
  it('reads a one-word answer to one question', () => {
    const g = extractFields({ transcript: 'ढाई हज़ार', focus: 'price', current: f })
    expect(g.price).toEqual({ value: 2500, confidence: 0.9 })
    expect(extractFields({ transcript: 'दो हफ्ते', focus: 'days' }).days.value).toBe(14)
  })
  it('writes a listing from the fields only', () => {
    const l = writeListing(f)
    expect(l.title_hi.length).toBeLessThanOrEqual(60)
    expect(l.title_en.length).toBeLessThanOrEqual(60)
    expect(l.description_hi).toContain('2,500')
    expect(wordCount(l.description_en)).toBeGreaterThan(25)
    expect(l.title_en).toBe('Hand-Woven Red Chanderi Silk-Cotton Sari')
    expect(l.description_en).toMatch(/^A red Chanderi silk-cotton sari\. Hand-woven on a handloom\./)
  })
  it('understands "X नहीं Y"', () => {
    expect(reviseListing(f, 'सिल्क कॉटन नहीं शुद्ध सिल्क है').fields.fabric.hi).toBe('शुद्ध सिल्क')
    expect(reviseListing(f, 'लाल नहीं हरा है').fields.colour.hi).toBe('हरा')
    expect(reviseListing(f, 'साड़ी नहीं दुपट्टा है').fields.product_type.hi).toBe('दुपट्टा')
    expect(extractFields({ transcript: 'पावरलूम नहीं है हाथ से बुनी साड़ी' }).technique.hi).toBe('हाथ की बुनाई')
    expect(reviseListing(f, 'बूटी हटा दो').fields.motif.hi).toBe('ज़री बॉर्डर')
  })
  it('does not take "I do not know" as an answer', () => {
    expect(extractFields({ transcript: 'पता नहीं', focus: 'fabric' }).fabric.hi).toBeNull()
  })
  it('writes an unknown craft word in Roman letters for the English listing', () => {
    expect(romanize('मूंगा तसरी')).toBe('moonga tasari')
    expect(extractFields({ transcript: 'मूंगा तसरी', focus: 'fabric' }).fabric.en).toBe('moonga tasari')
  })
  it('does not turn a style word into a "made in" claim', () => {
    const l = writeListing(extractFields({ transcript: 'बनारसी सिल्क साड़ी लाल रंग की दाम 5000 रुपये' }))
    expect(l.description_en).not.toContain('made in')
    expect(l.description_en).toContain('Banaras silk sari')
  })
  it('reads a bare number as the answer to a number question', () => {
    expect(extractFields({ transcript: 'पांच', focus: 'days' }).days.value).toBe(5)
  })
  it('revises one field', () => {
    const r = reviseListing(f, 'नहीं दाम तीन हज़ार कर दो')
    expect(r.changed).toEqual(['price'])
    expect(r.fields.price.value).toBe(3000)
  })
})

describe('yes / no and price check', () => {
  it('reads yes and no', () => {
    expect(yesNo('हाँ सही है')).toBe('yes')
    expect(yesNo('नहीं')).toBe('no')
    expect(yesNo('नहीं रंग हरा है दाम दो हज़ार')).toBe('change')
    expect(yesNo('जी हाँ बिल्कुल सही है')).toBe('yes')
    expect(yesNo('ठीक है पर रंग हरा')).toBe('change')
    expect(yesNo('दाम तीन हज़ार करो')).toBe('change')
  })
  it('asks about an odd price', () => {
    expect(priceOptions(250, 'साड़ी')).toEqual([250, 2500])
    expect(priceOptions(2500, 'साड़ी')).toBeNull()
    expect(priceOptions(250000, 'कुर्ता')).toEqual([250000, 2500])
  })
})
