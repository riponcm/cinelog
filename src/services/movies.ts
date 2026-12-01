import type { Movie } from '../types/movie'
import { enrichMovie, type OmdbOptions } from './omdb'
import { loadEntries } from './storage'

export interface LoadOptions extends OmdbOptions {
  /** Defaults to the browser's localStorage. */
  storage?: Storage | null
}

/**
 * Load the collection saved in this browser and attach OMDb metadata.
 * A first-time visitor starts with an empty collection.
 */
export async function loadMovies({ storage, ...omdb }: LoadOptions = {}): Promise<Movie[]> {
  const entries = loadEntries(storage) ?? []
  return Promise.all(entries.map((entry) => enrichMovie(entry, omdb)))
}
