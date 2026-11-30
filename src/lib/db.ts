/** Listings live in IndexedDB on the phone. No login, no server storage. */
import type { SavedListing } from './types'

const NAME = 'vaani'
const STORE = 'listings'
let dbp: Promise<IDBDatabase> | null = null

function open(): Promise<IDBDatabase> {
  dbp ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  return dbp
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  return new Promise((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE))
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

const listeners = new Set<() => void>()
const changed = () => listeners.forEach((fn) => fn())
export function onListingsChange(fn: () => void) {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}

export async function allListings(): Promise<SavedListing[]> {
  const rows = await run<SavedListing[]>('readonly', (s) => s.getAll())
  return rows.sort((a, b) => b.createdAt - a.createdAt)
}
export async function saveListing(row: SavedListing) {
  await run('readwrite', (s) => s.put(row))
  changed()
}
export async function deleteListing(id: string) {
  await run('readwrite', (s) => s.delete(id))
  const url = urls.get(id)
  if (url) URL.revokeObjectURL(url)
  urls.delete(id)
  changed()
}

/** One object URL per photo, reused across screens. */
const urls = new Map<string, string>()
export function photoUrl(row: { id: string; photo: Blob }): string {
  let url = urls.get(row.id)
  if (!url) {
    url = URL.createObjectURL(row.photo)
    urls.set(row.id, url)
  }
  return url
}

export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
