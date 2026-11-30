/**
 * Turns what the weaver said into listing fields, and fields into a listing.
 * Every value comes from a word that was said. Nothing is filled in.
 */
import glossary from '../../shared/glossary.json'
import { allNumbers, firstNumber, normalizeNumbers } from './hindi-numbers'
import { clampTitle, norm, romanize } from './text'
import {
  emptyFields, FIELD_KEYS, isNumKey, REQUIRED,
  type FieldKey, type Fields, type Listing, type TextField, type TextKey,
} from './types'

interface Entry { hi: string; en: string; gloss?: string; g?: string; match: string[] }
type Cat = 'product_type' | 'fabric' | 'technique' | 'colour' | 'motif' | 'origin'
const CATS: Cat[] = ['product_type', 'fabric', 'technique', 'colour', 'motif', 'origin']
const MAX_PER_CAT: Record<Cat, number> = { product_type: 1, fabric: 1, technique: 2, colour: 2, motif: 3, origin: 1 }

const lex = glossary as unknown as Record<Cat, Entry[]> & { fixes: Record<string, string> }

/** Every pattern of a category, longest first, so "सिल्क कॉटन" wins over "सिल्क". */
const INDEX = Object.fromEntries(
  CATS.map((cat) => [
    cat,
    lex[cat]
      .flatMap((entry) => entry.match.map((m) => ({ entry, pat: norm(m) })))
      .sort((a, b) => b.pat.length - a.pat.length),
  ]),
) as Record<Cat, { entry: Entry; pat: string }[]>

/** "लाल नहीं हरा", "बूटी हटा दो": a word followed by one of these was said to reject it. */
const NEGATION = /^ (है |हैं |रंग |वाला |वाली )?(नहीं|नही|ना|मत|हटा|हटाओ|हटाइए|निकाल) /

interface Found { said: Entry[]; rejected: Entry[] }

function find(cat: Cat, text: string): Found {
  const padded = ` ${text} `
  const taken: [number, number][] = []
  const hits: { entry: Entry; at: number }[] = []
  const rejected: Entry[] = []
  for (const { entry, pat } of INDEX[cat]) {
    if (hits.some((h) => h.entry === entry)) continue
    let from = 0
    for (;;) {
      const at = padded.indexOf(` ${pat} `, from)
      if (at < 0) break
      const end = at + pat.length + 1
      if (!taken.some(([a, b]) => at < b && end > a)) {
        taken.push([at, end])
        if (NEGATION.test(padded.slice(end))) rejected.push(entry)
        else hits.push({ entry, at })
        break
      }
      from = at + 1
    }
  }
  return { said: hits.sort((a, b) => a.at - b.at).slice(0, MAX_PER_CAT[cat]).map((h) => h.entry), rejected }
}

const withGloss = (e: Entry) => (e.gloss ? `${e.en} (${e.gloss})` : e.en)

function toField(entries: Entry[]): TextField {
  return {
    hi: entries.map((e) => e.hi).join(' और '),
    en: entries.map(withGloss).join(' and '),
    confidence: 0.9,
  }
}

/** Correct craft words that speech models often mishear, then turn numbers into digits. */
export function cleanTranscript(text: string): string {
  let out = ` ${text.replace(/\s+/g, ' ').trim()} `
  for (const [bad, good] of Object.entries(lex.fixes)) {
    out = out.replace(new RegExp(`(?<=[\\s,।])${bad}(?=[\\s,।.!?])`, 'g'), good)
  }
  return normalizeNumbers(out.trim())
}

const set = (words: string[]) => new Set(words.map(norm))
const RUPEE = set(['रुपये', 'रुपए', 'रुपया', 'रूपये', 'रूपए', 'रुपयों', 'rs', 'rupees', 'rupee'])
const PRICE_CUE = set(['दाम', 'कीमत', 'रेट', 'प्राइस', 'price', 'भाव', 'मूल्य'])
const OF = set(['का', 'की', 'के', 'में'])
const DAY = set(['दिन', 'दिनों', 'रोज़', 'day', 'days'])
const WEEK = set(['हफ्ते', 'हफ्ता', 'हफ़्ते', 'हफ़्ता', 'सप्ताह', 'week', 'weeks'])
const MONTH = set(['महीने', 'महीना', 'माह', 'month', 'months'])
const FILLER = set(['जी', 'हां', 'है', 'हैं', 'यह', 'ये', 'इसका', 'इसकी', 'इसमें', 'इस', 'पर', 'रंग', 'कलर', 'कपड़ा', 'कपड़े',
  'वाला', 'वाली', 'तो', 'बना', 'बनी', 'हुआ', 'हुई', 'गया', 'गई', 'का', 'की', 'के', 'से', 'में'])

export interface ExtractInput {
  transcript: string
  /** The field the app asked about, when this is an answer to one question. */
  focus?: FieldKey
  current?: Fields
  /** The speaker states a correction, so a bare number is trusted. */
  sure?: boolean
}

export function extractFields({ transcript, focus, current, sure }: ExtractInput): Fields {
  const fields: Fields = current ? structuredClone(current) : emptyFields()
  const text = norm(cleanTranscript(transcript))
  if (!text) return fields

  for (const cat of CATS) {
    const { said, rejected } = find(cat, text)
    if (said.length) fields[cat] = toField(said)
    else if (rejected.length && current?.[cat].hi && (cat === 'motif' || cat === 'origin')) {
      // "बूटी हटा दो": take a rejected word out of an optional field.
      const kept = current[cat].hi!.split(' और ').filter((w) => !rejected.some((r) => r.hi === w))
      const entries = kept.map((w) => lex[cat].find((e) => e.hi === w)).filter((e): e is Entry => !!e)
      fields[cat] = entries.length ? toField(entries) : { hi: null, en: null, confidence: 0 }
    }
  }

  const toks = text.split(' ')
  const loose: number[] = []
  let price: number | null = null
  let priceConf = 0
  let days: number | null = null
  toks.forEach((tok, i) => {
    if (!/^\d+(\.\d+)?$/.test(tok)) return
    const n = Number(tok)
    const next = toks[i + 1] ?? ''
    const before = toks.slice(Math.max(0, i - 3), i)
    if (DAY.has(next)) days = Math.ceil(n)
    else if (WEEK.has(next)) days = Math.ceil(n * 7)
    else if (MONTH.has(next)) days = Math.ceil(n * 30)
    else if (RUPEE.has(next) || before.some((w) => PRICE_CUE.has(w))) {
      price = Math.round(n)
      priceConf = 0.9
    } else if (OF.has(next) && n >= 100 && price == null) {
      price = Math.round(n)
      priceConf = 0.8
    } else loose.push(n)
  })
  const trusted = sure || focus === 'price'
  if (price == null && focus !== 'days') {
    const guess = trusted ? loose[0] : loose.find((n) => n >= 100)
    if (guess != null) {
      price = Math.round(guess)
      priceConf = trusted ? 0.9 : 0.5
    }
  }
  // A bare answer to a number question: "पांच", "ढाई हज़ार".
  if (days == null && focus === 'days') {
    const n = loose[0] ?? firstNumber(transcript)
    if (n != null) days = Math.ceil(n)
  }
  if (price == null && focus === 'price') {
    const n = firstNumber(transcript)
    if (n != null) {
      price = Math.round(n)
      priceConf = 0.9
    }
  }
  if (price != null) fields.price = { value: price, confidence: priceConf }
  if (days != null) fields.days = { value: days, confidence: 0.9 }

  // A direct answer to one question: keep the weaver's own words if the lexicon has no entry.
  if (focus && !isNumKey(focus) && (!current || sameText(current[focus], fields[focus]))) {
    const words = text.split(' ').filter((w) => !FILLER.has(w))
    const said = cleanTranscript(transcript)
      .split(/\s+/)
      .filter((w) => words.includes(norm(w)))
      .join(' ')
    const noAnswer = words.some((w) => NO_ANSWER.has(w))
    if (said && words.length <= 6 && !noAnswer) fields[focus] = ownWords(said)
  }
  if (focus && !isNumKey(focus) && fields[focus].hi) {
    fields[focus].confidence = Math.max(fields[focus].confidence, 0.85)
  }
  return fields
}

/** "पता नहीं", "क्या?": the weaver did not answer the question. */
const NO_ANSWER = set(['नहीं', 'नही', 'पता', 'मालूम', 'क्या', 'कौन', 'कैसे', 'क्यों'])

/** A word outside the glossary: keep it as said, with Roman letters for the English listing. */
export function ownWords(said: string): TextField {
  return { hi: said, en: romanize(said), confidence: 0.7 }
}

function sameText(a: TextField, b: TextField) {
  return a.hi === b.hi
}

/** Which compulsory fields are already in the words spoken so far. Drives the live hint chips. */
export function heardSoFar(transcript: string): Record<string, boolean> {
  const f = extractFields({ transcript })
  return Object.fromEntries(REQUIRED.map((k) => [k, isNumKey(k) ? f[k].value != null : !!f[k].hi]))
}

const cap = (s: string) => s.replace(/(^|[\s-])([a-z])/g, (_, a, b) => a + b.toUpperCase())
const noGloss = (s: string) => s.replace(/\s*\([^)]*\)/g, '')
const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

function gender(fields: Fields): 'f' | 'm' {
  const hi = fields.product_type.hi ?? ''
  const e = lex.product_type.find((p) => p.hi === hi)
  return e?.g === 'm' ? 'm' : 'f'
}

const HANDMADE = new Set(['hand-woven', 'handmade'])
const article = (word: string) => (/^[aeiou]/i.test(word) ? 'An' : 'A')

export function writeListing(fields: Fields): Listing {
  const g = gender(fields)
  const hi = (k: TextKey) => fields[k].hi
  const en = (k: TextKey) => fields[k].en
  const plain = (k: TextKey) => (en(k) ? noGloss(en(k)!) : null)
  const product = hi('product_type') ?? 'कपड़ा'
  const productEn = en('product_type') ?? 'piece'
  // "Hand-woven" reads as part of the name. Other techniques follow it.
  const handmade = plain('technique') && HANDMADE.has(plain('technique')!.toLowerCase()) ? plain('technique') : null

  const title_hi = clampTitle(
    [hi('colour'), hi('origin'), hi('fabric'), product].filter(Boolean).join(' ') + (hi('technique') ? `, ${hi('technique')}` : ''),
  )
  const title_en = clampTitle(
    cap(noGloss([handmade, en('colour'), en('origin'), en('fabric'), productEn].filter(Boolean).join(' '))) +
      (plain('technique') && !handmade ? `, ${cap(plain('technique')!)}` : ''),
  )

  const h: string[] = []
  const e: string[] = []
  // The place is part of the name ("Chanderi sari"), never "made in": the weaver may mean the style.
  const kind = [hi('origin'), hi('fabric'), product].filter(Boolean).join(' ')
  const named = [en('colour'), en('origin'), en('fabric'), productEn].filter(Boolean).join(' ')
  h.push(`यह ${hi('colour') ? `${hi('colour')} रंग ${g === 'f' ? 'की' : 'का'} ` : ''}${kind} है।`)
  e.push(`${article(named)} ${named}.`)
  if (hi('technique')) {
    h.push(`इसमें ${hi('technique')} का काम है।`)
    e.push(handmade ? `${sentence(handmade)} on a handloom.` : `Made with ${en('technique')}.`)
  }
  if (hi('motif')) {
    h.push(`इस पर ${hi('motif')} की डिज़ाइन है।`)
    e.push(`The design has ${en('motif')}.`)
  }
  if (fields.days.value != null) {
    h.push(`इसे बनाने में ${fields.days.value} दिन लगे।`)
    e.push(`It took ${fields.days.value} ${fields.days.value === 1 ? 'day' : 'days'} to make.`)
  }
  if (hi('extras')) {
    h.push(`${hi('extras')}।`)
    e.push(`${sentence(en('extras')!)}.`)
  }
  if (fields.price.value != null) {
    const p = fields.price.value.toLocaleString('en-IN')
    h.push(`दाम ${p} रुपये।`)
    e.push(`Price: ₹${p}.`)
  }
  return { title_hi, title_en, description_hi: h.join(' '), description_en: e.join(' ') }
}

export function changedKeys(before: Fields, after: Fields): FieldKey[] {
  return FIELD_KEYS.filter((k) =>
    isNumKey(k) ? before[k].value !== after[k].value : before[k].hi !== after[k].hi,
  )
}

export function reviseListing(fields: Fields, utterance: string) {
  const next = extractFields({ transcript: utterance, current: fields, sure: true })
  const changed = changedKeys(fields, next)
  return { fields: next, changed, listing: writeListing(next) }
}

const YES = set(['हां', 'हा', 'जी', 'सही', 'ठीक', 'बिल्कुल', 'बिलकुल', 'एकदम', 'yes', 'ok', 'okay', 'ओके', 'हम्म'])
const NO = set(['नहीं', 'नही', 'ना', 'गलत', 'no', 'मत'])
const YES_FILLER = set(['है', 'हैं', 'यह', 'ये', 'तो', 'सब', 'बात', 'डाल', 'दो', 'दीजिए'])

/** 'change' means the speaker said what to change in the same breath. */
export function yesNo(text: string): 'yes' | 'no' | 'change' | 'unclear' {
  const toks = norm(text).split(' ').filter(Boolean)
  if (!toks.length) return 'unclear'
  if (toks.some((t) => NO.has(t))) return toks.length <= 3 ? 'no' : 'change'
  // "yes" only when nothing else was said. "ठीक है पर रंग हरा" is a change, not a yes.
  const rest = toks.filter((t) => !YES.has(t) && !YES_FILLER.has(t))
  if (toks.some((t) => YES.has(t)) && rest.length === 0) return 'yes'
  return 'change'
}

const RANGES: [string[], number, number][] = [
  [['साड़ी'], 300, 60000],
  [['सूट', 'ड्रेस मटेरियल'], 300, 30000],
  [['कुर्ता', 'कुर्ती'], 150, 15000],
  [['दुपट्टा', 'स्टोल', 'गमछा', 'ब्लाउज़ पीस'], 80, 10000],
  [['लहंगा'], 500, 150000],
]

/**
 * If the price is far outside the usual range for this product, return the
 * heard price and the most likely intended one. The app asks which is right.
 */
export function priceOptions(price: number, productHi: string | null): [number, number] | null {
  const row = RANGES.find(([names]) => names.includes(productHi ?? ''))
  const [min, max] = row ? [row[1], row[2]] : [100, 60000]
  if (price < min) {
    let alt = price * 10
    while (alt < min) alt *= 10
    return [price, alt]
  }
  if (price > max) {
    let alt = Math.round(price / 10)
    while (alt > max) alt = Math.round(alt / 10)
    return [price, alt]
  }
  return null
}

export { allNumbers, firstNumber }
