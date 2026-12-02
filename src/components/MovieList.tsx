import type { ReactNode } from 'react'
import { groupByYear } from '../lib/movies'
import type { Movie } from '../types/movie'
import { FilmIcon, PlusIcon } from './icons'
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
  onAddClick: () => void
  onEdit: (movie: Movie) => void
}

export function MovieList({ movies, collectionEmpty, onAddClick, onEdit }: MovieListProps) {
  return (
    <main className="relative z-1 mx-auto min-h-[400px] max-w-[1320px] px-10 pt-10 pb-16 max-tablet:px-6 max-tablet:pt-7 max-tablet:pb-13">
      <div className="mb-8 flex items-center justify-between gap-4">
        <h2 className="flex items-center gap-3 text-[0.68rem] font-bold tracking-[0.2em] text-ink-muted uppercase">Watchlist</h2>
        <button
          type="button"
          onClick={onAddClick}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[rgba(196,148,58,0.45)] bg-[rgba(196,148,58,0.1)] px-4.5 py-2 text-[0.8rem] font-bold text-gold transition-all hover:-translate-y-px hover:border-[rgba(196,148,58,0.7)] hover:bg-[rgba(196,148,58,0.16)] hover:shadow-[0_4px_18px_rgba(196,148,58,0.12)]"
        >
          <PlusIcon />
          Add film
        </button>
      </div>
      {movies.length > 0 ? (
        groupByYear(movies).map((g) => <YearGroup key={g.year} year={g.year} movies={g.movies} onEdit={onEdit} />)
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
