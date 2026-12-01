import type { Movie } from '../types/movie'
import { isKnown, splitList } from './format'

export interface CollectionStats {
  total: number
  /** One decimal place, or '—' when nothing is rated. */
  avgImdb: string
  avgPersonal: string
  totalRewatches: number
  genreCount: number
}

const average = (values: number[]) =>
  values.length > 0 ? (values.reduce((a, b) => a + b, 0) / values.length).toFixed(1) : '—'

export function computeStats(movies: Movie[]): CollectionStats {
  const imdbRatings = movies.filter((m) => isKnown(m.imdb_rating)).map((m) => parseFloat(m.imdb_rating))
  // A personal rating of 0 means "not rated" and is left out of the average.
  const personalRatings = movies.filter((m) => m.personal_rating).map((m) => m.personal_rating)
  const genres = new Set(movies.flatMap((m) => splitList(m.genre)))

  return {
    total: movies.length,
    avgImdb: average(imdbRatings),
    avgPersonal: average(personalRatings),
    totalRewatches: movies.reduce((sum, m) => sum + m.rewatch_count, 0),
    genreCount: genres.size,
  }
}

/** Total time watched, counting each rewatch as another full viewing. */
export function computeWatchTime(movies: Movie[]): { hours: number; minutes: number } {
  let total = 0
  for (const m of movies) {
    const runtime = parseInt(m.runtime, 10) // "142 min" → 142
    if (!isNaN(runtime)) total += runtime * (m.rewatch_count + 1)
  }
  return { hours: Math.floor(total / 60), minutes: total % 60 }
}
