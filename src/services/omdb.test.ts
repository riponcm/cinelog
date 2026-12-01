import { describe, expect, it, vi } from 'vitest'
import { withDefaults } from '../lib/movies'
import { enrichMovie, fetchOmdbDetails } from './omdb'

const entry = withDefaults({ id: 1, imdb_id: 'tt0111161' })

const okResponse = {
  Response: 'True',
  Title: 'The Shawshank Redemption',
  Year: '1994',
  Runtime: '142 min',
  Genre: 'Drama',
  Director: 'Frank Darabont',
  Actors: 'Tim Robbins, Morgan Freeman',
  Plot: 'Two imprisoned men bond.',
  Language: 'English',
  Country: 'United States',
  Poster: 'https://img.example/poster.jpg',
  imdbRating: '9.3',
}

const mockFetch = (body: unknown) =>
  vi.fn().mockResolvedValue({ json: () => Promise.resolve(body) }) as unknown as typeof fetch

describe('fetchOmdbDetails', () => {
  it('requests the movie by IMDb id with the api key', async () => {
    const fetchFn = mockFetch(okResponse)
    await fetchOmdbDetails(entry, { apiKey: 'abc123', fetchFn })
    expect(fetchFn).toHaveBeenCalledWith('https://www.omdbapi.com/?apikey=abc123&i=tt0111161&plot=short')
  })

  it('maps the OMDb response to our fields', async () => {
    const details = await fetchOmdbDetails(entry, { apiKey: 'k', fetchFn: mockFetch(okResponse) })
    expect(details).toEqual({
      name: 'The Shawshank Redemption',
      poster: 'https://img.example/poster.jpg',
      genre: 'Drama',
      language: 'English',
      country: 'United States',
      year: '1994',
      runtime: '142 min',
      director: 'Frank Darabont',
      actors: 'Tim Robbins, Morgan Freeman',
      imdb_rating: '9.3',
      plot: 'Two imprisoned men bond.',
    })
  })

  it('treats a poster of N/A as no poster', async () => {
    const details = await fetchOmdbDetails(entry, {
      apiKey: 'k',
      fetchFn: mockFetch({ ...okResponse, Poster: 'N/A' }),
    })
    expect(details.poster).toBeNull()
  })

  it('prefers the name stored in the entry over the OMDb title', async () => {
    const details = await fetchOmdbDetails(
      { ...entry, name: 'My Title' },
      { apiKey: 'k', fetchFn: mockFetch(okResponse) },
    )
    expect(details.name).toBe('My Title')
  })

  it('falls back to unknown values when OMDb has no match', async () => {
    const details = await fetchOmdbDetails(entry, {
      apiKey: 'k',
      fetchFn: mockFetch({ Response: 'False', Error: 'Incorrect IMDb ID.' }),
    })
    expect(details).toMatchObject({ name: 'Unknown Movie', poster: null, imdb_rating: 'N/A', year: 'N/A', runtime: 'N/A' })
  })

  it('falls back to unknown values when the request fails', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const fetchFn = vi.fn().mockRejectedValue(new Error('offline')) as unknown as typeof fetch
    const details = await fetchOmdbDetails(entry, { apiKey: 'k', fetchFn })
    expect(details).toMatchObject({ name: 'Unknown Movie', poster: null, genre: 'N/A' })
  })

  describe('without an api key', () => {
    it('returns demo data without calling the network', async () => {
      const fetchFn = vi.fn() as unknown as typeof fetch
      const details = await fetchOmdbDetails(entry, { apiKey: '', fetchFn })
      expect(fetchFn).not.toHaveBeenCalled()
      expect(details).toMatchObject({
        name: 'Unknown Movie',
        genre: 'Drama, Thriller',
        year: '2024',
        imdb_rating: '8.5',
        runtime: '142 min', // known sample runtime for tt0111161
      })
    })

    it('uses a placeholder poster showing the movie name', async () => {
      const details = await fetchOmdbDetails(entry, { apiKey: '' })
      expect(details.poster).toBe('https://via.placeholder.com/300x450/131620/565b73?text=Unknown%20Movie')
    })

    it('uses 120 min for movies without a sample runtime', async () => {
      const details = await fetchOmdbDetails(
        withDefaults({ id: 2, imdb_id: 'tt9999999' }),
        { apiKey: '' },
      )
      expect(details.runtime).toBe('120 min')
    })
  })
})

describe('enrichMovie', () => {
  it('merges the entry with its OMDb details', async () => {
    const movie = await enrichMovie({ ...entry, personal_rating: 9.8 }, { apiKey: 'k', fetchFn: mockFetch(okResponse) })
    expect(movie).toMatchObject({
      id: 1,
      imdb_id: 'tt0111161',
      personal_rating: 9.8,
      name: 'The Shawshank Redemption',
      imdb_rating: '9.3',
    })
  })
})
