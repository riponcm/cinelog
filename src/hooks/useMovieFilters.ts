import { useCallback, useMemo, useState } from 'react'
import { filterMovies, sortMovies } from '../lib/movies'
import type { Movie, MovieFilters, SortKey } from '../types/movie'
import { useDebouncedValue } from './useDebouncedValue'

const SEARCH_DEBOUNCE_MS = 250

type SelectFilters = Omit<MovieFilters, 'search'>

const ALL: SelectFilters = { genre: 'all', country: 'all', year: 'all' }

/** Search, select filters and sort order for the movie listing. */
export function useMovieFilters(movies: Movie[]) {
  const [searchInput, setSearch] = useState('')
  const [selects, setSelects] = useState<SelectFilters>(ALL)
  const [sort, setSort] = useState<SortKey>('recent')
  const search = useDebouncedValue(searchInput, SEARCH_DEBOUNCE_MS)

  const setFilter = useCallback((change: Partial<SelectFilters>) => {
    setSelects((prev) => ({ ...prev, ...change }))
  }, [])

  const filters: MovieFilters = useMemo(() => ({ ...selects, search }), [selects, search])
  const visibleMovies = useMemo(() => sortMovies(filterMovies(movies, filters), sort), [movies, filters, sort])

  /**
   * Changes whenever the listing's filters or sort change. Used as the list's
   * React key so it remounts — collapsing "Show more" and replaying the
   * entrance animation, like the original full re-render.
   */
  const listKey = useMemo(() => JSON.stringify([filters, sort]), [filters, sort])

  return { searchInput, setSearch, filters, setFilter, sort, setSort, visibleMovies, listKey }
}
