import { describe, expect, it } from 'vitest'
import { loadMovies } from './movies'
import { STORAGE_KEY, saveEntries } from './storage'
import { withDefaults } from '../lib/movies'

function memoryStorage(): Storage {
  const data = new Map<string, string>()
  return {
    length: 0,
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: () => null,
    removeItem: (k) => void data.delete(k),
    setItem: (k, v) => void data.set(k, v),
  }
}

describe('loadMovies', () => {
  it('starts a new visitor with an empty collection and writes nothing', async () => {
    const storage = memoryStorage()
    expect(await loadMovies({ storage, apiKey: '' })).toEqual([])
    expect(storage.getItem(STORAGE_KEY)).toBeNull()
  })

  it('returns the entries saved in this browser with their metadata', async () => {
    const storage = memoryStorage()
    saveEntries([withDefaults({ id: 1, imdb_id: 'tt0111161', personal_rating: 9.8 })], storage)
    const movies = await loadMovies({ storage, apiKey: '' })
    expect(movies).toHaveLength(1)
    expect(movies[0]).toMatchObject({ id: 1, personal_rating: 9.8, runtime: '142 min' })
  })
})
