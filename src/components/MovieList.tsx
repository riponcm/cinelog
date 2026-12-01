import { groupByYear } from '../lib/movies'
import type { Movie } from '../types/movie'
import { FilmIcon } from './icons'
import { YearGroup } from './YearGroup'

export function MovieList({ movies }: { movies: Movie[] }) {
  return (
    <main className="relative z-1 mx-auto min-h-[400px] max-w-[1320px] px-10 pt-10 pb-16 max-tablet:px-6 max-tablet:pt-7 max-tablet:pb-13">
      {movies.length > 0 ? (
        groupByYear(movies).map((g) => <YearGroup key={g.year} year={g.year} movies={g.movies} />)
      ) : (
        <div className="px-5 py-25 text-center text-ink-muted">
          <div className="mb-5 opacity-35">
            <FilmIcon size={56} strokeWidth={1.5} className="mx-auto" />
          </div>
          <p className="text-base">No movies match your search or filters.</p>
        </div>
      )}
    </main>
  )
}
