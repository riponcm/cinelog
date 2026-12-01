import { placeholderPoster } from '../lib/placeholder'
import type { Movie, MovieEntry, OmdbDetails } from '../types/movie'

const OMDB_BASE = 'https://www.omdbapi.com/'

/** Shape of the fields we read from an OMDb `?i=` lookup. */
interface OmdbResponse {
  Response: 'True' | 'False'
  Title?: string
  Year?: string
  Runtime?: string
  Genre?: string
  Director?: string
  Actors?: string
  Plot?: string
  Language?: string
  Country?: string
  Poster?: string
  imdbRating?: string
}

export interface OmdbOptions {
  /** Defaults to VITE_OMDB_API_KEY. An empty key switches to demo data. */
  apiKey?: string
  fetchFn?: typeof fetch
}

/** Runtimes used for the hours counter when running without an api key. */
const SAMPLE_RUNTIMES: Record<string, string> = {
  tt0111161: '142 min', tt0068646: '175 min', tt0468569: '152 min',
  tt0109830: '142 min', tt0137523: '139 min', tt0120737: '178 min',
  tt0816692: '169 min', tt0110912: '154 min', tt0167260: '201 min',
  tt1375666: '148 min',
}

const UNKNOWN_NAME = 'Unknown Movie'

function demoDetails(entry: MovieEntry): OmdbDetails {
  const name = entry.name || UNKNOWN_NAME
  return {
    name,
    poster: placeholderPoster(300, 450, name),
    genre: 'Drama, Thriller',
    language: 'English',
    country: 'United States',
    year: '2024',
    runtime: SAMPLE_RUNTIMES[entry.imdb_id] || '120 min',
    director: 'N/A',
    actors: 'N/A',
    imdb_rating: '8.5',
    plot: 'Add your OMDb API key to auto-fetch movie data.',
  }
}

function unknownDetails(entry: MovieEntry): OmdbDetails {
  return {
    name: entry.name || UNKNOWN_NAME,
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
  }
}

function toDetails(entry: MovieEntry, data: OmdbResponse): OmdbDetails {
  return {
    name: entry.name || data.Title || UNKNOWN_NAME,
    poster: data.Poster && data.Poster !== 'N/A' ? data.Poster : null,
    genre: data.Genre || 'N/A',
    language: data.Language || 'N/A',
    country: data.Country || 'N/A',
    year: data.Year || 'N/A',
    runtime: data.Runtime || 'N/A',
    director: data.Director || 'N/A',
    actors: data.Actors || 'N/A',
    imdb_rating: data.imdbRating || 'N/A',
    plot: data.Plot || '',
  }
}

/** Look up a movie on OMDb. Never throws — failures yield 'N/A' values. */
export async function fetchOmdbDetails(
  entry: MovieEntry,
  { apiKey = import.meta.env.VITE_OMDB_API_KEY ?? '', fetchFn = fetch }: OmdbOptions = {},
): Promise<OmdbDetails> {
  if (!apiKey) return demoDetails(entry)

  const params = new URLSearchParams({ apikey: apiKey, i: entry.imdb_id, plot: 'short' })
  try {
    const res = await fetchFn(`${OMDB_BASE}?${params}`)
    const data: OmdbResponse = await res.json()
    return data.Response === 'True' ? toDetails(entry, data) : unknownDetails(entry)
  } catch (err) {
    console.warn(`OMDb fetch failed for ${entry.imdb_id}:`, err)
    return unknownDetails(entry)
  }
}

/** Merge a log entry with its OMDb metadata. */
export async function enrichMovie(entry: MovieEntry, options?: OmdbOptions): Promise<Movie> {
  return { ...entry, ...(await fetchOmdbDetails(entry, options)) }
}
