import type { ReactNode } from 'react'
import { groupByYear } from '../lib/movies'
import type { Movie } from '../types/movie'
import { FilmIcon } from './icons'
import { YearGroup } from './YearGroup'

function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="px-5 py-25 text-center text-ink-muted">
      <div className="mb-5 opacity-35">
        <FilmIcon size={56} strokeWidth={1.5} className="mx-auto" />
      </div>
      {children}
    </div>
  )
}

interface MovieListProps {
  /** Movies left after search and filters. */
  movies: Movie[]
  /** True when the visitor has not logged any movie at all. */
  collectionEmpty: boolean
}

export function MovieList({ movies, collectionEmpty }: MovieListProps) {
  return (
    <main className="relative z-1 mx-auto min-h-[400px] max-w-[1320px] px-10 pt-10 pb-16 max-tablet:px-6 max-tablet:pt-7 max-tablet:pb-13">
      {movies.length > 0 ? (
        groupByYear(movies).map((g) => <YearGroup key={g.year} year={g.year} movies={g.movies} />)
      ) : collectionEmpty ? (
        <EmptyState>
          <h2 className="mb-2 font-display text-[1.6rem] font-extrabold tracking-[-0.01em] text-ink">
            Your watchlist is empty
          </h2>
          <p className="text-base text-ink-secondary">Films you log will appear here, grouped by release year.</p>
        </EmptyState>
      ) : (
        <EmptyState>
          <p className="text-base">No movies match your search or filters.</p>
        </EmptyState>
      )}
    </main>
  )
}
