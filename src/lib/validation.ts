import type {
  MovieDraft,
  MovieFormField,
  MovieFormInput,
  ValidationError,
  ValidationResult,
  WatchLocation,
} from '../types/movie'

/** Validation limits — also documented in docs/testing/add-movie.md. */
export const LIMITS = {
  ratingMin: 0,
  ratingMax: 10,
  rewatchMax: 99,
  commentMaxChars: 500,
  moodMaxCount: 5,
  moodMaxChars: 20,
} as const

export const CANT_REMEMBER = "Can't remember"

export interface ValidateOptions {
  /** IMDb ids already in the visitor's list. */
  existingIds: string[]
  /** The current date (injected so tests are deterministic). */
  today: Date
}

/** A field check: the parsed value, or the reason it was rejected. */
type Check<T> = { value: T } | { error: ValidationError }

const IMDB_ID = /^tt\d{7,8}$/
const IMDB_URL = /^(?:https?:\/\/)?(?:www\.|m\.)?imdb\.com\/title\/(tt\d+)/i
const DECIMAL = /^-?\d+(?:\.\d+)?$/
const INTEGER = /^-?\d+$/
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

/** Length in user-perceived characters (an emoji counts as one). */
const charCount = (s: string) => [...s].length

/**
 * The IMDb id in `text` — a bare id (tt0111161) or an IMDb title URL —
 * normalised to lower case, or null when there is none.
 */
export function parseImdbId(text: string): string | null {
  const trimmed = text.trim()
  const id = (IMDB_URL.exec(trimmed)?.[1] ?? trimmed).toLowerCase()
  return IMDB_ID.test(id) ? id : null
}

function checkImdb(raw: string, existingIds: string[]): Check<string> {
  if (!raw.trim()) return { error: 'required' }
  const id = parseImdbId(raw)
  if (!id) return { error: 'format' }
  if (existingIds.includes(id)) return { error: 'duplicate' }
  return { value: id }
}

function checkRating(raw: string): Check<number> {
  const text = raw.trim()
  if (!text) return { value: 0 } // not rated
  if (!DECIMAL.test(text)) return { error: 'not_a_number' }
  const n = Number(text)
  if (n < LIMITS.ratingMin || n > LIMITS.ratingMax) return { error: 'out_of_range' }
  if ((text.split('.')[1] ?? '').length > 1) return { error: 'too_precise' }
  return { value: n }
}

/** Calendar day as a sortable number, e.g. 2025-06-15 → 20250615. */
const dayNumber = (y: number, m: number, d: number) => y * 10000 + m * 100 + d

function checkWatchDate(raw: string, today: Date): Check<string> {
  const text = raw.trim()
  if (!text || text === CANT_REMEMBER) return { value: text }
  const match = ISO_DATE.exec(text)
  if (!match) return { error: 'invalid_date' }
  const [y, m, d] = [+match[1], +match[2], +match[3]]
  // Round-trip through Date to reject days that do not exist (2025-02-30).
  const date = new Date(y, m - 1, d)
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) {
    return { error: 'invalid_date' }
  }
  if (dayNumber(y, m, d) > dayNumber(today.getFullYear(), today.getMonth() + 1, today.getDate())) {
    return { error: 'future_date' }
  }
  return { value: text }
}

function checkRewatch(raw: string): Check<number> {
  const text = raw.trim()
  if (!text) return { value: 0 }
  if (!INTEGER.test(text)) return { error: 'not_an_integer' }
  const n = Number(text)
  if (n < 0 || n > LIMITS.rewatchMax) return { error: 'out_of_range' }
  return { value: n }
}

function checkComments(raw: string): Check<string> {
  const text = raw.trim()
  if (charCount(text) > LIMITS.commentMaxChars) return { error: 'too_long' }
  return { value: text }
}

const cleanList = (items: string[]) => items.map((s) => s.trim()).filter(Boolean)

function checkMoods(raw: string[]): Check<string[]> {
  const labels = cleanList(raw)
  if (labels.length > LIMITS.moodMaxCount) return { error: 'too_many' }
  if (labels.some((l) => charCount(l) > LIMITS.moodMaxChars)) return { error: 'item_too_long' }
  if (new Set(labels.map((l) => l.toLowerCase())).size !== labels.length) return { error: 'duplicate_item' }
  return { value: labels }
}

/**
 * Validate and normalise the "add movie" form.
 * Every field is checked so the UI can show all problems at once.
 */
export function validateMovieInput(input: MovieFormInput, { existingIds, today }: ValidateOptions): ValidationResult {
  const checks = {
    imdb: checkImdb(input.imdb, existingIds),
    personal_rating: checkRating(input.personal_rating),
    watch_date: checkWatchDate(input.watch_date, today),
    rewatch_count: checkRewatch(input.rewatch_count),
    comments: checkComments(input.comments),
    mood_labels: checkMoods(input.mood_labels),
  }

  const errors: Partial<Record<MovieFormField, ValidationError>> = {}
  for (const [field, check] of Object.entries(checks) as [MovieFormField, Check<unknown>][]) {
    if ('error' in check) errors[field] = check.error
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors }

  const value = <T,>(check: Check<T>) => (check as { value: T }).value
  const draft: MovieDraft = {
    imdb_id: value(checks.imdb),
    personal_rating: value(checks.personal_rating),
    watch_date: value(checks.watch_date),
    rewatch_count: value(checks.rewatch_count),
    comments: value(checks.comments),
    mood_labels: value(checks.mood_labels),
    watched_with: cleanList(input.watched_with),
    watch_location: input.watch_location satisfies WatchLocation,
  }
  return { ok: true, value: draft }
}
