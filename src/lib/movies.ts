import type { Movie, MovieEntry, MovieEntryInput, MovieFilters, SortKey } from '../types/movie'
import { isKnown, splitList, watchDateTime } from './format'

/** Fill missing personal fields with their defaults. */
export function withDefaults(input: MovieEntryInput): MovieEntry {
  return {
    ...input,
    imdb_link: input.imdb_link || `https://www.imdb.com/title/${input.imdb_id}/`,
    personal_rating: input.personal_rating ?? 0,
    mood_labels: input.mood_labels ?? [],
    comments: input.comments ?? '',
    rewatch_count: input.rewatch_count ?? 0,
    watch_date: input.watch_date ?? '',
    watched_with: input.watched_with ?? [],
    watch_location: input.watch_location ?? 0,
  }
}

/** Next free id: one more than the largest, so gaps left by deletions are never reused. */
export function nextId(entries: Pick<MovieEntry, 'id'>[]): number {
  return entries.reduce((max, e) => Math.max(max, e.id), 0) + 1
}

/** Numeric value of an OMDb field; unknown values count as 0. */
const num = (value: string, parse: (s: string) => number) => {
  const n = parse(value)
  return isNaN(n) ? 0 : n
}
const imdbScore = (m: Movie) => num(m.imdb_rating, parseFloat)
/** "2008–2013" → 2008 */
const startYear = (m: Movie) => num(m.year, (s) => parseInt(s, 10))

const comparators: Record<SortKey, (a: Movie, b: Movie) => number> = {
  recent: (a, b) => watchDateTime(b.watch_date) - watchDateTime(a.watch_date),
  imdb_desc: (a, b) => imdbScore(b) - imdbScore(a),
  imdb_asc: (a, b) => imdbScore(a) - imdbScore(b),
  personal_desc: (a, b) => b.personal_rating - a.personal_rating,
  personal_asc: (a, b) => a.personal_rating - b.personal_rating,
  year_desc: (a, b) => startYear(b) - startYear(a),
  year_asc: (a, b) => startYear(a) - startYear(b),
  name_asc: (a, b) => a.name.localeCompare(b.name),
}

/** Return a sorted copy; the input is not mutated. */
export function sortMovies(movies: Movie[], key: SortKey): Movie[] {
  return [...movies].sort(comparators[key])
}

function matchesSearch(m: Movie, search: string): boolean {
  const haystack = [
    m.name,
    m.genre,
    m.director,
    m.actors,
    m.comments,
    m.mood_labels.join(' '),
    m.watched_with.join(' '),
  ]
    .join(' ')
    .toLowerCase()
  return haystack.includes(search)
}

export function filterMovies(movies: Movie[], filters: MovieFilters): Movie[] {
  const search = filters.search.toLowerCase().trim()
  return movies.filter((m) => {
    if (search && !matchesSearch(m, search)) return false
    if (filters.genre !== 'all' && !splitList(m.genre).includes(filters.genre)) return false
    if (filters.country !== 'all' && !splitList(m.country).includes(filters.country)) return false
    if (filters.year !== 'all' && m.year !== filters.year) return false
    return true
  })
}

export interface FilterOptions {
  genres: string[]
  countries: string[]
  years: string[]
}

/** Distinct values for the genre / country / year selects. */
export function getFilterOptions(movies: Movie[]): FilterOptions {
  const genres = new Set<string>()
  const countries = new Set<string>()
  const years = new Set<string>()
  for (const m of movies) {
    splitList(m.genre).forEach((g) => genres.add(g))
    splitList(m.country).forEach((c) => countries.add(c))
    if (isKnown(m.year)) years.add(m.year)
  }
  return {
    genres: [...genres].sort(),
    countries: [...countries].sort(),
    years: [...years].sort((a, b) => parseInt(b, 10) - parseInt(a, 10)),
  }
}

export interface YearGroup {
  year: string
  movies: Movie[]
}

export const UNKNOWN_YEAR = 'Unknown'

/** Group by release year, newest first; movies without a year go last. */
export function groupByYear(movies: Movie[]): YearGroup[] {
  const groups = new Map<string, Movie[]>()
  for (const m of movies) {
    const year = isKnown(m.year) ? m.year : UNKNOWN_YEAR
    const group = groups.get(year)
    if (group) group.push(m)
    else groups.set(year, [m])
  }
  const order = (year: string) => (year === UNKNOWN_YEAR ? -Infinity : parseInt(year, 10) || -1)
  return [...groups.entries()]
    .sort(([a], [b]) => order(b) - order(a))
    .map(([year, list]) => ({ year, movies: list }))
}

/** Most recently watched first (used by the "Recently Added" ticker). */
export function getRecentlyWatched(movies: Movie[], limit = 10): Movie[] {
  return sortMovies(movies, 'recent').slice(0, limit)
}
