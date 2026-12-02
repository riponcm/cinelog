/**
 * addMovie() — the whole "add a film" flow:
 *   validate → look up on OMDb → assign an id → save to localStorage.
 *
 * External dependencies are replaced with test doubles:
 *   - fetch   → a stub returning a canned OMDb response, also used as a spy
 *               to assert whether (and how) the network was called
 *   - storage → a fake: an in-memory Map behaving like localStorage
 */
import { describe, expect, it, vi } from 'vitest'
import { withDefaults } from '../lib/movies'
import type { MovieEntry, MovieFormInput } from '../types/movie'
import { addMovie } from './addMovie'
import { STORAGE_KEY, loadEntries } from './storage'

const TODAY = new Date(2025, 5, 15)

function memoryStorage(): Storage {
  const data = new Map<string, string>()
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

/** Make a storage full: from now on every write throws. */
function fillUp(storage: Storage) {
  storage.setItem = () => {
    throw new DOMException('Quota exceeded', 'QuotaExceededError')
  }
}

const omdbFound = {
  Response: 'True',
  Title: 'The Dark Knight',
  Year: '2008',
  Runtime: '152 min',
  Genre: 'Action, Crime, Drama',
  Country: 'United States, United Kingdom',
  Language: 'English',
  Poster: 'https://img.example/tdk.jpg',
  imdbRating: '9.0',
}

/** Stub + spy for fetch: always answers with `body`. */
const fetchReturning = (body: unknown) => vi.fn().mockResolvedValue({ json: () => Promise.resolve(body) })

const form = (overrides: Partial<MovieFormInput> = {}): MovieFormInput => ({
  imdb: 'tt0468569',
  personal_rating: '9',
  watch_date: '2025-06-01',
  rewatch_count: '',
  comments: 'Why so serious?',
  mood_labels: ['Dark'],
  watched_with: [],
  watch_location: 1,
  ...overrides,
})

const existing: MovieEntry[] = [withDefaults({ id: 1, imdb_id: 'tt0111161' }), withDefaults({ id: 5, imdb_id: 'tt0068646' })]

function setup({ body = omdbFound as unknown, storage = memoryStorage() } = {}) {
  storage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, entries: existing }))
  const fetchFn = fetchReturning(body)
  const run = (input = form()) =>
    addMovie(input, { storage, apiKey: 'k', fetchFn: fetchFn as unknown as typeof fetch, today: TODAY })
  return { storage, fetchFn, run }
}

describe('addMovie — success', () => {
  it('FLOW-1 returns the new movie with its OMDb details', async () => {
    const { run } = setup()
    const result = await run()
    expect(result).toMatchObject({
      ok: true,
      movie: {
        imdb_id: 'tt0468569',
        name: 'The Dark Knight',
        year: '2008',
        personal_rating: 9,
        watch_location: 1,
        imdb_link: 'https://www.imdb.com/title/tt0468569/',
      },
    })
  })

  it('FLOW-14 the very first movie (nothing saved yet) gets id 1', async () => {
    const storage = memoryStorage()
    const fetchFn = fetchReturning(omdbFound) as unknown as typeof fetch
    const result = await addMovie(form(), { storage, apiKey: 'k', fetchFn, today: TODAY })
    expect(result.ok && result.movie.id).toBe(1)
    expect(loadEntries(storage)?.map((e) => e.id)).toEqual([1])
  })

  it('FLOW-2 looks the movie up once, by its IMDb id', async () => {
    const { run, fetchFn } = setup()
    await run(form({ imdb: 'https://www.imdb.com/title/tt0468569/' }))
    expect(fetchFn).toHaveBeenCalledTimes(1)
    expect(fetchFn.mock.calls[0][0]).toContain('i=tt0468569')
  })

  it('FLOW-3 saves the old entries plus the new one', async () => {
    const { run, storage } = setup()
    await run()
    expect(loadEntries(storage)?.map((e) => e.imdb_id)).toEqual(['tt0111161', 'tt0068646', 'tt0468569'])
  })

  it('FLOW-4 gives the new entry an id after the largest one, even with gaps', async () => {
    const { run } = setup() // existing ids: 1, 5
    const result = await run()
    expect(result.ok && result.movie.id).toBe(6)
  })

  it('FLOW-5 stores only personal fields, not OMDb metadata', async () => {
    const { run, storage } = setup()
    await run()
    const saved = JSON.parse(storage.getItem(STORAGE_KEY)!).entries.at(-1)
    expect(saved).not.toHaveProperty('poster')
    expect(saved).not.toHaveProperty('genre')
    expect(saved).toMatchObject({ id: 6, imdb_id: 'tt0468569', personal_rating: 9 })
  })

  it('FLOW-6 does not modify the saved entries it read', async () => {
    const { run, storage } = setup()
    await run()
    expect(loadEntries(storage)?.slice(0, 2)).toEqual(existing)
  })
})

describe('addMovie — rejected before any request', () => {
  it('FLOW-7 invalid form → invalid, with the field errors; no request, nothing saved', async () => {
    const { run, fetchFn, storage } = setup()
    const before = storage.getItem(STORAGE_KEY)
    const result = await run(form({ personal_rating: '11', imdb: '' }))
    expect(result).toEqual({ ok: false, reason: 'invalid', errors: { imdb: 'required', personal_rating: 'out_of_range' } })
    expect(fetchFn).not.toHaveBeenCalled()
    expect(storage.getItem(STORAGE_KEY)).toBe(before)
  })

  it('FLOW-8 movie already in the list → invalid (duplicate); no request', async () => {
    const { run, fetchFn } = setup()
    const result = await run(form({ imdb: 'tt0111161' }))
    expect(result).toEqual({ ok: false, reason: 'invalid', errors: { imdb: 'duplicate' } })
    expect(fetchFn).not.toHaveBeenCalled()
  })
})

describe('addMovie — OMDb problems', () => {
  it('FLOW-9 OMDb does not know the id → not_found; nothing saved', async () => {
    const { run, storage } = setup({ body: { Response: 'False', Error: 'Error getting data.' } })
    const before = storage.getItem(STORAGE_KEY)
    expect(await run()).toEqual({ ok: false, reason: 'not_found' })
    expect(storage.getItem(STORAGE_KEY)).toBe(before)
  })

  it('FLOW-10 OMDb error (quota, bad key) → lookup_failed with the message; nothing saved', async () => {
    const { run, storage } = setup({ body: { Response: 'False', Error: 'Request limit reached!' } })
    const before = storage.getItem(STORAGE_KEY)
    expect(await run()).toEqual({ ok: false, reason: 'lookup_failed', message: 'Request limit reached!' })
    expect(storage.getItem(STORAGE_KEY)).toBe(before)
  })
})

describe('addMovie — the list changes while OMDb is being asked', () => {
  /** A fetch stub that, while "waiting for OMDb", lets another tab save an entry. */
  function setupWithConcurrentSave(addedElsewhere: MovieEntry) {
    const storage = memoryStorage()
    storage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, entries: existing }))
    const fetchFn = vi.fn().mockImplementation(async () => {
      storage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, entries: [...existing, addedElsewhere] }))
      return { json: () => Promise.resolve(omdbFound) }
    })
    const run = () => addMovie(form(), { storage, apiKey: 'k', fetchFn: fetchFn as unknown as typeof fetch, today: TODAY })
    return { storage, run }
  }

  it('FLOW-12 keeps an entry saved meanwhile and does not reuse its id', async () => {
    const { storage, run } = setupWithConcurrentSave(withDefaults({ id: 9, imdb_id: 'tt0110912' }))
    const result = await run()
    expect(result.ok && result.movie.id).toBe(10)
    expect(loadEntries(storage)?.map((e) => e.id)).toEqual([1, 5, 9, 10])
  })

  it('FLOW-13 the same movie was saved meanwhile → duplicate; nothing added', async () => {
    const { storage, run } = setupWithConcurrentSave(withDefaults({ id: 9, imdb_id: 'tt0468569' }))
    expect(await run()).toEqual({ ok: false, reason: 'invalid', errors: { imdb: 'duplicate' } })
    expect(loadEntries(storage)?.map((e) => e.id)).toEqual([1, 5, 9])
  })
})

describe('addMovie — storage problems', () => {
  it('FLOW-11 storage is full → storage error, not a fake success', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { run, storage } = setup()
    const before = storage.getItem(STORAGE_KEY)
    fillUp(storage)
    expect(await run()).toEqual({ ok: false, reason: 'storage' })
    expect(storage.getItem(STORAGE_KEY)).toBe(before)
  })
})
