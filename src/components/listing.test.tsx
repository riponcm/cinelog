import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { makeMovie } from '../test/factories'
import { Controls } from './Controls'
import { MovieCard } from './MovieCard'
import { MovieList } from './MovieList'
import { YearGroup } from './YearGroup'
import type { MovieFilters } from '../types/movie'

const noFilters: MovieFilters = { search: '', genre: 'all', country: 'all', year: 'all' }
const options = { genres: ['Crime', 'Drama'], countries: ['France'], years: ['2001', '1995'] }

describe('Controls', () => {
  function setup() {
    const props = {
      search: '',
      filters: noFilters,
      sort: 'recent' as const,
      options,
      onSearchChange: vi.fn(),
      onFilterChange: vi.fn(),
      onSortChange: vi.fn(),
    }
    render(<Controls {...props} />)
    return props
  }

  it('lists every sort option', () => {
    setup()
    const sort = screen.getByLabelText('Sort')
    expect(within(sort).getAllByRole('option').map((o) => o.textContent)).toEqual([
      'Recently Watched',
      'IMDb Rating ↓',
      'IMDb Rating ↑',
      'My Rating ↓',
      'My Rating ↑',
      'Year ↓',
      'Year ↑',
      'Name A–Z',
    ])
  })

  it('offers "All" plus the collected values in each filter', () => {
    setup()
    const values = (label: string) =>
      within(screen.getByLabelText(label)).getAllByRole('option').map((o) => o.textContent)
    expect(values('Genre')).toEqual(['All Genres', 'Crime', 'Drama'])
    expect(values('Country')).toEqual(['All Countries', 'France'])
    expect(values('Year')).toEqual(['All Years', '2001', '1995'])
  })

  it('reports changes', async () => {
    const user = userEvent.setup()
    const props = setup()
    await user.type(screen.getByPlaceholderText('Search movies...'), 'h')
    expect(props.onSearchChange).toHaveBeenCalledWith('h')
    await user.selectOptions(screen.getByLabelText('Genre'), 'Drama')
    expect(props.onFilterChange).toHaveBeenCalledWith({ genre: 'Drama' })
    await user.selectOptions(screen.getByLabelText('Sort'), 'name_asc')
    expect(props.onSortChange).toHaveBeenCalledWith('name_asc')
  })
})

describe('MovieCard', () => {
  const movie = makeMovie({
    name: 'Heat',
    imdb_link: 'https://www.imdb.com/title/tt0113277/',
    imdb_rating: '8.3',
    personal_rating: 9.1,
    genre: 'Action, Crime, Drama, Thriller',
    country: 'United States, UK',
    language: 'English, Spanish',
    runtime: '170 min',
    mood_labels: ['Intense', 'Dark'],
    watch_date: '2024-12-15',
    rewatch_count: 2,
    watched_with: ['Saiful', 'Nabil'],
    watch_location: 1,
    comments: 'Best shootout ever',
  })

  it('opens the editor when its title is clicked (no longer jumps to IMDb)', async () => {
    const onEdit = vi.fn()
    render(<MovieCard movie={movie} index={0} onEdit={onEdit} />)
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Heat' }))
    expect(onEdit).toHaveBeenCalledTimes(1)
  })

  it('shows title, both ratings, chips, moods, meta and comment', () => {
    render(<MovieCard movie={movie} index={0} onEdit={() => {}} />)
    expect(screen.getByRole('heading', { name: 'Heat' })).toBeInTheDocument()
    expect(screen.getByTitle('IMDb rating')).toHaveTextContent('8.3')
    expect(screen.getByText('Me 9.1')).toBeInTheDocument()
    // at most 3 genres, first country and language only
    for (const chip of ['Action', 'Crime', 'Drama', 'United States', 'English', '170 min']) {
      expect(screen.getByText(chip)).toBeInTheDocument()
    }
    expect(screen.queryByText('Thriller')).not.toBeInTheDocument()
    expect(screen.queryByText('UK')).not.toBeInTheDocument()
    expect(screen.getByText('Intense')).toBeInTheDocument()
    expect(screen.getByText('Dec 15, 2024')).toBeInTheDocument()
    expect(screen.getByText('2x')).toBeInTheDocument()
    expect(screen.getByText('Saiful, Nabil')).toBeInTheDocument()
    expect(screen.getByText('Cinema')).toBeInTheDocument()
    expect(screen.getByText('"Best shootout ever"')).toBeInTheDocument()
  })

  it('shows "Alone" and "Home" for solo home viewings', () => {
    render(<MovieCard movie={{ ...movie, watched_with: [0], watch_location: 0 }} index={0} onEdit={() => {}} />)
    expect(screen.getByText('Alone')).toBeInTheDocument()
    expect(screen.getByText('Home')).toBeInTheDocument()
  })

  it('omits empty sections', () => {
    render(<MovieCard movie={makeMovie({ name: 'Bare' })} index={0} onEdit={() => {}} />)
    expect(screen.queryByText('Home')).not.toBeInTheDocument()
    expect(screen.queryByText(/"/)).not.toBeInTheDocument()
  })

  it('renders user text as text, not HTML', () => {
    render(<MovieCard movie={makeMovie({ name: '<b>Bold</b>' })} index={0} onEdit={() => {}} />)
    expect(screen.getByRole('heading', { name: '<b>Bold</b>' })).toBeInTheDocument()
  })
})

describe('YearGroup', () => {
  const movies = Array.from({ length: 6 }, (_, i) => makeMovie({ name: `Film ${i + 1}`, year: '2001' }))

  it('shows the year, the count and the first 4 films', () => {
    render(<YearGroup year="2001" movies={movies} onEdit={() => {}} />)
    expect(screen.getByText('2001')).toBeInTheDocument()
    expect(screen.getByText('6 films')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Film 4' })).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Film 5', hidden: true })).not.toBeVisible()
  })

  it('toggles the remaining films', async () => {
    const user = userEvent.setup()
    render(<YearGroup year="2001" movies={movies} onEdit={() => {}} />)
    await user.click(screen.getByRole('button', { name: 'Show 2 more films' }))
    expect(screen.getByRole('heading', { name: 'Film 6' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Show less' }))
    expect(screen.getByRole('heading', { name: 'Film 6', hidden: true })).not.toBeVisible()
  })

  it('uses singular wording for one film', () => {
    render(<YearGroup year="2001" movies={movies.slice(0, 5)} onEdit={() => {}} />)
    expect(screen.getByRole('button', { name: 'Show 1 more film' })).toBeInTheDocument()
    render(<YearGroup year="1990" movies={movies.slice(0, 1)} onEdit={() => {}} />)
    expect(screen.getByText('1 film')).toBeInTheDocument()
  })

  it('has no toggle when everything fits', () => {
    render(<YearGroup year="2001" movies={movies.slice(0, 4)} onEdit={() => {}} />)
    expect(screen.queryByRole('button', { name: /^Show/ })).not.toBeInTheDocument()
  })
})

describe('MovieList', () => {
  it('renders one group per release year, newest first', () => {
    render(
      <MovieList
        movies={[makeMovie({ name: 'Old', year: '1995' }), makeMovie({ name: 'New', year: '2010' })]}
        collectionEmpty={false}
        onAddClick={() => {}}
        onEdit={() => {}}
      />,
    )
    const years = screen.getAllByText(/^\d{4}$/).map((el) => el.textContent)
    expect(years).toEqual(['2010', '1995'])
  })

  it('says nothing matches when filters hide every movie', () => {
    render(<MovieList movies={[]} collectionEmpty={false} onAddClick={() => {}} onEdit={() => {}} />)
    expect(screen.getByText('No movies match your search or filters.')).toBeInTheDocument()
    expect(screen.queryByText('Your watchlist is empty')).not.toBeInTheDocument()
  })

  it('welcomes a visitor who has not logged anything yet', () => {
    render(<MovieList movies={[]} collectionEmpty onAddClick={() => {}} onEdit={() => {}} />)
    expect(screen.getByRole('heading', { name: 'Your watchlist is empty' })).toBeInTheDocument()
    expect(screen.getByText(/films you log will appear here/i)).toBeInTheDocument()
    expect(screen.queryByText('No movies match your search or filters.')).not.toBeInTheDocument()
  })
})

describe('MovieList add button', () => {
  it('sits in the list header and reports clicks', async () => {
    const onAddClick = vi.fn()
    render(<MovieList movies={[]} collectionEmpty onAddClick={onAddClick} onEdit={() => {}} />)
    await userEvent.click(screen.getByRole('button', { name: 'Add film' }))
    expect(onAddClick).toHaveBeenCalledTimes(1)
  })
})

describe('MovieCard poster', () => {
  it('falls back to a placeholder when the poster fails', () => {
    render(<MovieCard movie={makeMovie({ name: 'X', poster: 'https://broken.example/p.jpg' })} index={0} onEdit={() => {}} />)
    const img = screen.getByAltText('X') as HTMLImageElement
    fireEvent.error(img)
    expect(img.src).toContain('placeholder')
  })
})
