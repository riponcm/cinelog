import { LIMITS } from '../lib/validation'
import type { AddMovieResult } from '../services/addMovie'
import type { DeleteMovieResult, UpdateMovieResult } from '../services/editMovie'
import type { MovieFormField, ValidationError } from '../types/movie'

const MESSAGES: Record<MovieFormField, Partial<Record<ValidationError, string>>> = {
  imdb: {
    required: 'Choose a film first.',
    format: "That doesn't look like an IMDb link or ID.",
    duplicate: 'This film is already in your watchlist.',
  },
  personal_rating: {
    not_a_number: `Enter a number from ${LIMITS.ratingMin} to ${LIMITS.ratingMax}.`,
    out_of_range: `Rating must be between ${LIMITS.ratingMin} and ${LIMITS.ratingMax}.`,
    too_precise: 'Use at most one decimal place.',
  },
  watch_date: {
    invalid_date: 'Enter a real date.',
    future_date: "The date can't be in the future.",
  },
  rewatch_count: {
    not_an_integer: 'Enter a whole number.',
    out_of_range: `Must be between 0 and ${LIMITS.rewatchMax}.`,
  },
  comments: {
    too_long: `Keep notes to ${LIMITS.commentMaxChars} characters or fewer.`,
  },
  mood_labels: {
    too_many: `Use at most ${LIMITS.moodMaxCount} moods.`,
    item_too_long: `Each mood can be at most ${LIMITS.moodMaxChars} characters.`,
    duplicate_item: 'Each mood can only be listed once.',
  },
}

/** The sentence shown under a field for a validation error. */
export function fieldErrorMessage(field: MovieFormField, error: ValidationError): string {
  return MESSAGES[field][error] ?? 'Check this field.'
}

type Failure = Exclude<AddMovieResult | UpdateMovieResult | DeleteMovieResult, { ok: true } | { reason: 'invalid' }>

/** The message shown when saving failed after the form itself was valid. */
export function submitErrorMessage(result: Failure): string {
  switch (result.reason) {
    case 'missing':
      return 'This film is no longer in your watchlist. It may have been removed in another tab.'
    case 'not_found':
      return "OMDb couldn't find this film."
    case 'lookup_failed':
      return `Couldn't check this film with OMDb: ${result.message}`
    case 'storage':
      return "Couldn't save. Your browser storage may be full or blocked."
  }
}

/**
 * Explain an OMDb failure in words the visitor can act on. A bad or inactive
 * key and the daily quota have their own messages; anything else (offline,
 * timeouts, unexpected answers) is treated as a connection problem.
 */
export function omdbErrorMessage(error: string): string {
  switch (error) {
    case 'Invalid API key!':
      return 'OMDb rejected the API key. Check that it is correct and has been activated.'
    case 'Request limit reached!':
      return "OMDb's daily request limit has been reached. Try again tomorrow."
    default:
      return "Couldn't reach OMDb. Check your connection and try again."
  }
}
