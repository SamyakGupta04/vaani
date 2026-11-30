export const TEXT_KEYS = ['product_type', 'fabric', 'technique', 'colour', 'motif', 'origin', 'extras'] as const
export const NUM_KEYS = ['price', 'days'] as const
export const FIELD_KEYS = ['product_type', 'fabric', 'technique', 'colour', 'price', 'motif', 'days', 'origin', 'extras'] as const
/** Compulsory fields. The app asks for each one that is missing or unclear. */
export const REQUIRED: FieldKey[] = ['product_type', 'fabric', 'technique', 'colour', 'price']

export type TextKey = (typeof TEXT_KEYS)[number]
export type NumKey = (typeof NUM_KEYS)[number]
export type FieldKey = (typeof FIELD_KEYS)[number]

/** A text field keeps the weaver's own Hindi words and an English rendering. */
export interface TextField {
  hi: string | null
  en: string | null
  confidence: number
}
export interface NumField {
  value: number | null
  confidence: number
}
export type Fields = { [K in TextKey]: TextField } & { [K in NumKey]: NumField }

export interface Listing {
  title_hi: string
  title_en: string
  description_hi: string
  description_en: string
}

export type Platform = 'whatsapp' | 'meesho'

/** One record in the phone's IndexedDB. */
export interface SavedListing {
  id: string
  createdAt: number
  /** pending = saved offline, still needs processing */
  status: 'posted' | 'pending'
  platform?: Platform
  photo: Blob
  audio?: Blob
  transcript: string
  fields?: Fields
  listing?: Listing
}

export const CONFIDENCE_MIN = 0.6

export function emptyFields(): Fields {
  const t = (): TextField => ({ hi: null, en: null, confidence: 0 })
  const n = (): NumField => ({ value: null, confidence: 0 })
  return {
    product_type: t(), fabric: t(), technique: t(), colour: t(), motif: t(), origin: t(), extras: t(),
    price: n(), days: n(),
  }
}

export function isNumKey(k: FieldKey): k is NumKey {
  return k === 'price' || k === 'days'
}

export function hasValue(f: Fields, k: FieldKey): boolean {
  return isNumKey(k) ? f[k].value != null : !!f[k].hi
}

/** True when the app must ask for this field again. */
export function needsAsk(f: Fields, k: FieldKey): boolean {
  return !hasValue(f, k) || f[k].confidence < CONFIDENCE_MIN
}

export function rupees(n: number): string {
  return '₹' + n.toLocaleString('en-IN')
}
