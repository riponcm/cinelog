import { useEffect, useMemo, useState } from 'react'
import { AmbientBackground } from './components/AmbientBackground'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { Hero } from './components/Hero'
import { LoadingOverlay, type LoadStatus } from './components/LoadingOverlay'
import { StatsBar } from './components/StatsBar'
import { getRecentlyWatched } from './lib/movies'
import { computeStats, computeWatchTime } from './lib/stats'
import { loadMovies } from './services/movies'
import type { Movie } from './types/movie'

export default function App() {
  // Temporary data loading — moves into a useMovies hook later in the refactor.
  const [movies, setMovies] = useState<Movie[]>([])
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [error, setError] = useState<string>()

  useEffect(() => {
    let cancelled = false
    loadMovies()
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
  }, [])

  const stats = useMemo(() => computeStats(movies), [movies])
  const watchTime = useMemo(() => computeWatchTime(movies), [movies])
  const recentMovies = useMemo(() => getRecentlyWatched(movies), [movies])

  return (
    <>
      <AmbientBackground />
      <Header movieCount={movies.length} watchTime={watchTime} />
      <Hero recentMovies={recentMovies} />
      {/* Controls + movie listing are migrated in the next commit. */}
      <StatsBar stats={stats} />
      <Footer />
      <LoadingOverlay status={status} error={error} />
    </>
  )
}
