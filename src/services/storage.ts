import { withDefaults } from '../lib/movies'
import type { MovieEntry, MovieEntryInput } from '../types/movie'

export const STORAGE_KEY = 'filmlog:movies'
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

/**
 * Persist entries. Returns false — never throws — when they could not be
 * saved (storage blocked, private mode, quota exceeded).
 */
export function saveEntries(entries: MovieEntry[], storage: Storage | null = browserStorage()): boolean {
  if (!storage) return false
  try {
    const data: StoredData = { version: VERSION, entries }
    storage.setItem(STORAGE_KEY, JSON.stringify(data))
    return true
  } catch (err) {
    console.warn('Could not save movies:', err)
    return false
  }
}
