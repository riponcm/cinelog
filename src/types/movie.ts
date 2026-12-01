/** 0 = Home, 1 = Cinema */
export type WatchLocation = 0 | 1

/** A personal log entry as saved in the browser's localStorage. */
export interface MovieEntry {
  id: number
  imdb_id: string
  /** Optional override; falls back to the OMDb title. */
  name?: string
  imdb_link: string
  personal_rating: number
  mood_labels: string[]
  comments: string
  rewatch_count: number
  /** ISO date (YYYY-MM-DD) or free text such as "Can't remember". */
  watch_date: string
  /** Names of companions; `[0]` means watched alone. */
  watched_with: (string | number)[]
  watch_location: WatchLocation
}

/** Raw entry as it may appear in JSON — only the ids are required. */
export type MovieEntryInput = Pick<MovieEntry, 'id' | 'imdb_id'> & Partial<MovieEntry>

/** Metadata fetched from OMDb. Unknown values are the string 'N/A'. */
export interface OmdbDetails {
  name: string
  poster: string | null
  genre: string
  language: string
  country: string
  year: string
  runtime: string
  director: string
  actors: string
  imdb_rating: string
  plot: string
}

/** A log entry merged with its OMDb metadata — what the UI renders. */
export type Movie = MovieEntry & OmdbDetails

export type SortKey =
  | 'recent'
  | 'imdb_desc'
  | 'imdb_asc'
  | 'personal_desc'
  | 'personal_asc'
  | 'year_desc'
  | 'year_asc'
  | 'name_asc'

/** 'all' disables a select filter. */
export interface MovieFilters {
  search: string
  genre: string
  country: string
  year: string
}

export type LoadStatus = 'loading' | 'ready' | 'error'
