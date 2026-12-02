import { useState } from 'react'
import { MovieDialog } from './components/MovieDialog'
import { AmbientBackground } from './components/AmbientBackground'
import { Controls } from './components/Controls'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { Hero } from './components/Hero'
import { LoadingOverlay } from './components/LoadingOverlay'
import { MovieList } from './components/MovieList'
import { StatsBar } from './components/StatsBar'
import { useMovieFilters } from './hooks/useMovieFilters'
import { useMovies } from './hooks/useMovies'
import type { Movie } from './types/movie'

export default function App() {
  const { movies, status, error, stats, watchTime, recentMovies, options, addMovie, updateMovie, deleteMovie } = useMovies()
  const { searchInput, setSearch, filters, setFilter, sort, setSort, visibleMovies, listKey } = useMovieFilters(movies)
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<Movie | null>(null)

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
        onSearchChange={setSearch}
        onFilterChange={setFilter}
        onSortChange={setSort}
      />
      <MovieList
        key={listKey}
        movies={visibleMovies}
        collectionEmpty={movies.length === 0}
        onAddClick={() => setAdding(true)}
        onEdit={setEditing}
      />
      <StatsBar stats={stats} />
      <Footer />
      <LoadingOverlay status={status} error={error} />
      {adding && <MovieDialog existingIds={movies.map((m) => m.imdb_id)} onAdd={addMovie} onClose={() => setAdding(false)} />}
      {editing && (
        <MovieDialog
          key={editing.id}
          existingIds={movies.map((m) => m.imdb_id)}
          movie={editing}
          onSave={(input) => updateMovie(editing.id, input)}
          onDelete={() => deleteMovie(editing.id)}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  )
}
