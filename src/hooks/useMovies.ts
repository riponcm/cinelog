import { useCallback, useEffect, useMemo, useState } from 'react'
import { getFilterOptions, getRecentlyWatched } from '../lib/movies'
import { computeStats, computeWatchTime } from '../lib/stats'
import { addMovie as addMovieService, type AddMovieResult } from '../services/addMovie'
import {
  deleteMovie as deleteMovieService,
  updateMovie as updateMovieService,
  type DeleteMovieResult,
  type UpdateMovieResult,
} from '../services/editMovie'
import { loadMovies } from '../services/movies'
import type { LoadStatus, Movie, MovieFormInput } from '../types/movie'

/**
 * Loads the collection once and derives everything the page shows
 * about it as a whole (stats, watch time, ticker, filter options).
 *
 * `load` is read once on mount; `add`, `update` and `remove` change the saved
 * list. All are injectable for tests.
 */
export function useMovies(
  load: () => Promise<Movie[]> = loadMovies,
  add: (input: MovieFormInput) => Promise<AddMovieResult> = addMovieService,
  update: (id: number, input: MovieFormInput) => Promise<UpdateMovieResult> = updateMovieService,
  remove: (id: number) => Promise<DeleteMovieResult> = deleteMovieService,
) {
  const [loader] = useState(() => load)
  const [adder] = useState(() => add)
  const [updater] = useState(() => update)
  const [remover] = useState(() => remove)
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

  /** Save new details for a film and, if that worked, show them (OMDb details are kept). */
  const updateMovie = useCallback(
    async (id: number, input: MovieFormInput): Promise<UpdateMovieResult> => {
      const result = await updater(id, input)
      if (result.ok) setMovies((current) => current.map((m) => (m.id === id ? { ...m, ...result.entry } : m)))
      return result
    },
    [updater],
  )

  /** Remove a film and, if that worked, take it off the list. */
  const deleteMovie = useCallback(
    async (id: number): Promise<DeleteMovieResult> => {
      const result = await remover(id)
      if (result.ok) setMovies((current) => current.filter((m) => m.id !== id))
      return result
    },
    [remover],
  )

  return { movies, status, error, stats, watchTime, recentMovies, options, addMovie, updateMovie, deleteMovie }
}
