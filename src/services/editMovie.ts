import { validateMovieInput } from '../lib/validation'
import type { MovieEntry, MovieFormInput, ValidationResult } from '../types/movie'
import { loadEntries, saveEntries } from './storage'

export type UpdateMovieResult =
  | { ok: true; entry: MovieEntry }
  | { ok: false; reason: 'invalid'; errors: Extract<ValidationResult, { ok: false }>['errors'] }
  | { ok: false; reason: 'missing' }
  | { ok: false; reason: 'storage' }

export type DeleteMovieResult = { ok: true } | { ok: false; reason: 'storage' }

export interface EditOptions {
  /** Defaults to the browser's localStorage. */
  storage?: Storage | null
  /** Defaults to now; injected by tests. */
  today?: Date
}

/**
 * Save new personal details for a film already in the list. The film itself
 * (IMDb id, link, custom name) never changes, so OMDb is not asked again.
 * The list is read fresh from storage so changes made in another tab are kept.
 */
export async function updateMovie(
  id: number,
  input: MovieFormInput,
  { storage, today = new Date() }: EditOptions = {},
): Promise<UpdateMovieResult> {
  const entries = loadEntries(storage) ?? []
  const current = entries.find((e) => e.id === id)
  if (!current) return { ok: false, reason: 'missing' }

  // The film is fixed; it must not count as a duplicate of itself.
  const validation = validateMovieInput(
    { ...input, imdb: current.imdb_id },
    { existingIds: entries.filter((e) => e.id !== id).map((e) => e.imdb_id), today },
  )
  if (!validation.ok) return { ok: false, reason: 'invalid', errors: validation.errors }

  const { imdb_id: _sameFilm, ...details } = validation.value
  void _sameFilm
  const entry: MovieEntry = { ...current, ...details }
  if (!saveEntries(entries.map((e) => (e.id === id ? entry : e)), storage)) return { ok: false, reason: 'storage' }
  return { ok: true, entry }
}

/** Remove a film from the list. A film already gone counts as removed. */
export async function deleteMovie(id: number, { storage }: Pick<EditOptions, 'storage'> = {}): Promise<DeleteMovieResult> {
  const entries = loadEntries(storage) ?? []
  if (!entries.some((e) => e.id === id)) return { ok: true }
  if (!saveEntries(entries.filter((e) => e.id !== id), storage)) return { ok: false, reason: 'storage' }
  return { ok: true }
}
