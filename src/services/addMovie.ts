import { nextId, withDefaults } from '../lib/movies'
import { validateMovieInput } from '../lib/validation'
import type { Movie, MovieFormInput, ValidationResult } from '../types/movie'
import { lookupOmdb, type OmdbOptions } from './omdb'
import { loadEntries, saveEntries } from './storage'

export type AddMovieResult =
  | { ok: true; movie: Movie }
  | { ok: false; reason: 'invalid'; errors: Extract<ValidationResult, { ok: false }>['errors'] }
  | { ok: false; reason: 'not_found' }
  | { ok: false; reason: 'lookup_failed'; message: string }
  | { ok: false; reason: 'storage' }

export interface AddMovieOptions extends OmdbOptions {
  /** Defaults to the browser's localStorage. */
  storage?: Storage | null
  /** Defaults to now; injected by tests. */
  today?: Date
}

/**
 * Add a movie to the visitor's list:
 *   1. validate the form (no request is made for invalid input)
 *   2. confirm the movie exists on OMDb
 *   3. re-read the saved list, give the movie the next free id and save it
 *
 * The saved list is read again just before writing, so an entry saved in the
 * meantime (e.g. from another tab) is kept and its id is not reused.
 */
export async function addMovie(input: MovieFormInput, options: AddMovieOptions = {}): Promise<AddMovieResult> {
  const { storage, today = new Date(), ...omdb } = options
  const read = () => loadEntries(storage) ?? []
  const existingIds = () => read().map((e) => e.imdb_id)

  const validation = validateMovieInput(input, { existingIds: existingIds(), today })
  if (!validation.ok) return { ok: false, reason: 'invalid', errors: validation.errors }
  const draft = validation.value

  const found = await lookupOmdb(draft.imdb_id, omdb)
  if (found.status === 'not_found') return { ok: false, reason: 'not_found' }
  if (found.status === 'error') return { ok: false, reason: 'lookup_failed', message: found.message }

  const entries = read()
  if (entries.some((e) => e.imdb_id === draft.imdb_id)) {
    return { ok: false, reason: 'invalid', errors: { imdb: 'duplicate' } }
  }
  const entry = withDefaults({ ...draft, id: nextId(entries) })
  if (!saveEntries([...entries, entry], storage)) return { ok: false, reason: 'storage' }

  return { ok: true, movie: { ...entry, ...found.details } }
}
