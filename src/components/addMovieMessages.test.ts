import { describe, expect, it } from 'vitest'
import type { MovieFormField, ValidationError } from '../types/movie'
import { fieldErrorMessage, omdbErrorMessage, submitErrorMessage } from './addMovieMessages'

/** Every (field, error) pair validateMovieInput() can produce. */
const PAIRS: [MovieFormField, ValidationError][] = [
  ['imdb', 'required'],
  ['imdb', 'format'],
  ['imdb', 'duplicate'],
  ['personal_rating', 'not_a_number'],
  ['personal_rating', 'out_of_range'],
  ['personal_rating', 'too_precise'],
  ['watch_date', 'invalid_date'],
  ['watch_date', 'future_date'],
  ['rewatch_count', 'not_an_integer'],
  ['rewatch_count', 'out_of_range'],
  ['comments', 'too_long'],
  ['mood_labels', 'too_many'],
  ['mood_labels', 'item_too_long'],
  ['mood_labels', 'duplicate_item'],
]

describe('fieldErrorMessage', () => {
  it.each(PAIRS)('MSG %s / %s has a readable message', (field, error) => {
    const message = fieldErrorMessage(field, error)
    expect(message).toMatch(/^[A-Z].*\.$/) // a sentence
    expect(message).not.toContain(error) // not the raw code
  })

  it('MSG messages state the actual limits', () => {
    expect(fieldErrorMessage('personal_rating', 'out_of_range')).toBe('Rating must be between 0 and 10.')
    expect(fieldErrorMessage('rewatch_count', 'out_of_range')).toBe('Must be between 0 and 99.')
    expect(fieldErrorMessage('comments', 'too_long')).toBe('Keep notes to 500 characters or fewer.')
    expect(fieldErrorMessage('mood_labels', 'too_many')).toBe('Use at most 5 moods.')
    expect(fieldErrorMessage('mood_labels', 'item_too_long')).toBe('Each mood can be at most 20 characters.')
  })
})

describe('submitErrorMessage', () => {
  it.each([
    [{ ok: false, reason: 'not_found' } as const, "OMDb couldn't find this film."],
    [{ ok: false, reason: 'lookup_failed', message: 'Request limit reached!' } as const, "Couldn't check this film with OMDb: Request limit reached!"],
    [{ ok: false, reason: 'storage' } as const, "Couldn't save. Your browser storage may be full or blocked."],
  ])('MSG %j', (result, message) => {
    expect(submitErrorMessage(result)).toBe(message)
  })
})

describe('omdbErrorMessage', () => {
  it.each([
    ['Invalid API key!', 'OMDb rejected the API key. Check that it is correct and has been activated.'],
    ['Request limit reached!', "OMDb's daily request limit has been reached. Try again tomorrow."],
    ['Failed to fetch', "Couldn't reach OMDb. Check your connection and try again."],
    ['Something unexpected', "Couldn't reach OMDb. Check your connection and try again."],
  ])('MSG OMDb error %j', (error, message) => {
    expect(omdbErrorMessage(error)).toBe(message)
  })
})
