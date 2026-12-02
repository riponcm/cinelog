import { describe, expect, it } from 'vitest'
import { makeMovie } from '../test/factories'
import {
  filterMovies,
  getFilterOptions,
  getRecentlyWatched,
  groupByYear,
  nextId,
  sortMovies,
  withDefaults,
} from './movies'
import type { MovieFilters } from '../types/movie'

const names = (list: { name: string }[]) => list.map((m) => m.name)

describe('withDefaults', () => {
  it('fills every missing personal field with its default', () => {
    expect(withDefaults({ id: 1, imdb_id: 'tt0111161' })).toEqual({
      id: 1,
      imdb_id: 'tt0111161',
      imdb_link: 'https://www.imdb.com/title/tt0111161/',
      personal_rating: 0,
      mood_labels: [],
      comments: '',
      rewatch_count: 0,
      watch_date: '',
      watched_with: [],
      watch_location: 0,
    })
  })

  it('keeps values that are already present', () => {
    const entry = withDefaults({
      id: 2,
      imdb_id: 'tt1',
      imdb_link: 'https://example.com',
      personal_rating: 9.5,
      watch_location: 1,
    })
    expect(entry.imdb_link).toBe('https://example.com')
    expect(entry.personal_rating).toBe(9.5)
    expect(entry.watch_location).toBe(1)
  })
})

describe('sortMovies', () => {
  const a = makeMovie({ name: 'Alpha', imdb_rating: '8.1', personal_rating: 7, year: '1999', watch_date: '2024-05-10' })
  const b = makeMovie({ name: 'bravo', imdb_rating: '9.0', personal_rating: 9, year: '2010', watch_date: '2025-01-22' })
  const c = makeMovie({ name: 'Charlie', imdb_rating: 'N/A', personal_rating: 8, year: 'N/A', watch_date: "Can't remember" })
  const list = [a, b, c]

  it('does not mutate the input array', () => {
    const copy = [...list]
    sortMovies(list, 'name_asc')
    expect(list).toEqual(copy)
  })

  it.each([
    ['recent', ['bravo', 'Alpha', 'Charlie']],
    ['imdb_desc', ['bravo', 'Alpha', 'Charlie']],
    ['imdb_asc', ['Charlie', 'Alpha', 'bravo']],
    ['personal_desc', ['bravo', 'Charlie', 'Alpha']],
    ['personal_asc', ['Alpha', 'Charlie', 'bravo']],
    ['year_desc', ['bravo', 'Alpha', 'Charlie']],
    ['year_asc', ['Charlie', 'Alpha', 'bravo']],
    ['name_asc', ['Alpha', 'bravo', 'Charlie']],
  ] as const)('sorts by %s', (key, expected) => {
    expect(names(sortMovies(list, key))).toEqual(expected)
  })

  it('sorts series year ranges by their start year', () => {
    const series = makeMovie({ name: 'Series', year: '2008–2013' })
    expect(names(sortMovies([a, series, b], 'year_desc'))).toEqual(['bravo', 'Series', 'Alpha'])
  })
})

describe('filterMovies', () => {
  const all: MovieFilters = { search: '', genre: 'all', country: 'all', year: 'all' }
  const heat = makeMovie({
    name: 'Heat',
    genre: 'Action, Crime, Drama',
    country: 'United States',
    year: '1995',
    director: 'Michael Mann',
    actors: 'Al Pacino, Robert De Niro',
    comments: 'Best shootout ever',
    mood_labels: ['Intense'],
    watched_with: ['Saiful'],
  })
  const amelie = makeMovie({
    name: 'Amélie',
    genre: 'Comedy, Romance',
    country: 'France, Germany',
    year: '2001',
  })
  const musical = makeMovie({ name: 'La La Land', genre: 'Comedy, Drama, Musical', year: '2016' })
  const list = [heat, amelie, musical]

  it('returns everything when no filter is active', () => {
    expect(filterMovies(list, all)).toEqual(list)
  })

  it.each([
    ['name', 'heat'],
    ['director', 'michael mann'],
    ['actor', 'DE NIRO'],
    ['comment', 'shootout'],
    ['mood label', 'intense'],
    ['companion', 'saiful'],
  ])('searches by %s (case-insensitive)', (_field, search) => {
    expect(names(filterMovies(list, { ...all, search }))).toEqual(['Heat'])
  })

  it('ignores surrounding whitespace in the search', () => {
    expect(names(filterMovies(list, { ...all, search: '  heat  ' }))).toEqual(['Heat'])
  })

  it('filters by genre', () => {
    expect(names(filterMovies(list, { ...all, genre: 'Drama' }))).toEqual(['Heat', 'La La Land'])
  })

  it('matches whole genre names, not substrings', () => {
    expect(names(filterMovies(list, { ...all, genre: 'Music' }))).toEqual([])
  })

  it('filters by any listed country', () => {
    expect(names(filterMovies(list, { ...all, country: 'Germany' }))).toEqual(['Amélie'])
  })

  it('filters by exact release year', () => {
    expect(names(filterMovies(list, { ...all, year: '2001' }))).toEqual(['Amélie'])
  })

  it('combines filters', () => {
    expect(names(filterMovies(list, { ...all, genre: 'Comedy', year: '2016' }))).toEqual(['La La Land'])
  })
})

describe('getFilterOptions', () => {
  it('collects unique sorted genres, countries and newest-first years', () => {
    const options = getFilterOptions([
      makeMovie({ genre: 'Drama, Crime', country: 'USA, UK', year: '1994' }),
      makeMovie({ genre: 'Action, Drama', country: 'UK', year: '2010' }),
      makeMovie({ genre: 'N/A', country: 'N/A', year: 'N/A' }),
    ])
    expect(options).toEqual({
      genres: ['Action', 'Crime', 'Drama'],
      countries: ['UK', 'USA'],
      years: ['2010', '1994'],
    })
  })
})

describe('groupByYear', () => {
  it('groups by release year, newest first, keeping input order inside a group', () => {
    const groups = groupByYear([
      makeMovie({ name: 'A', year: '2001' }),
      makeMovie({ name: 'B', year: '2010' }),
      makeMovie({ name: 'C', year: '2001' }),
    ])
    expect(groups.map((g) => [g.year, names(g.movies)])).toEqual([
      ['2010', ['B']],
      ['2001', ['A', 'C']],
    ])
  })

  it('puts movies without a year in a trailing "Unknown" group', () => {
    const groups = groupByYear([
      makeMovie({ name: 'A', year: 'N/A' }),
      makeMovie({ name: 'B', year: '1999' }),
    ])
    expect(groups.map((g) => g.year)).toEqual(['1999', 'Unknown'])
  })
})

describe('getRecentlyWatched', () => {
  it('returns the latest watched movies first, limited to 10 by default', () => {
    const list = Array.from({ length: 12 }, (_, i) =>
      makeMovie({ name: `M${i + 1}`, watch_date: `2024-01-${String(i + 1).padStart(2, '0')}` }),
    )
    const recent = getRecentlyWatched(list)
    expect(recent).toHaveLength(10)
    expect(recent[0].name).toBe('M12')
    expect(recent[9].name).toBe('M3')
  })

  it('respects a custom limit', () => {
    expect(getRecentlyWatched([makeMovie(), makeMovie()], 1)).toHaveLength(1)
  })
})

/* ------------------------------------------------------------------
 * nextId — ids must never collide, even after deletions leave gaps.
 * ------------------------------------------------------------------ */
describe('nextId', () => {
  const ids = (...values: number[]) => values.map((id) => withDefaults({ id, imdb_id: `tt${id}` }))

  it.each([
    ['BVA-ID-1', 'empty list', 1, ids()],
    ['BVA-ID-2', 'one entry', 2, ids(1)],
    ['EP-ID-1', 'consecutive ids', 4, ids(1, 2, 3)],
    ['EP-ID-2', 'gap left by a deletion', 6, ids(1, 5)],
    ['EP-ID-3', 'unsorted ids', 8, ids(7, 2, 4)],
  ])('%s %s → %i', (_id, _class, expected, entries) => {
    expect(nextId(entries)).toBe(expected)
  })

  it('never returns an id that is already used', () => {
    const entries = ids(3, 1, 2)
    expect(entries.map((e) => e.id)).not.toContain(nextId(entries))
  })
})
