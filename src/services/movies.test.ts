import { describe, expect, it } from 'vitest'
import seed from '../../public/movies.json'
import { loadMovies } from './movies'
import { STORAGE_KEY } from './storage'
import type { MovieEntryInput } from '../types/movie'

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
  it('seeds the bundled movies.json, saves it and adds demo metadata', async () => {
    const storage = memoryStorage()
    const movies = await loadMovies({
      storage,
      apiKey: '',
      loadSeed: async () => seed as MovieEntryInput[],
    })

    expect(movies).toHaveLength(seed.length)
    expect(movies[0]).toMatchObject({
      id: 1,
      imdb_id: 'tt0111161',
      personal_rating: 9.8,
      imdb_link: 'https://www.imdb.com/title/tt0111161/',
      runtime: '142 min',
    })
    expect(JSON.parse(storage.getItem(STORAGE_KEY)!).entries).toHaveLength(seed.length)
  })
})
