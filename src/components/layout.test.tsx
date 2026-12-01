import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { makeMovie } from '../test/factories'
import { Header } from './Header'
import { StatsBar } from './StatsBar'
import { RecentTicker } from './RecentTicker'
import { Filmstrip } from './Filmstrip'
import { Hero } from './Hero'
import { LoadingOverlay } from './LoadingOverlay'
import { Footer } from './Footer'

describe('Header', () => {
  it('shows the FilmLog brand', () => {
    render(<Header movieCount={0} watchTime={{ hours: 0, minutes: 0 }} />)
    expect(screen.getByRole('link', { name: 'FilmLog' })).toBeInTheDocument()
  })

  it('shows the film count and total watch time', () => {
    render(<Header movieCount={22} watchTime={{ hours: 61, minutes: 5 }} />)
    expect(screen.getByText('22')).toBeInTheDocument()
    expect(screen.getByText(/Films Watched/)).toBeInTheDocument()
    expect(screen.getByText('61')).toBeInTheDocument()
    expect(screen.getByText('5')).toBeInTheDocument()
  })
})

describe('StatsBar', () => {
  it('renders every statistic with its label', () => {
    render(
      <StatsBar stats={{ total: 22, avgImdb: '8.6', avgPersonal: '9.1', totalRewatches: 40, genreCount: 12 }} />,
    )
    const pairs = [
      ['22', 'Total Films'],
      ['8.6', 'Avg IMDb'],
      ['9.1', 'Avg My Rating'],
      ['40', 'Total Rewatches'],
      ['12', 'Genres Explored'],
    ]
    for (const [value, label] of pairs) {
      expect(screen.getByText(label).previousElementSibling).toHaveTextContent(value)
    }
  })
})

describe('RecentTicker', () => {
  it('renders each movie twice for the seamless loop, hiding the copy from screen readers', () => {
    const movies = [makeMovie({ name: 'Heat', imdb_rating: '8.3', year: '1995' }), makeMovie({ name: 'Ran' })]
    render(<RecentTicker movies={movies} />)
    expect(screen.getAllByRole('link')).toHaveLength(2)
    expect(screen.getAllByText('Heat')).toHaveLength(2)
    expect(screen.getAllByText('★ 8.3 · 1995')[0]).toBeInTheDocument()
  })

  it('links cards to IMDb in a new tab', () => {
    const movie = makeMovie({ name: 'Heat', imdb_link: 'https://www.imdb.com/title/tt0113277/' })
    render(<RecentTicker movies={[movie]} />)
    const link = screen.getByRole('link', { name: /Heat/ })
    expect(link).toHaveAttribute('href', movie.imdb_link)
    expect(link).toHaveAttribute('target', '_blank')
  })

  it('swaps a broken poster for a placeholder', () => {
    render(<RecentTicker movies={[makeMovie({ name: 'Heat', poster: 'https://broken.example/p.jpg' })]} />)
    const img = screen.getAllByAltText('Heat')[0] as HTMLImageElement
    fireEvent.error(img)
    expect(img.src).toContain('placeholder')
  })
})

describe('Filmstrip', () => {
  const posters = (n: number) =>
    Array.from({ length: n }, (_, i) => makeMovie({ name: `Film ${i + 1}`, poster: `https://img.example/${i + 1}.jpg` }))

  it('shows the poster of each movie, twice for the seamless loop', () => {
    render(<Filmstrip movies={posters(4)} />)
    expect(screen.getAllByAltText('Film 1')).toHaveLength(2)
    expect(screen.getAllByAltText('Film 1')[0]).toHaveAttribute('src', 'https://img.example/1.jpg')
  })

  it('skips movies without a poster', () => {
    render(<Filmstrip movies={[...posters(3), makeMovie({ name: 'No Art', poster: null })]} />)
    expect(screen.queryByAltText('No Art')).not.toBeInTheDocument()
  })

  it('repeats a short reel so it still fills the strip', () => {
    render(<Filmstrip movies={posters(1)} />)
    // at least 3 frames per half of the loop
    expect(screen.getAllByAltText('Film 1')).toHaveLength(6)
  })

  it('shows an empty reel when there are no posters', () => {
    render(<Filmstrip movies={[]} />)
    expect(screen.queryAllByRole('img')).toHaveLength(0)
    expect(screen.getByText('memories on film')).toBeInTheDocument()
  })

  it('hides a frame whose poster fails to load', () => {
    render(<Filmstrip movies={posters(3)} />)
    const img = screen.getAllByAltText('Film 1')[0]
    fireEvent.error(img)
    expect(img.parentElement).not.toBeVisible()
  })
})

describe('Hero', () => {
  it('hides "Recently Added" until something has been logged', () => {
    render(<Hero recentMovies={[]} />)
    expect(screen.queryByText('Recently Added')).not.toBeInTheDocument()
  })

  it('shows "Recently Added" once there are movies', () => {
    render(<Hero recentMovies={[makeMovie({ name: 'Heat' })]} />)
    expect(screen.getByRole('heading', { name: 'Recently Added' })).toBeInTheDocument()
  })

  it('uses generic copy that fits any visitor', () => {
    render(<Hero recentMovies={[]} />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/My Watched\s*Movie List/)
    expect(document.body).not.toHaveTextContent(/Ripon/)
  })

  it('puts the visitor\'s recent posters on the filmstrip', () => {
    render(<Hero recentMovies={[makeMovie({ name: 'Heat', poster: 'https://img.example/heat.jpg' })]} />)
    // ticker: 2 (original + loop copy); filmstrip: 6 (1 poster repeated to 3, doubled)
    expect(screen.getAllByAltText('Heat')).toHaveLength(8)
  })
})

describe('LoadingOverlay', () => {
  afterEach(() => vi.useRealTimers())

  it('shows a spinner while loading', () => {
    render(<LoadingOverlay status="loading" />)
    expect(screen.getByText('Loading your collection...')).toBeVisible()
  })

  it('fades out shortly after loading finishes', () => {
    vi.useFakeTimers()
    const { container, rerender } = render(<LoadingOverlay status="loading" />)
    rerender(<LoadingOverlay status="ready" />)
    expect(container.firstChild).not.toHaveClass('invisible')
    act(() => vi.advanceTimersByTime(600))
    expect(container.firstChild).toHaveClass('invisible')
  })

  it('shows the error message when loading fails', () => {
    render(<LoadingOverlay status="error" error="Network error" />)
    expect(screen.getByText(/Error loading movies/)).toBeInTheDocument()
    expect(screen.getByText('Network error')).toBeInTheDocument()
  })
})

describe('Footer', () => {
  it('shows the FilmLog brand', () => {
    render(<Footer />)
    expect(screen.getByRole('contentinfo')).toHaveTextContent(/^FilmLog/)
  })

  it('credits the original CineLog project', () => {
    render(<Footer />)
    const footer = within(screen.getByRole('contentinfo'))
    expect(footer.getByText(/Based on/)).toHaveTextContent('Based on CineLog by Ripon')
    expect(footer.getByRole('link', { name: 'CineLog' })).toHaveAttribute('href', 'https://github.com/riponcm/cinelog')
  })

  it('links to the FilmLog repository', () => {
    render(<Footer />)
    expect(screen.getByRole('link', { name: /GitHub Repo/ })).toHaveAttribute(
      'href',
      'https://github.com/leafs2/filmlog-tdd',
    )
  })
})
