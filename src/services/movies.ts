import type { Movie } from '../types/movie'
import { enrichMovie, type OmdbOptions } from './omdb'
import { loadOrSeedEntries, type LoadOptions } from './storage'

/** Load the user's collection and attach OMDb metadata to every entry. */
export async function loadMovies(options: LoadOptions & OmdbOptions = {}): Promise<Movie[]> {
  const entries = await loadOrSeedEntries(options)
  return Promise.all(entries.map((entry) => enrichMovie(entry, options)))
}
