/**
 * Tests for validateMovieInput() — designed with
 *   - Equivalence Partitioning (EP): one representative value per input class
 *   - Boundary Value Analysis (BVA): values on and just outside every limit
 *
 * Every case has an id (EP-RATING-3, BVA-RATING-1, …) that matches the tables
 * in docs/testing/add-movie.md.
 */
import { describe, expect, it } from 'vitest'
import type { MovieFormField, MovieFormInput } from '../types/movie'
import { validateMovieInput } from './validation'

/** "Today" for every test: 15 June 2025 (local time). */
const TODAY = new Date(2025, 5, 15)
const EXISTING = ['tt0111161']

/** A form that passes every rule; each test changes one field. */
function validInput(overrides: Partial<MovieFormInput> = {}): MovieFormInput {
  return {
    imdb: 'tt0468569',
    personal_rating: '8.5',
    watch_date: '2025-01-10',
    rewatch_count: '1',
    comments: 'Great film.',
    mood_labels: ['Dark'],
    watched_with: ['Nabil'],
    watch_location: 0,
    ...overrides,
  }
}

const validate = (overrides: Partial<MovieFormInput>) =>
  validateMovieInput(validInput(overrides), { existingIds: EXISTING, today: TODAY })

/** The error code for one field, or undefined when that field is valid. */
function errorFor(field: MovieFormField, overrides: Partial<MovieFormInput>) {
  const result = validate(overrides)
  return result.ok ? undefined : result.errors[field]
}

/** The normalised value of a valid form. */
function valueOf(overrides: Partial<MovieFormInput>) {
  const result = validate(overrides)
  if (!result.ok) throw new Error(`expected valid input, got ${JSON.stringify(result.errors)}`)
  return result.value
}

const chars = (n: number) => 'a'.repeat(n)

describe('validateMovieInput — whole form', () => {
  it('accepts a fully valid form', () => {
    expect(validate({}).ok).toBe(true)
  })

  it('reports every invalid field at once', () => {
    const result = validate({ imdb: '', personal_rating: '11', rewatch_count: '-1' })
    expect(result).toEqual({
      ok: false,
      errors: { imdb: 'required', personal_rating: 'out_of_range', rewatch_count: 'out_of_range' },
    })
  })

  it('returns the normalised entry', () => {
    expect(
      valueOf({
        imdb: ' https://www.imdb.com/title/tt0468569/?ref_=nv ',
        personal_rating: ' 9 ',
        rewatch_count: '',
        comments: '  Loved it  ',
        mood_labels: [' Dark ', '', 'Epic'],
        watched_with: [' Nabil ', ''],
        watch_location: 1,
      }),
    ).toEqual({
      imdb_id: 'tt0468569',
      personal_rating: 9,
      watch_date: '2025-01-10',
      rewatch_count: 0,
      comments: 'Loved it',
      mood_labels: ['Dark', 'Epic'],
      watched_with: ['Nabil'],
      watch_location: 1,
    })
  })
})

describe('IMDb id / URL', () => {
  describe('equivalence classes', () => {
    it.each([
      ['EP-IMDB-1', 'valid id', 'tt0468569', 'tt0468569'],
      ['EP-IMDB-2', 'desktop URL', 'https://www.imdb.com/title/tt0468569/', 'tt0468569'],
      ['EP-IMDB-3', 'URL with query string', 'https://www.imdb.com/title/tt0468569/?ref_=fn_al_tt_1', 'tt0468569'],
      ['EP-IMDB-4', 'mobile URL', 'https://m.imdb.com/title/tt0468569/', 'tt0468569'],
      ['EP-IMDB-5', 'URL without protocol', 'imdb.com/title/tt0468569', 'tt0468569'],
      ['EP-IMDB-6', 'upper-case id', 'TT0468569', 'tt0468569'],
      ['EP-IMDB-7', 'surrounding spaces', '  tt0468569  ', 'tt0468569'],
    ])('%s %s → accepted as %s', (_id, _class, imdb, expected) => {
      expect(valueOf({ imdb }).imdb_id).toBe(expected)
    })

    it.each([
      ['EP-IMDB-8', 'empty', '', 'required'],
      ['EP-IMDB-9', 'only spaces', '   ', 'required'],
      ['EP-IMDB-10', 'wrong prefix', 'nm0000138', 'format'],
      ['EP-IMDB-11', 'non-digits', 'tt04685a9', 'format'],
      ['EP-IMDB-12', 'a title instead of an id', 'The Dark Knight', 'format'],
      ['EP-IMDB-13', 'URL of another site', 'https://www.themoviedb.org/movie/155', 'format'],
      ['EP-IMDB-14', 'already in the list', 'tt0111161', 'duplicate'],
      ['EP-IMDB-15', 'already in the list, as a URL', 'https://www.imdb.com/title/tt0111161/', 'duplicate'],
    ])('%s %s → %s', (_id, _class, imdb, error) => {
      expect(errorFor('imdb', { imdb })).toBe(error)
    })
  })

  describe('boundary values — number of digits after "tt" (valid: 7–8)', () => {
    it.each([
      ['BVA-IMDB-1', 6, 'format'],
      ['BVA-IMDB-2', 7, undefined],
      ['BVA-IMDB-3', 8, undefined],
      ['BVA-IMDB-4', 9, 'format'],
    ])('%s %i digits → %s', (_id, digits, error) => {
      expect(errorFor('imdb', { imdb: `tt${'1'.repeat(digits)}` })).toBe(error)
    })
  })
})

describe('personal rating', () => {
  describe('equivalence classes', () => {
    it.each([
      ['EP-RATING-1', 'whole number', '8', 8],
      ['EP-RATING-2', 'one decimal', '7.5', 7.5],
      ['EP-RATING-3', 'blank = not rated', '', 0],
      ['EP-RATING-4', 'surrounding spaces', ' 6 ', 6],
    ])('%s %s %j → %d', (_id, _class, personal_rating, expected) => {
      expect(valueOf({ personal_rating }).personal_rating).toBe(expected)
    })

    it.each([
      ['EP-RATING-5', 'text', 'great', 'not_a_number'],
      ['EP-RATING-6', 'scientific notation', '1e1', 'not_a_number'],
      ['EP-RATING-7', 'two decimals', '7.25', 'too_precise'],
      ['EP-RATING-8', 'negative', '-3', 'out_of_range'],
      ['EP-RATING-9', 'above maximum', '42', 'out_of_range'],
    ])('%s %s %j → %s', (_id, _class, personal_rating, error) => {
      expect(errorFor('personal_rating', { personal_rating })).toBe(error)
    })
  })

  describe('boundary values — range 0 to 10, step 0.1', () => {
    it.each([
      ['BVA-RATING-1', '-0.1', 'out_of_range'],
      ['BVA-RATING-2', '0', undefined],
      ['BVA-RATING-3', '0.1', undefined],
      ['BVA-RATING-4', '9.9', undefined],
      ['BVA-RATING-5', '10', undefined],
      ['BVA-RATING-6', '10.1', 'out_of_range'],
    ])('%s %s → %s', (_id, personal_rating, error) => {
      expect(errorFor('personal_rating', { personal_rating })).toBe(error)
    })
  })
})

describe('watch date', () => {
  describe('equivalence classes', () => {
    it.each([
      ['EP-DATE-1', 'past date', '2024-12-25'],
      ['EP-DATE-2', 'blank', ''],
      ['EP-DATE-3', '"Can\'t remember"', "Can't remember"],
    ])('%s %s → accepted', (_id, _class, watch_date) => {
      expect(valueOf({ watch_date }).watch_date).toBe(watch_date)
    })

    it.each([
      ['EP-DATE-4', 'day that does not exist', '2025-02-30', 'invalid_date'],
      ['EP-DATE-5', 'month 13', '2025-13-01', 'invalid_date'],
      ['EP-DATE-6', 'wrong format', '10/01/2025', 'invalid_date'],
      ['EP-DATE-7', 'free text', 'last summer', 'invalid_date'],
      ['EP-DATE-8', 'future date', '2030-01-01', 'future_date'],
    ])('%s %s %j → %s', (_id, _class, watch_date, error) => {
      expect(errorFor('watch_date', { watch_date })).toBe(error)
    })
  })

  describe('boundary values — must not be after today (2025-06-15)', () => {
    it.each([
      ['BVA-DATE-1', '2025-06-14', 'yesterday', undefined],
      ['BVA-DATE-2', '2025-06-15', 'today', undefined],
      ['BVA-DATE-3', '2025-06-16', 'tomorrow', 'future_date'],
      ['BVA-DATE-4', '2024-02-29', 'leap day (exists)', undefined],
      ['BVA-DATE-5', '2025-02-29', 'leap day (does not exist)', 'invalid_date'],
    ])('%s %s (%s) → %s', (_id, watch_date, _label, error) => {
      expect(errorFor('watch_date', { watch_date })).toBe(error)
    })
  })
})

describe('rewatch count', () => {
  describe('equivalence classes', () => {
    it.each([
      ['EP-REWATCH-1', 'whole number', '3', 3],
      ['EP-REWATCH-2', 'blank = 0', '', 0],
    ])('%s %s %j → %d', (_id, _class, rewatch_count, expected) => {
      expect(valueOf({ rewatch_count }).rewatch_count).toBe(expected)
    })

    it.each([
      ['EP-REWATCH-3', 'decimal', '1.5', 'not_an_integer'],
      ['EP-REWATCH-4', 'text', 'twice', 'not_an_integer'],
      ['EP-REWATCH-5', 'negative', '-4', 'out_of_range'],
    ])('%s %s %j → %s', (_id, _class, rewatch_count, error) => {
      expect(errorFor('rewatch_count', { rewatch_count })).toBe(error)
    })
  })

  describe('boundary values — range 0 to 99', () => {
    it.each([
      ['BVA-REWATCH-1', '-1', 'out_of_range'],
      ['BVA-REWATCH-2', '0', undefined],
      ['BVA-REWATCH-3', '1', undefined],
      ['BVA-REWATCH-4', '99', undefined],
      ['BVA-REWATCH-5', '100', 'out_of_range'],
    ])('%s %s → %s', (_id, rewatch_count, error) => {
      expect(errorFor('rewatch_count', { rewatch_count })).toBe(error)
    })
  })
})

describe('comments', () => {
  describe('equivalence classes', () => {
    it.each([
      ['EP-COMMENT-1', 'empty', ''],
      ['EP-COMMENT-2', 'normal text', 'A masterpiece.'],
      ['EP-COMMENT-3', 'non-Latin text', '非常好看的電影'],
    ])('%s %s → accepted', (_id, _class, comments) => {
      expect(valueOf({ comments }).comments).toBe(comments)
    })

    it('EP-COMMENT-4 too long → too_long', () => {
      expect(errorFor('comments', { comments: chars(800) })).toBe('too_long')
    })
  })

  describe('boundary values — at most 500 characters', () => {
    it.each([
      ['BVA-COMMENT-1', 499, undefined],
      ['BVA-COMMENT-2', 500, undefined],
      ['BVA-COMMENT-3', 501, 'too_long'],
    ])('%s %i characters → %s', (_id, length, error) => {
      expect(errorFor('comments', { comments: chars(length) })).toBe(error)
    })

    it('BVA-COMMENT-4 counts an emoji as one character (500 emoji are allowed)', () => {
      expect(errorFor('comments', { comments: '🎬'.repeat(500) })).toBeUndefined()
    })

    it('BVA-COMMENT-5 ignores surrounding spaces when counting', () => {
      expect(errorFor('comments', { comments: `  ${chars(500)}  ` })).toBeUndefined()
    })
  })
})

describe('mood labels', () => {
  describe('equivalence classes', () => {
    it.each([
      ['EP-MOOD-1', 'none', [], []],
      ['EP-MOOD-2', 'a few labels', ['Dark', 'Epic'], ['Dark', 'Epic']],
      ['EP-MOOD-3', 'blank entries are dropped', ['Dark', '  ', ''], ['Dark']],
    ])('%s %s → %j', (_id, _class, mood_labels, expected) => {
      expect(valueOf({ mood_labels }).mood_labels).toEqual(expected)
    })

    it.each([
      ['EP-MOOD-4', 'same label twice', ['Dark', 'Dark'], 'duplicate_item'],
      ['EP-MOOD-5', 'same label, different case', ['Dark', 'dark'], 'duplicate_item'],
    ])('%s %s → %s', (_id, _class, mood_labels, error) => {
      expect(errorFor('mood_labels', { mood_labels })).toBe(error)
    })
  })

  describe('boundary values — at most 5 labels, each at most 20 characters', () => {
    const labels = (n: number) => Array.from({ length: n }, (_, i) => `Mood ${i + 1}`)

    it.each([
      ['BVA-MOOD-1', 5, undefined],
      ['BVA-MOOD-2', 6, 'too_many'],
    ])('%s %i labels → %s', (_id, count, error) => {
      expect(errorFor('mood_labels', { mood_labels: labels(count) })).toBe(error)
    })

    it.each([
      ['BVA-MOOD-3', 20, undefined],
      ['BVA-MOOD-4', 21, 'item_too_long'],
    ])('%s a %i-character label → %s', (_id, length, error) => {
      expect(errorFor('mood_labels', { mood_labels: [chars(length)] })).toBe(error)
    })
  })
})

describe('other fields', () => {
  it('trims companion names and drops blanks', () => {
    expect(valueOf({ watched_with: [' Nabil ', '', 'Saiful'] }).watched_with).toEqual(['Nabil', 'Saiful'])
  })

  it('keeps the watch location', () => {
    expect(valueOf({ watch_location: 1 }).watch_location).toBe(1)
  })
})
