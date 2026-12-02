import { describe, expect, it, vi } from 'vitest'
import { withDefaults } from '../lib/movies'
import { enrichMovie, fetchOmdbDetails, lookupOmdb, searchOmdb } from './omdb'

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

/* ------------------------------------------------------------------
 * lookupOmdb — used when adding a movie; must tell outcomes apart.
 * Equivalence classes of OMDb responses (EP-LOOKUP-*).
 * ------------------------------------------------------------------ */
describe('lookupOmdb', () => {
  const failingFetch = (err: unknown) => vi.fn().mockRejectedValue(err) as unknown as typeof fetch
  const badJsonFetch = () =>
    vi.fn().mockResolvedValue({ json: () => Promise.reject(new SyntaxError('Unexpected token <')) }) as unknown as typeof fetch

  it('EP-LOOKUP-1 movie exists → found, with details', async () => {
    const result = await lookupOmdb('tt0111161', { apiKey: 'k', fetchFn: mockFetch(okResponse) })
    expect(result).toEqual({ status: 'found', details: expect.objectContaining({ name: 'The Shawshank Redemption', year: '1994' }) })
  })

  it('EP-LOOKUP-2 unknown id → not_found', async () => {
    const result = await lookupOmdb('tt9999999', {
      apiKey: 'k',
      fetchFn: mockFetch({ Response: 'False', Error: 'Error getting data.' }),
    })
    expect(result).toEqual({ status: 'not_found' })
  })

  it('EP-LOOKUP-3 malformed id rejected by OMDb → not_found', async () => {
    const result = await lookupOmdb('tt0000000', {
      apiKey: 'k',
      fetchFn: mockFetch({ Response: 'False', Error: 'Incorrect IMDb ID.' }),
    })
    expect(result).toEqual({ status: 'not_found' })
  })

  it.each([
    ['EP-LOOKUP-4', 'invalid api key', 'Invalid API key!'],
    ['EP-LOOKUP-5', 'daily quota used up', 'Request limit reached!'],
  ])('%s %s → error with the OMDb message', async (_id, _class, message) => {
    const result = await lookupOmdb('tt0111161', { apiKey: 'k', fetchFn: mockFetch({ Response: 'False', Error: message }) })
    expect(result).toEqual({ status: 'error', message })
  })

  it('EP-LOOKUP-6 network failure → error', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const result = await lookupOmdb('tt0111161', { apiKey: 'k', fetchFn: failingFetch(new TypeError('Failed to fetch')) })
    expect(result).toEqual({ status: 'error', message: 'Failed to fetch' })
  })

  it('EP-LOOKUP-7 response is not JSON → error', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const result = await lookupOmdb('tt0111161', { apiKey: 'k', fetchFn: badJsonFetch() })
    expect(result).toEqual({ status: 'error', message: 'Unexpected token <' })
  })

  it('EP-LOOKUP-9 failure without an error message → error with a generic message', async () => {
    const result = await lookupOmdb('tt0111161', { apiKey: 'k', fetchFn: mockFetch({ Response: 'False' }) })
    expect(result).toEqual({ status: 'error', message: 'Unknown OMDb error' })
  })

  it('EP-LOOKUP-10 something other than an Error is thrown → error with its text', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const result = await lookupOmdb('tt0111161', { apiKey: 'k', fetchFn: failingFetch('offline') })
    expect(result).toEqual({ status: 'error', message: 'offline' })
  })

  it('EP-LOOKUP-8 no api key → found, with demo details and no request', async () => {
    const fetchFn = vi.fn() as unknown as typeof fetch
    const result = await lookupOmdb('tt0111161', { apiKey: '', fetchFn })
    expect(result).toMatchObject({ status: 'found', details: { genre: 'Drama, Thriller' } })
    expect(fetchFn).not.toHaveBeenCalled()
  })
})

/* ------------------------------------------------------------------
 * searchOmdb — title search for the add form.
 * ------------------------------------------------------------------ */
describe('searchOmdb', () => {
  const hit = (n: number, Type = 'movie', Poster = `https://img.example/${n}.jpg`) => ({
    Title: `Film ${n}`,
    Year: `${2000 + n}`,
    imdbID: `tt${String(n).padStart(7, '0')}`,
    Type,
    Poster,
  })
  const searchResponse = (items: unknown[]) => ({ Response: 'True', Search: items, totalResults: String(items.length) })

  it('requests a title search with the trimmed query', async () => {
    const fetchFn = mockFetch(searchResponse([hit(1)]))
    await searchOmdb('  dark knight ', { apiKey: 'k', fetchFn })
    expect(fetchFn).toHaveBeenCalledWith('https://www.omdbapi.com/?apikey=k&s=dark+knight')
  })

  it('maps results to our shape', async () => {
    const result = await searchOmdb('film', { apiKey: 'k', fetchFn: mockFetch(searchResponse([hit(1)])) })
    expect(result).toEqual({
      status: 'ok',
      results: [{ imdb_id: 'tt0000001', title: 'Film 1', year: '2001', type: 'movie', poster: 'https://img.example/1.jpg' }],
    })
  })

  describe('equivalence classes of responses', () => {
    it('EP-SEARCH-1 movies and series are kept, games are dropped', async () => {
      const result = await searchOmdb('film', {
        apiKey: 'k',
        fetchFn: mockFetch(searchResponse([hit(1, 'movie'), hit(2, 'series'), hit(3, 'game')])),
      })
      expect(result.status === 'ok' && result.results.map((r) => r.type)).toEqual(['movie', 'series'])
    })

    it('EP-SEARCH-2 poster "N/A" → null', async () => {
      const result = await searchOmdb('film', { apiKey: 'k', fetchFn: mockFetch(searchResponse([hit(1, 'movie', 'N/A')])) })
      expect(result.status === 'ok' && result.results[0].poster).toBeNull()
    })

    it('EP-SEARCH-3 nothing found → ok with no results', async () => {
      const result = await searchOmdb('qwertyuiop', {
        apiKey: 'k',
        fetchFn: mockFetch({ Response: 'False', Error: 'Movie not found!' }),
      })
      expect(result).toEqual({ status: 'ok', results: [] })
    })

    it('EP-SEARCH-4 query too broad → too_broad', async () => {
      const result = await searchOmdb('th', { apiKey: 'k', fetchFn: mockFetch({ Response: 'False', Error: 'Too many results.' }) })
      expect(result).toEqual({ status: 'too_broad' })
    })

    it('EP-SEARCH-5 other OMDb error → error with message', async () => {
      const result = await searchOmdb('film', {
        apiKey: 'k',
        fetchFn: mockFetch({ Response: 'False', Error: 'Request limit reached!' }),
      })
      expect(result).toEqual({ status: 'error', message: 'Request limit reached!' })
    })

    it('EP-SEARCH-6 network failure → error', async () => {
      vi.spyOn(console, 'warn').mockImplementation(() => {})
      const fetchFn = vi.fn().mockRejectedValue(new TypeError('Failed to fetch')) as unknown as typeof fetch
      expect(await searchOmdb('film', { apiKey: 'k', fetchFn })).toEqual({ status: 'error', message: 'Failed to fetch' })
    })

    it('EP-SEARCH-8 failure without an error message → error with a generic message', async () => {
      expect(await searchOmdb('film', { apiKey: 'k', fetchFn: mockFetch({ Response: 'False' }) })).toEqual({
        status: 'error',
        message: 'Unknown OMDb error',
      })
    })

    it('EP-SEARCH-9 success without a result list → ok with no results', async () => {
      expect(await searchOmdb('film', { apiKey: 'k', fetchFn: mockFetch({ Response: 'True' }) })).toEqual({
        status: 'ok',
        results: [],
      })
    })

    it('EP-SEARCH-7 no api key → no_api_key, without a request', async () => {
      const fetchFn = vi.fn() as unknown as typeof fetch
      expect(await searchOmdb('film', { apiKey: '', fetchFn })).toEqual({ status: 'no_api_key' })
      expect(fetchFn).not.toHaveBeenCalled()
    })
  })

  describe('boundary values — query length after trimming (minimum 2)', () => {
    it.each([
      ['BVA-SEARCH-1', '', 0],
      ['BVA-SEARCH-2', ' a ', 1],
    ])('%s %j (%i chars) → too_short, without a request', async (_id, query) => {
      const fetchFn = vi.fn() as unknown as typeof fetch
      expect(await searchOmdb(query, { apiKey: 'k', fetchFn })).toEqual({ status: 'too_short' })
      expect(fetchFn).not.toHaveBeenCalled()
    })

    it('BVA-SEARCH-3 "up" (2 chars) → searched', async () => {
      const fetchFn = mockFetch(searchResponse([hit(1)]))
      expect((await searchOmdb('up', { apiKey: 'k', fetchFn })).status).toBe('ok')
      expect(fetchFn).toHaveBeenCalledTimes(1)
    })
  })

  describe('boundary values — number of results', () => {
    it.each([
      ['BVA-SEARCH-4', 0],
      ['BVA-SEARCH-5', 1],
      ['BVA-SEARCH-6', 10], // OMDb returns at most 10 per page
    ])('%s %i result(s) → all returned', async (_id, count) => {
      const items = Array.from({ length: count }, (_, i) => hit(i + 1))
      const body = count === 0 ? { Response: 'False', Error: 'Movie not found!' } : searchResponse(items)
      const result = await searchOmdb('film', { apiKey: 'k', fetchFn: mockFetch(body) })
      expect(result.status === 'ok' && result.results).toHaveLength(count)
    })
  })
})
