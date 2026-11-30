import { useEffect, useState, useSyncExternalStore } from 'react'
import { allListings, onListingsChange } from './db'
import { voice } from './speech'
import type { SavedListing } from './types'

export const useVoice = () => useSyncExternalStore(voice.subscribe, voice.get)

const subscribeOnline = (fn: () => void) => {
  window.addEventListener('online', fn)
  window.addEventListener('offline', fn)
  return () => {
    window.removeEventListener('online', fn)
    window.removeEventListener('offline', fn)
  }
}
export const useOnline = () => useSyncExternalStore(subscribeOnline, () => navigator.onLine)

export function useListings(): SavedListing[] | null {
  const [rows, setRows] = useState<SavedListing[] | null>(null)
  useEffect(() => {
    const load = () => void allListings().then(setRows).catch(() => setRows([]))
    load()
    return onListingsChange(load)
  }, [])
  return rows
}

const subscribeHash = (fn: () => void) => {
  window.addEventListener('hashchange', fn)
  return () => window.removeEventListener('hashchange', fn)
}
export type Route = 'home' | 'new' | 'listings'
export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribeHash, () => location.hash)
  return hash === '#/new' ? 'new' : hash === '#/listings' ? 'listings' : 'home'
}
export const go = (route: Route) => {
  location.hash = route === 'home' ? '#/' : `#/${route}`
}
