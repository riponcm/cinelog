import type { Movie } from '../types/movie'

let nextId = 1

/** Build a fully-populated Movie for tests; override only what matters. */
export function makeMovie(overrides: Partial<Movie> = {}): Movie {
  const id = overrides.id ?? nextId++
  return {
    id,
    imdb_id: `tt${String(id).padStart(7, '0')}`,
    imdb_link: `https://www.imdb.com/title/tt${String(id).padStart(7, '0')}/`,
    name: `Movie ${id}`,
    personal_rating: 0,
    mood_labels: [],
    comments: '',
    rewatch_count: 0,
    watch_date: '',
    watched_with: [],
    watch_location: 0,
    poster: null,
    genre: 'N/A',
    language: 'N/A',
    country: 'N/A',
    year: 'N/A',
    runtime: 'N/A',
    director: 'N/A',
    actors: 'N/A',
    imdb_rating: 'N/A',
    plot: '',
    ...overrides,
  }
}
