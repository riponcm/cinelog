import { useEffect, useMemo, useState } from 'react'
import { AmbientBackground } from './components/AmbientBackground'
import { Controls } from './components/Controls'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { Hero } from './components/Hero'
import { LoadingOverlay, type LoadStatus } from './components/LoadingOverlay'
import { MovieList } from './components/MovieList'
import { StatsBar } from './components/StatsBar'
import { useDebouncedValue } from './hooks/useDebouncedValue'
import { filterMovies, getFilterOptions, getRecentlyWatched, sortMovies } from './lib/movies'
import { computeStats, computeWatchTime } from './lib/stats'
import { loadMovies } from './services/movies'
import type { Movie, MovieFilters, SortKey } from './types/movie'

const SEARCH_DEBOUNCE_MS = 250

export default function App() {
  // Temporary state — moves into a useMovies hook in the next commit.
  const [movies, setMovies] = useState<Movie[]>([])
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [error, setError] = useState<string>()
  const [searchInput, setSearchInput] = useState('')
  const [selects, setSelects] = useState<Omit<MovieFilters, 'search'>>({ genre: 'all', country: 'all', year: 'all' })
  const [sort, setSort] = useState<SortKey>('recent')
  const search = useDebouncedValue(searchInput, SEARCH_DEBOUNCE_MS)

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

  const filters = useMemo(() => ({ ...selects, search }), [selects, search])
  const visibleMovies = useMemo(() => sortMovies(filterMovies(movies, filters), sort), [movies, filters, sort])
  const options = useMemo(() => getFilterOptions(movies), [movies])
  const stats = useMemo(() => computeStats(movies), [movies])
  const watchTime = useMemo(() => computeWatchTime(movies), [movies])
  const recentMovies = useMemo(() => getRecentlyWatched(movies), [movies])

  return (
    <>
      <AmbientBackground />
      <Header movieCount={movies.length} watchTime={watchTime} />
      <Hero recentMovies={recentMovies} />
      <Controls
        search={searchInput}
        filters={filters}
        sort={sort}
        options={options}
        onSearchChange={setSearchInput}
        onFilterChange={(change) => setSelects((prev) => ({ ...prev, ...change }))}
        onSortChange={setSort}
      />
      {/* Remount on every filter/sort change so "Show more" collapses and the
          entrance animation replays, exactly like the original re-render. */}
      <MovieList key={JSON.stringify([filters, sort])} movies={visibleMovies} />
      <StatsBar stats={stats} />
      <Footer />
      <LoadingOverlay status={status} error={error} />
    </>
  )
}
