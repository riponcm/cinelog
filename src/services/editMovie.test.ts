/**
 * updateMovie() / deleteMovie() — editing and removing a saved film.
 *
 * Like addMovie(), both re-read localStorage right before writing, so a change
 * made in another tab is not overwritten. localStorage is replaced with an
 * in-memory fake; no network is involved (the film itself never changes).
 */
import { describe, expect, it, vi } from 'vitest'
import { withDefaults } from '../lib/movies'
import type { MovieEntry, MovieFormInput } from '../types/movie'
import { deleteMovie, updateMovie } from './editMovie'
import { STORAGE_KEY, loadEntries } from './storage'

const TODAY = new Date(2025, 5, 15)

function memoryStorage(entries: MovieEntry[]): Storage {
  const data = new Map<string, string>([[STORAGE_KEY, JSON.stringify({ version: 1, entries })]])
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

const fillUp = (storage: Storage) => {
  storage.setItem = () => {
    throw new DOMException('Quota exceeded', 'QuotaExceededError')
  }
}

const heat = withDefaults({
  id: 1,
  imdb_id: 'tt0113277',
  name: 'Heat (Director’s Cut)', // a custom name the visitor set — must survive edits
  personal_rating: 8,
  mood_labels: ['Intense'],
  comments: 'Great shootout.',
  watch_date: '2024-03-01',
  watched_with: ['Nabil'],
  watch_location: 1,
})
const tdk = withDefaults({ id: 5, imdb_id: 'tt0468569', personal_rating: 9 })

/** The edit form as it opens: prefilled from `heat`, then changed by `overrides`. */
const form = (overrides: Partial<MovieFormInput> = {}): MovieFormInput => ({
  imdb: heat.imdb_id,
  personal_rating: '8',
  watch_date: '2024-03-01',
  rewatch_count: '0',
  comments: 'Great shootout.',
  mood_labels: ['Intense'],
  watched_with: ['Nabil'],
  watch_location: 1,
  ...overrides,
})

const run = (storage: Storage, overrides: Partial<MovieFormInput> = {}, id = heat.id) =>
  updateMovie(id, form(overrides), { storage, today: TODAY })

describe('updateMovie — success', () => {
  it('EDIT-1 saves the changed fields and returns the updated entry', async () => {
    const storage = memoryStorage([heat, tdk])
    const result = await run(storage, { personal_rating: '9.5', mood_labels: ['Intense', 'Epic'], comments: 'Even better.' })
    expect(result).toMatchObject({ ok: true, entry: { id: 1, personal_rating: 9.5, mood_labels: ['Intense', 'Epic'], comments: 'Even better.' } })
    expect(loadEntries(storage)?.find((e) => e.id === 1)).toMatchObject({ personal_rating: 9.5, comments: 'Even better.' })
  })

  it('EDIT-2 keeps what the form does not show: id, IMDb id and link, and a custom name', async () => {
    const storage = memoryStorage([heat, tdk])
    await run(storage, { personal_rating: '7' })
    expect(loadEntries(storage)?.find((e) => e.id === 1)).toMatchObject({
      id: 1,
      imdb_id: 'tt0113277',
      imdb_link: heat.imdb_link,
      name: 'Heat (Director’s Cut)',
    })
  })

  it('EDIT-3 leaves the other films and their order untouched', async () => {
    const storage = memoryStorage([heat, tdk])
    await run(storage, { personal_rating: '7' })
    expect(loadEntries(storage)?.map((e) => [e.id, e.personal_rating])).toEqual([
      [1, 7],
      [5, 9],
    ])
  })

  it('EDIT-4 saving without changes is allowed (the film is not a duplicate of itself)', async () => {
    const storage = memoryStorage([heat, tdk])
    expect(await run(storage)).toMatchObject({ ok: true })
  })
})

describe('updateMovie — rejected', () => {
  it('EDIT-5 an invalid form is rejected with field errors; nothing is saved', async () => {
    const storage = memoryStorage([heat, tdk])
    const before = storage.getItem(STORAGE_KEY)
    expect(await run(storage, { personal_rating: '11', rewatch_count: '-1' })).toEqual({
      ok: false,
      reason: 'invalid',
      errors: { personal_rating: 'out_of_range', rewatch_count: 'out_of_range' },
    })
    expect(storage.getItem(STORAGE_KEY)).toBe(before)
  })

  it('EDIT-6 the film was deleted meanwhile (e.g. in another tab) → missing; nothing re-created', async () => {
    const storage = memoryStorage([tdk])
    expect(await run(storage)).toEqual({ ok: false, reason: 'missing' })
    expect(loadEntries(storage)?.map((e) => e.id)).toEqual([5])
  })

  it('EDIT-7 storage is full → storage error, the old values stay', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const storage = memoryStorage([heat, tdk])
    const before = storage.getItem(STORAGE_KEY)
    fillUp(storage)
    expect(await run(storage, { personal_rating: '7' })).toEqual({ ok: false, reason: 'storage' })
    expect(storage.getItem(STORAGE_KEY)).toBe(before)
  })
})

describe('deleteMovie', () => {
  it('DEL-1 removes the film and keeps the others in order', async () => {
    const storage = memoryStorage([heat, tdk])
    expect(await deleteMovie(1, { storage })).toEqual({ ok: true })
    expect(loadEntries(storage)?.map((e) => e.id)).toEqual([5])
  })

  it('DEL-2 deleting the last film leaves an empty list', async () => {
    const storage = memoryStorage([heat])
    await deleteMovie(1, { storage })
    expect(loadEntries(storage)).toEqual([])
  })

  it('DEL-3 a film already deleted elsewhere counts as deleted', async () => {
    const storage = memoryStorage([tdk])
    expect(await deleteMovie(1, { storage })).toEqual({ ok: true })
    expect(loadEntries(storage)?.map((e) => e.id)).toEqual([5])
  })

  it('DEL-4 storage is full → storage error, nothing removed', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const storage = memoryStorage([heat, tdk])
    fillUp(storage)
    expect(await deleteMovie(1, { storage })).toEqual({ ok: false, reason: 'storage' })
  })
})
