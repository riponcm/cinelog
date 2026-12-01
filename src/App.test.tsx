import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { makeMovie } from './test/factories'
import App from './App'

vi.mock('./services/movies', () => ({
  loadMovies: () =>
    Promise.resolve([
      makeMovie({ name: 'Heat', genre: 'Crime, Drama', year: '1995', watch_date: '2024-01-01' }),
      makeMovie({ name: 'Amélie', genre: 'Comedy', year: '2001', watch_date: '2024-05-01' }),
    ]),
}))

const listedTitles = () => screen.queryAllByRole('heading', { level: 3 }).map((h) => h.textContent)

describe('App', () => {
  it('loads the collection and lets the user search and filter it', async () => {
    const user = userEvent.setup()
    render(<App />)

    await waitFor(() => expect(listedTitles()).toEqual(['Amélie', 'Heat']))
    expect(screen.getByText(/Films Watched/)).toHaveTextContent('2 Films Watched')

    await user.selectOptions(screen.getByLabelText('Genre'), 'Crime')
    expect(listedTitles()).toEqual(['Heat'])

    await user.selectOptions(screen.getByLabelText('Genre'), 'all')
    await user.type(screen.getByPlaceholderText('Search movies...'), 'zzz')
    await waitFor(() => expect(screen.getByText('No movies match your search or filters.')).toBeInTheDocument())
  })
})
