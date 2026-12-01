import { withDefaults } from '../lib/movies'
import type { MovieEntry, MovieEntryInput } from '../types/movie'

export const STORAGE_KEY = 'cinelog:movies'
const VERSION = 1

interface StoredData {
  version: number
  entries: MovieEntryInput[]
}

/** window.localStorage, or null when the browser blocks access to it. */
function browserStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

const isEntryInput = (value: unknown): value is MovieEntryInput =>
  typeof value === 'object' && value !== null && 'id' in value && 'imdb_id' in value

/** Read saved entries. Returns null if nothing usable is stored. */
export function loadEntries(storage: Storage | null = browserStorage()): MovieEntry[] | null {
  try {
    const raw = storage?.getItem(STORAGE_KEY)
    if (!raw) return null
    const data = JSON.parse(raw) as Partial<StoredData>
    if (data.version !== VERSION || !Array.isArray(data.entries) || !data.entries.every(isEntryInput)) {
      throw new Error('unexpected format')
    }
    return data.entries.map(withDefaults)
  } catch (err) {
    console.warn('Ignoring saved movies:', err)
    return null
  }
}

/** Persist entries. Failures (private mode, quota) are logged, not thrown. */
export function saveEntries(entries: MovieEntry[], storage: Storage | null = browserStorage()): void {
  try {
    const data: StoredData = { version: VERSION, entries }
    storage?.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch (err) {
    console.warn('Could not save movies:', err)
  }
}

/** The bundled starter collection in public/movies.json. */
export async function fetchSeedEntries(): Promise<MovieEntryInput[]> {
  const res = await fetch(`${import.meta.env.BASE_URL}movies.json`)
  if (!res.ok) throw new Error(`Failed to load movies.json (${res.status})`)
  return res.json()
}

export interface LoadOptions {
  storage?: Storage | null
  loadSeed?: () => Promise<MovieEntryInput[]>
}

/**
 * Entries saved in this browser; on the first visit, the starter
 * collection is loaded and saved so later visits read from storage.
 */
export async function loadOrSeedEntries({
  storage = browserStorage(),
  loadSeed = fetchSeedEntries,
}: LoadOptions = {}): Promise<MovieEntry[]> {
  const saved = loadEntries(storage)
  if (saved) return saved
  const entries = (await loadSeed()).map(withDefaults)
  saveEntries(entries, storage)
  return entries
}
