import { placeholderPoster } from '../lib/placeholder'
import type { Movie, MovieEntry, OmdbDetails } from '../types/movie'

const OMDB_BASE = 'https://www.omdbapi.com/'

/** Shape of the fields we read from an OMDb `?i=` lookup. */
interface OmdbResponse {
  Response: 'True' | 'False'
  Error?: string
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

/** Shape of an OMDb `?s=` title search. */
interface OmdbSearchResponse {
  Response: 'True' | 'False'
  Error?: string
  Search?: { Title: string; Year: string; imdbID: string; Type: string; Poster: string }[]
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

/** Minimum search length; OMDb rejects shorter queries as "Too many results." */
export const SEARCH_MIN_CHARS = 2

/** OMDb error messages that simply mean "no such title". */
const NOT_FOUND_ERRORS = ['Error getting data.', 'Incorrect IMDb ID.', 'Movie not found!']

/** What we need to know about a movie to describe it. */
type MovieRef = Pick<MovieEntry, 'imdb_id' | 'name'>

function demoDetails(ref: MovieRef): OmdbDetails {
  const name = ref.name || UNKNOWN_NAME
  return {
    name,
    poster: placeholderPoster(300, 450, name),
    genre: 'Drama, Thriller',
    language: 'English',
    country: 'United States',
    year: '2024',
    runtime: SAMPLE_RUNTIMES[ref.imdb_id] || '120 min',
    director: 'N/A',
    actors: 'N/A',
    imdb_rating: '8.5',
    plot: 'Add your OMDb API key to auto-fetch movie data.',
  }
}

function unknownDetails(ref: MovieRef): OmdbDetails {
  return {
    name: ref.name || UNKNOWN_NAME,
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

function toDetails(ref: MovieRef, data: OmdbResponse): OmdbDetails {
  return {
    name: ref.name || data.Title || UNKNOWN_NAME,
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

const defaultKey = () => import.meta.env.VITE_OMDB_API_KEY ?? ''

const errorMessage = (err: unknown) => (err instanceof Error ? err.message : String(err))

export type LookupResult =
  | { status: 'found'; details: OmdbDetails }
  | { status: 'not_found' }
  | { status: 'error'; message: string }

async function lookup(ref: MovieRef, { apiKey = defaultKey(), fetchFn = fetch }: OmdbOptions): Promise<LookupResult> {
  if (!apiKey) return { status: 'found', details: demoDetails(ref) }

  const params = new URLSearchParams({ apikey: apiKey, i: ref.imdb_id, plot: 'short' })
  try {
    const res = await fetchFn(`${OMDB_BASE}?${params}`)
    const data: OmdbResponse = await res.json()
    if (data.Response === 'True') return { status: 'found', details: toDetails(ref, data) }
    if (data.Error && NOT_FOUND_ERRORS.includes(data.Error)) return { status: 'not_found' }
    return { status: 'error', message: data.Error || 'Unknown OMDb error' }
  } catch (err) {
    console.warn(`OMDb fetch failed for ${ref.imdb_id}:`, err)
    return { status: 'error', message: errorMessage(err) }
  }
}

/**
 * Look a movie up by IMDb id, telling "found", "not found" and
 * "could not check" apart (used when adding a movie).
 */
export function lookupOmdb(imdbId: string, options: OmdbOptions = {}): Promise<LookupResult> {
  return lookup({ imdb_id: imdbId }, options)
}

/** Metadata for a saved entry. Never throws — failures yield 'N/A' values. */
export async function fetchOmdbDetails(entry: MovieEntry, options: OmdbOptions = {}): Promise<OmdbDetails> {
  const result = await lookup(entry, options)
  return result.status === 'found' ? result.details : unknownDetails(entry)
}

/** Merge a log entry with its OMDb metadata. */
export async function enrichMovie(entry: MovieEntry, options?: OmdbOptions): Promise<Movie> {
  return { ...entry, ...(await fetchOmdbDetails(entry, options)) }
}

export interface SearchResult {
  imdb_id: string
  title: string
  year: string
  type: 'movie' | 'series'
  poster: string | null
}

export type SearchOutcome =
  | { status: 'ok'; results: SearchResult[] }
  | { status: 'too_short' }
  | { status: 'too_broad' }
  | { status: 'no_api_key' }
  | { status: 'error'; message: string }

const isListed = (type: string): type is SearchResult['type'] => type === 'movie' || type === 'series'

/** Search OMDb by title (movies and series only). */
export async function searchOmdb(
  query: string,
  { apiKey = defaultKey(), fetchFn = fetch }: OmdbOptions = {},
): Promise<SearchOutcome> {
  const text = query.trim()
  if ([...text].length < SEARCH_MIN_CHARS) return { status: 'too_short' }
  if (!apiKey) return { status: 'no_api_key' }

  const params = new URLSearchParams({ apikey: apiKey, s: text })
  try {
    const res = await fetchFn(`${OMDB_BASE}?${params}`)
    const data: OmdbSearchResponse = await res.json()
    if (data.Response === 'True') {
      const results = (data.Search ?? []).flatMap((item) =>
        isListed(item.Type)
          ? [
              {
                imdb_id: item.imdbID,
                title: item.Title,
                year: item.Year,
                type: item.Type,
                poster: item.Poster && item.Poster !== 'N/A' ? item.Poster : null,
              },
            ]
          : [],
      )
      return { status: 'ok', results }
    }
    if (data.Error === 'Movie not found!') return { status: 'ok', results: [] }
    if (data.Error === 'Too many results.') return { status: 'too_broad' }
    return { status: 'error', message: data.Error || 'Unknown OMDb error' }
  } catch (err) {
    console.warn('OMDb search failed:', err)
    return { status: 'error', message: errorMessage(err) }
  }
}
