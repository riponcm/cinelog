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

/** Raw values from the "add movie" form — every text field is a string. */
export interface MovieFormInput {
  /** IMDb id (tt0111161) or an IMDb title URL. */
  imdb: string
  /** '' means not rated. */
  personal_rating: string
  /** '' | 'YYYY-MM-DD' | "Can't remember" */
  watch_date: string
  /** '' means 0. */
  rewatch_count: string
  comments: string
  mood_labels: string[]
  watched_with: string[]
  watch_location: WatchLocation
}

/** A validated entry, ready to be given an id and saved. */
export type MovieDraft = Omit<MovieEntry, 'id' | 'imdb_link' | 'name'>

export type MovieFormField = Exclude<keyof MovieFormInput, 'watched_with' | 'watch_location'>

/** Why a field was rejected — mapped to a message by the UI. */
export type ValidationError =
  | 'required'
  | 'format'
  | 'duplicate'
  | 'not_a_number'
  | 'out_of_range'
  | 'too_precise'
  | 'not_an_integer'
  | 'invalid_date'
  | 'future_date'
  | 'too_long'
  | 'too_many'
  | 'item_too_long'
  | 'duplicate_item'

export type ValidationResult =
  | { ok: true; value: MovieDraft }
  | { ok: false; errors: Partial<Record<MovieFormField, ValidationError>> }
