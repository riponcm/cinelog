import { useEffect, useMemo, useState } from 'react'
import { getFilterOptions, getRecentlyWatched } from '../lib/movies'
import { computeStats, computeWatchTime } from '../lib/stats'
import { loadMovies } from '../services/movies'
import type { LoadStatus, Movie } from '../types/movie'

/**
 * Loads the collection once and derives everything the page shows
 * about it as a whole (stats, watch time, ticker, filter options).
 *
 * `load` is read once on mount (injectable for tests).
 */
export function useMovies(load: () => Promise<Movie[]> = loadMovies) {
  const [loader] = useState(() => load)
  const [movies, setMovies] = useState<Movie[]>([])
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [error, setError] = useState<string>()

  useEffect(() => {
    let cancelled = false
    loader()
      .then((loaded) => {
        if (cancelled) return
        setMovies(loaded)
        setStatus('ready')
      })
      .catch((err: Error) => {
        console.error('Failed to initialize:', err)
        if (cancelled) return
        setError(err.message)
        setStatus('error')
      })
    return () => {
      cancelled = true
    }
  }, [loader])

  const stats = useMemo(() => computeStats(movies), [movies])
  const watchTime = useMemo(() => computeWatchTime(movies), [movies])
  const recentMovies = useMemo(() => getRecentlyWatched(movies), [movies])
  const options = useMemo(() => getFilterOptions(movies), [movies])

  return { movies, status, error, stats, watchTime, recentMovies, options }
}
