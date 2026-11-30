/**
 * Hindi spoken numbers -> digits.
 * "ढाई हज़ार" -> 2500, "पच्चीस सौ" -> 2500, "साढ़े तीन हज़ार" -> 3500,
 * "दो हज़ार पांच सौ" -> 2500, "डेढ़ सौ" -> 150, "पौने दो सौ" -> 175.
 */
import { asciiDigits, norm } from './text'

const WORDS: [number, string[]][] = [
  [0, ['शून्य', 'जीरो']], [1, ['एक']], [2, ['दो']], [3, ['तीन']], [4, ['चार']], [5, ['पांच', 'पाच']],
  [6, ['छह', 'छः', 'छे', 'छै']], [7, ['सात']], [8, ['आठ']], [9, ['नौ']], [10, ['दस']],
  [11, ['ग्यारह']], [12, ['बारह']], [13, ['तेरह']], [14, ['चौदह']], [15, ['पंद्रह', 'पंदरह']],
  [16, ['सोलह']], [17, ['सत्रह']], [18, ['अठारह', 'अट्ठारह']], [19, ['उन्नीस']], [20, ['बीस']],
  [21, ['इक्कीस']], [22, ['बाईस', 'बाइस']], [23, ['तेईस', 'तेइस']], [24, ['चौबीस']], [25, ['पच्चीस']],
  [26, ['छब्बीस']], [27, ['सत्ताईस', 'सत्ताइस']], [28, ['अट्ठाईस', 'अट्ठाइस', 'अठाईस']], [29, ['उनतीस']], [30, ['तीस']],
  [31, ['इकतीस']], [32, ['बत्तीस']], [33, ['तैंतीस']], [34, ['चौंतीस']], [35, ['पैंतीस']],
  [36, ['छत्तीस']], [37, ['सैंतीस']], [38, ['अड़तीस']], [39, ['उनतालीस']], [40, ['चालीस']],
  [41, ['इकतालीस']], [42, ['बयालीस']], [43, ['तैंतालीस']], [44, ['चवालीस']], [45, ['पैंतालीस']],
  [46, ['छियालीस']], [47, ['सैंतालीस']], [48, ['अड़तालीस']], [49, ['उनचास']], [50, ['पचास']],
  [51, ['इक्यावन']], [52, ['बावन']], [53, ['तिरेपन']], [54, ['चौवन']], [55, ['पचपन']],
  [56, ['छप्पन']], [57, ['सत्तावन']], [58, ['अट्ठावन']], [59, ['उनसठ']], [60, ['साठ']],
  [61, ['इकसठ']], [62, ['बासठ']], [63, ['तिरेसठ']], [64, ['चौंसठ']], [65, ['पैंसठ']],
  [66, ['छियासठ']], [67, ['सड़सठ']], [68, ['अड़सठ']], [69, ['उनहत्तर']], [70, ['सत्तर']],
  [71, ['इकहत्तर']], [72, ['बहत्तर']], [73, ['तिहत्तर']], [74, ['चौहत्तर']], [75, ['पचहत्तर']],
  [76, ['छिहत्तर']], [77, ['सतहत्तर']], [78, ['अठहत्तर']], [79, ['उनासी', 'उन्यासी']], [80, ['अस्सी']],
  [81, ['इक्यासी']], [82, ['बयासी']], [83, ['तिरासी']], [84, ['चौरासी']], [85, ['पचासी']],
  [86, ['छियासी']], [87, ['सत्तासी']], [88, ['अट्ठासी']], [89, ['नवासी']], [90, ['नब्बे']],
  [91, ['इक्यानवे']], [92, ['बानवे']], [93, ['तिरानवे']], [94, ['चौरानवे']], [95, ['पचानवे', 'पिचानवे', 'पंचानवे']],
  [96, ['छियानवे']], [97, ['सत्तानवे']], [98, ['अट्ठानवे']], [99, ['निन्यानवे', 'निन्यानबे', 'निन्नानवे']],
]

const SMALL = new Map<string, number>()
for (const [n, forms] of WORDS) for (const f of forms) SMALL.set(norm(f), n)

const UNITS = new Map<string, number>(
  ([['सौ', 100], ['हज़ार', 1000], ['लाख', 100000], ['करोड़', 10000000]] as [string, number][]).map(
    ([w, n]) => [norm(w), n],
  ),
)
/** Words that are a number by themselves: डेढ़ = 1.5, ढाई = 2.5 */
const FRACTION = new Map<string, number>([[norm('डेढ़'), 1.5], [norm('ढाई'), 2.5], [norm('अढ़ाई'), 2.5]])
/** Words that change the next number: साढ़े तीन = 3.5, सवा दो = 2.25, पौने दो = 1.75 */
const MODIFIER = new Map<string, number>([[norm('साढ़े'), 0.5], [norm('सवा'), 0.25], [norm('पौने'), -0.25]])

/** Words after or before a number that prove it is a quantity. */
const CUE = new Set(
  ['रुपये', 'रुपए', 'रुपया', 'रूपये', 'रूपए', 'रुपयों', 'rs', 'rupees', 'दिन', 'दिनों', 'रोज़', 'हफ्ते', 'हफ्ता', 'हफ़्ते',
    'सप्ताह', 'महीने', 'महीना', 'मीटर', 'घंटे', 'घंटा', 'पीस', 'दाम', 'कीमत', 'रेट', 'प्राइस', 'भाव', 'मूल्य', 'गज'].map(norm),
)

type Kind = 'small' | 'unit' | 'fraction' | 'modifier' | 'digits' | 'other'
interface Tok { raw: string; key: string; kind: Kind; value: number }

/** "सो" is how many people say सौ. It is also a common word, so it counts only right after a number. */
const SO = norm('सो')

function classify(raw: string, i: number, all: string[]): Tok {
  const key = norm(asciiDigits(raw))
  if (key === SO && i > 0) {
    const prev = classify(all[i - 1], i - 1, all)
    if (prev.kind === 'small' || prev.kind === 'digits' || prev.kind === 'fraction') return { raw, key, kind: 'unit', value: 100 }
  }
  if (/^\d+(\.\d+)?$/.test(key)) return { raw, key, kind: 'digits', value: Number(key) }
  if (SMALL.has(key)) return { raw, key, kind: 'small', value: SMALL.get(key)! }
  if (UNITS.has(key)) return { raw, key, kind: 'unit', value: UNITS.get(key)! }
  if (FRACTION.has(key)) return { raw, key, kind: 'fraction', value: FRACTION.get(key)! }
  if (MODIFIER.has(key)) return { raw, key, kind: 'modifier', value: MODIFIER.get(key)! }
  return { raw, key, kind: 'other', value: 0 }
}

interface Span { start: number; end: number; value: number; strong: boolean }

/** Read one number that starts at token i. Returns null if there is none. */
function readSpan(toks: Tok[], i: number): Span | null {
  const start = i
  let total = 0
  let groups = 0
  let strong = false
  let lastUnit = Infinity
  while (i < toks.length) {
    let base: number | null = null
    const t = toks[i]
    if (t.kind === 'fraction') {
      base = t.value
      strong = true
      i++
    } else if (t.kind === 'modifier') {
      const next = toks[i + 1]
      if (next && (next.kind === 'small' || next.kind === 'digits')) {
        base = next.value + t.value
        i += 2
      } else if (next && next.kind === 'unit') {
        base = 1 + t.value // सवा सौ = 125, पौने सौ = 75
        i++
      } else break
      strong = true
    } else if (t.kind === 'small' || t.kind === 'digits') {
      // "दो तीन दिन" is two numbers, not one. Stop at the second.
      if (groups > 0 && lastUnit === Infinity) break
      base = t.value
      if (t.kind === 'digits' || t.value >= 10) strong = true
      i++
    } else if (t.kind !== 'unit') break

    const u = toks[i]
    if (u && u.kind === 'unit' && u.value < lastUnit) {
      total += (base ?? 1) * u.value
      lastUnit = u.value
      strong = true
      i++
    } else if (base != null) {
      if (lastUnit <= 1) break
      total += base
      lastUnit = 1
    } else break
    groups++
    if (lastUnit === 1) break
  }
  if (i === start) return null
  return { start, end: i, value: total, strong }
}

function format(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100)
}

/**
 * Replace spoken Hindi numbers in a sentence with digits.
 * A lone small word ("एक साड़ी", "दे दो") stays as it is, because it is
 * usually not a number. It changes only when a unit word is next to it.
 */
export function normalizeNumbers(text: string): string {
  const raws = asciiDigits(text).replace(/(\d),(?=\d)/g, '$1').split(/\s+/).filter(Boolean)
  const toks = raws.map(classify)
  const out: string[] = []
  let i = 0
  while (i < toks.length) {
    const span = readSpan(toks, i)
    if (!span) {
      out.push(toks[i].raw)
      i++
      continue
    }
    const before = toks[span.start - 1]
    const after = toks[span.end]
    const cued = (before && CUE.has(before.key)) || (after && CUE.has(after.key))
    const onlyDigits = span.end - span.start === 1 && toks[span.start].kind === 'digits'
    if (onlyDigits) out.push(toks[span.start].raw)
    else if (span.strong || cued) out.push(format(span.value))
    else out.push(...raws.slice(span.start, span.end))
    i = span.end
  }
  return out.join(' ')
}

/** Every number in a short answer, in the order spoken. */
export function allNumbers(text: string): number[] {
  const toks = asciiDigits(text).replace(/(\d),(?=\d)/g, '$1').split(/\s+/).filter(Boolean).map(classify)
  const out: number[] = []
  for (let i = 0; i < toks.length; ) {
    const span = readSpan(toks, i)
    if (span) {
      out.push(span.value)
      i = span.end
    } else i++
  }
  return out
}

/** First number in a short answer, for example "ढाई हज़ार" -> 2500. */
export function firstNumber(text: string): number | null {
  return allNumbers(text)[0] ?? null
}
