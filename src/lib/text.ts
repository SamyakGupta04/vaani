/**
 * Text normalisation for Hindi speech transcripts.
 * Speech models spell the same word in many ways (nukta, chandrabindu,
 * half-nasal letters). We reduce all of them to one form before matching.
 */
export function norm(s: string): string {
  return s
    .normalize('NFC')
    .replace(/[‌‍]/g, '')
    .replace(/़/g, '') // nukta: ज़ -> ज, ड़ -> ड
    .replace(/ँ/g, 'ं')
    .replace(/ङ्(?=[क-घ])/g, 'ं')
    .replace(/ञ्(?=[च-झ])/g, 'ं')
    .replace(/ण्(?=[ट-ढ])/g, 'ं')
    .replace(/न्(?=[त-ध])/g, 'ं')
    .replace(/म्(?=[प-भ])/g, 'ं')
    .toLowerCase()
    .replace(/(\d),(?=\d)/g, '$1')
    .replace(/(?<!\d)\.|\.(?!\d)/g, ' ') // keep the dot in 2.5
    .replace(/[।,!?;:()"'“”‘’\-–—/|₹]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const DEV_DIGITS = '०१२३४५६७८९'
export function asciiDigits(s: string): string {
  return s.replace(/[०-९]/g, (d) => String(DEV_DIGITS.indexOf(d)))
}

export function wordCount(s: string): number {
  return s.trim().split(/\s+/).filter(Boolean).length
}

/** Cut a title to the limit at a word boundary. */
export function clampTitle(s: string, max = 60): string {
  const t = s.trim()
  if (t.length <= max) return t
  const cut = t.slice(0, max + 1)
  const at = cut.lastIndexOf(' ')
  return (at > 20 ? cut.slice(0, at) : t.slice(0, max)).replace(/[\s—,\-]+$/, '')
}

const CONS: Record<string, string> = {
  क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n', ट: 't', ठ: 'th', ड: 'd', ढ: 'dh',
  ण: 'n', त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n', प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l',
  व: 'v', श: 'sh', ष: 'sh', स: 's', ह: 'h',
}
const NUKTA: Record<string, string> = { ड: 'r', ढ: 'rh', ज: 'z', फ: 'f', क: 'q', ख: 'kh', ग: 'gh' }
const VOWEL: Record<string, string> = { अ: 'a', आ: 'aa', इ: 'i', ई: 'ee', उ: 'u', ऊ: 'oo', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au', ऋ: 'ri', ऑ: 'o' }
const MATRA: Record<string, string> = { 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'oo', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ृ': 'ri', 'ॉ': 'o' }

/**
 * Devanagari to Roman letters, for a craft word that is not in the glossary.
 * The English listing then keeps the weaver's own word in a form a buyer can read.
 */
export function romanize(text: string): string {
  const s = [...text.normalize('NFD')]
  let out = ''
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (CONS[c]) {
      let r = CONS[c]
      if (s[i + 1] === '\u093c') {
        r = NUKTA[c] ?? r
        i++
      }
      out += r
      const next = s[i + 1]
      if (next && MATRA[next]) {
        out += MATRA[next]
        i++
      } else if (next === '्') i++
      else if (next && (CONS[next] || next === 'ं' || next === 'ँ')) out += 'a' // no "a" at the end of a word
    } else if (VOWEL[c]) out += VOWEL[c]
    else if (c === 'ं' || c === 'ँ') out += 'n'
    else if (c === 'ः') out += 'h'
    else if (!/[\u0900-\u097f]/.test(c)) out += c
  }
  return out
}
