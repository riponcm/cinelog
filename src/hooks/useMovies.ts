import { useCallback, useEffect, useMemo, useState } from 'react'
import { getFilterOptions, getRecentlyWatched } from '../lib/movies'
import { computeStats, computeWatchTime } from '../lib/stats'
import { addMovie as addMovieService, type AddMovieResult } from '../services/addMovie'
import { loadMovies } from '../services/movies'
import type { LoadStatus, Movie, MovieFormInput } from '../types/movie'

/**
 * Loads the collection once and derives everything the page shows
 * about it as a whole (stats, watch time, ticker, filter options).
 *
 * `load` is read once on mount; `add` saves a new movie. Both are
 * injectable for tests.
 */
export function useMovies(
  load: () => Promise<Movie[]> = loadMovies,
  add: (input: MovieFormInput) => Promise<AddMovieResult> = addMovieService,
) {
  const [loader] = useState(() => load)
  const [adder] = useState(() => add)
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

  /** Save a new movie and, if that worked, show it in the list. */
  const addMovie = useCallback(
    async (input: MovieFormInput): Promise<AddMovieResult> => {
      const result = await adder(input)
      if (result.ok) setMovies((current) => [...current, result.movie])
      return result
    },
    [adder],
  )

  return { movies, status, error, stats, watchTime, recentMovies, options, addMovie }
}
