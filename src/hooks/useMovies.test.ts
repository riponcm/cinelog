import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { makeMovie } from '../test/factories'
import { useMovies } from './useMovies'

describe('useMovies', () => {
  it('starts loading, then exposes the movies and derived data', async () => {
    const movies = [
      makeMovie({ name: 'A', runtime: '90 min', genre: 'Drama', imdb_rating: '8.0', watch_date: '2024-01-01' }),
      makeMovie({ name: 'B', runtime: '60 min', genre: 'Crime', imdb_rating: '9.0', watch_date: '2024-06-01' }),
    ]
    const { result } = renderHook(() => useMovies(() => Promise.resolve(movies)))

    expect(result.current.status).toBe('loading')
    expect(result.current.movies).toEqual([])

    await waitFor(() => expect(result.current.status).toBe('ready'))
    expect(result.current.movies).toEqual(movies)
    expect(result.current.stats).toMatchObject({ total: 2, avgImdb: '8.5', genreCount: 2 })
    expect(result.current.watchTime).toEqual({ hours: 2, minutes: 30 })
    expect(result.current.recentMovies.map((m) => m.name)).toEqual(['B', 'A'])
    expect(result.current.options.genres).toEqual(['Crime', 'Drama'])
  })

  it('reports a load failure', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { result } = renderHook(() => useMovies(() => Promise.reject(new Error('boom'))))
    await waitFor(() => expect(result.current.status).toBe('error'))
    expect(result.current.error).toBe('boom')
  })

  it('ignores a result that arrives after unmount', async () => {
    let resolve!: (movies: never[]) => void
    const load = () => new Promise<never[]>((r) => (resolve = r))
    const { result, unmount } = renderHook(() => useMovies(load))
    unmount()
    await act(async () => resolve([]))
    expect(result.current.status).toBe('loading')
  })
})

describe('useMovies loader', () => {
  it('loads only once even if a new loader is passed on re-render', async () => {
    const load = vi.fn(() => Promise.resolve([]))
    const { result, rerender } = renderHook(() => useMovies(() => load()))
    await waitFor(() => expect(result.current.status).toBe('ready'))
    rerender()
    rerender()
    expect(load).toHaveBeenCalledTimes(1)
  })
})

describe('useMovies addMovie', () => {
  const input = {
    imdb: 'tt0468569',
    personal_rating: '9',
    watch_date: '',
    rewatch_count: '',
    comments: '',
    mood_labels: [],
    watched_with: [],
    watch_location: 0 as const,
  }

  it('HOOK-1 calls the add service and shows the new movie', async () => {
    const first = makeMovie({ id: 1, name: 'Heat' })
    const added = makeMovie({ id: 2, name: 'The Dark Knight' })
    const add = vi.fn().mockResolvedValue({ ok: true, movie: added })
    const { result } = renderHook(() => useMovies(() => Promise.resolve([first]), add))
    await waitFor(() => expect(result.current.status).toBe('ready'))

    let outcome: unknown
    await act(async () => {
      outcome = await result.current.addMovie(input)
    })

    expect(add).toHaveBeenCalledWith(input)
    expect(outcome).toMatchObject({ ok: true })
    expect(result.current.movies.map((m) => m.name)).toEqual(['Heat', 'The Dark Knight'])
    expect(result.current.stats.total).toBe(2)
  })

  it('HOOK-2 leaves the list unchanged when adding fails', async () => {
    const first = makeMovie({ id: 1, name: 'Heat' })
    const add = vi.fn().mockResolvedValue({ ok: false, reason: 'not_found' })
    const { result } = renderHook(() => useMovies(() => Promise.resolve([first]), add))
    await waitFor(() => expect(result.current.status).toBe('ready'))

    await act(async () => {
      expect(await result.current.addMovie(input)).toEqual({ ok: false, reason: 'not_found' })
    })
    expect(result.current.movies.map((m) => m.name)).toEqual(['Heat'])
  })

  it('HOOK-3 two adds in a row both appear, in order', async () => {
    const add = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, movie: makeMovie({ id: 1, name: 'A' }) })
      .mockResolvedValueOnce({ ok: true, movie: makeMovie({ id: 2, name: 'B' }) })
    const { result } = renderHook(() => useMovies(() => Promise.resolve([]), add))
    await waitFor(() => expect(result.current.status).toBe('ready'))

    await act(async () => {
      await result.current.addMovie(input)
      await result.current.addMovie(input)
    })
    expect(result.current.movies.map((m) => m.name)).toEqual(['A', 'B'])
  })
})

describe('useMovies updateMovie / deleteMovie', () => {
  const input = {
    imdb: 'tt0000001',
    personal_rating: '9',
    watch_date: '',
    rewatch_count: '',
    comments: 'Better than I remembered',
    mood_labels: ['Epic'],
    watched_with: [],
    watch_location: 0 as const,
  }

  async function setup(services: { update?: unknown; remove?: unknown } = {}) {
    const a = makeMovie({ id: 1, name: 'A', genre: 'Drama', poster: 'https://img.example/a.jpg', personal_rating: 5 })
    const b = makeMovie({ id: 2, name: 'B', personal_rating: 6 })
    const add = vi.fn()
    const { result } = renderHook(() =>
      useMovies(() => Promise.resolve([a, b]), add, services.update as never, services.remove as never),
    )
    await waitFor(() => expect(result.current.status).toBe('ready'))
    return { result, a }
  }

  it('HOOK-4 a successful edit replaces the film in place and keeps its OMDb details', async () => {
    const update = vi.fn().mockResolvedValue({
      ok: true,
      entry: { id: 1, imdb_id: 'tt0000001', personal_rating: 9, comments: 'Better than I remembered', mood_labels: ['Epic'] },
    })
    const { result } = await setup({ update })
    await act(async () => {
      await result.current.updateMovie(1, input)
    })
    expect(update).toHaveBeenCalledWith(1, input)
    expect(result.current.movies.map((m) => [m.name, m.personal_rating])).toEqual([
      ['A', 9],
      ['B', 6],
    ])
    expect(result.current.movies[0]).toMatchObject({ genre: 'Drama', poster: 'https://img.example/a.jpg', mood_labels: ['Epic'] })
  })

  it('HOOK-5 a failed edit leaves the list unchanged', async () => {
    const update = vi.fn().mockResolvedValue({ ok: false, reason: 'storage' })
    const { result } = await setup({ update })
    await act(async () => {
      expect(await result.current.updateMovie(1, input)).toEqual({ ok: false, reason: 'storage' })
    })
    expect(result.current.movies[0].personal_rating).toBe(5)
  })

  it('HOOK-6 a successful delete removes the film and updates the stats', async () => {
    const remove = vi.fn().mockResolvedValue({ ok: true })
    const { result } = await setup({ remove })
    await act(async () => {
      await result.current.deleteMovie(1)
    })
    expect(remove).toHaveBeenCalledWith(1)
    expect(result.current.movies.map((m) => m.name)).toEqual(['B'])
    expect(result.current.stats.total).toBe(1)
  })

  it('HOOK-7 a failed delete keeps the film', async () => {
    const remove = vi.fn().mockResolvedValue({ ok: false, reason: 'storage' })
    const { result } = await setup({ remove })
    await act(async () => {
      await result.current.deleteMovie(1)
    })
    expect(result.current.movies).toHaveLength(2)
  })
})
