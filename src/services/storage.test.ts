import { beforeEach, describe, expect, it, vi } from 'vitest'
import { STORAGE_KEY, loadEntries, loadOrSeedEntries, saveEntries } from './storage'
import type { MovieEntry } from '../types/movie'

/** Minimal in-memory Storage implementation for tests. */
function memoryStorage(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial))
  return {
    get length() {
      return data.size
    },
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => void data.delete(k),
    setItem: (k, v) => void data.set(k, String(v)),
  }
}

const entry: MovieEntry = {
  id: 1,
  imdb_id: 'tt0111161',
  imdb_link: 'https://www.imdb.com/title/tt0111161/',
  personal_rating: 9.8,
  mood_labels: ['Inspiring'],
  comments: 'Masterpiece',
  rewatch_count: 4,
  watch_date: '2024-12-15',
  watched_with: ['Saiful'],
  watch_location: 0,
}

let storage: Storage
beforeEach(() => {
  storage = memoryStorage()
  vi.restoreAllMocks()
})

describe('saveEntries / loadEntries', () => {
  it('round-trips entries through storage', () => {
    saveEntries([entry], storage)
    expect(loadEntries(storage)).toEqual([entry])
  })

  it('uses the filmlog namespace', () => {
    expect(STORAGE_KEY).toBe('filmlog:movies')
  })

  it('stores a versioned envelope under a namespaced key', () => {
    saveEntries([entry], storage)
    expect(JSON.parse(storage.getItem(STORAGE_KEY)!)).toEqual({ version: 1, entries: [entry] })
  })

  it('returns null when nothing has been saved', () => {
    expect(loadEntries(storage)).toBeNull()
  })

  it('returns null for corrupted data', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    storage.setItem(STORAGE_KEY, '{not json')
    expect(loadEntries(storage)).toBeNull()
    storage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, entries: 'nope' }))
    expect(loadEntries(storage)).toBeNull()
  })

  it('fills defaults for entries saved with missing fields', () => {
    storage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, entries: [{ id: 3, imdb_id: 'tt3' }] }))
    expect(loadEntries(storage)?.[0]).toMatchObject({ id: 3, personal_rating: 0, mood_labels: [] })
  })
})

describe('loadOrSeedEntries', () => {
  it('returns stored entries without loading the seed', async () => {
    saveEntries([entry], storage)
    const loadSeed = vi.fn()
    expect(await loadOrSeedEntries({ storage, loadSeed })).toEqual([entry])
    expect(loadSeed).not.toHaveBeenCalled()
  })

  it('seeds storage on first visit', async () => {
    const loadSeed = vi.fn().mockResolvedValue([{ id: 7, imdb_id: 'tt7' }])
    const entries = await loadOrSeedEntries({ storage, loadSeed })
    expect(entries).toEqual([expect.objectContaining({ id: 7, imdb_link: 'https://www.imdb.com/title/tt7/' })])
    expect(loadEntries(storage)).toEqual(entries)
  })

  it('still works when storage is unavailable', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const broken = memoryStorage()
    broken.getItem = () => {
      throw new Error('SecurityError')
    }
    broken.setItem = () => {
      throw new Error('QuotaExceededError')
    }
    const loadSeed = vi.fn().mockResolvedValue([{ id: 7, imdb_id: 'tt7' }])
    expect(await loadOrSeedEntries({ storage: broken, loadSeed })).toHaveLength(1)
  })
})
