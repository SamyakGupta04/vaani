/**
 * Screen language. The site opens in English. A switch in the header turns
 * every label to Hindi for the weaver. The voice is Hindi in both cases.
 */
import { useSyncExternalStore } from 'react'

export type Lang = 'en' | 'hi'
/** One line in both languages. `hi` is also what the app speaks. */
export interface Line { en: string; hi: string }

const KEY = 'vaani.lang'
const read = (): Lang => {
  try {
    return localStorage.getItem(KEY) === 'hi' ? 'hi' : 'en'
  } catch {
    return 'en'
  }
}
let lang: Lang = typeof localStorage !== 'undefined' ? read() : 'en'
const listeners = new Set<() => void>()

export const getLang = () => lang
export function setLang(next: Lang) {
  lang = next
  try {
    localStorage.setItem(KEY, next)
  } catch {
    /* private mode */
  }
  document.documentElement.lang = next
  listeners.forEach((fn) => fn())
}
const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}
export const useLang = () => useSyncExternalStore(subscribe, getLang)

export const L = (en: string, hi: string): Line => ({ en, hi })
export const join = (...lines: Line[]): Line => ({
  en: lines.map((l) => l.en).join(' '),
  hi: lines.map((l) => l.hi).join(' '),
})
