import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { makeMovie } from '../test/factories'
import { useMovieFilters } from './useMovieFilters'

const movies = [
  makeMovie({ name: 'Heat', genre: 'Crime, Drama', year: '1995', personal_rating: 9, watch_date: '2024-01-01' }),
  makeMovie({ name: 'Amélie', genre: 'Comedy', year: '2001', personal_rating: 8, watch_date: '2024-05-01' }),
  makeMovie({ name: 'Zodiac', genre: 'Crime', year: '2007', personal_rating: 7, watch_date: '2024-03-01' }),
]
const names = (list: { name: string }[]) => list.map((m) => m.name)

afterEach(() => vi.useRealTimers())

describe('useMovieFilters', () => {
  it('shows every movie, most recently watched first, by default', () => {
    const { result } = renderHook(() => useMovieFilters(movies))
    expect(result.current.sort).toBe('recent')
    expect(names(result.current.visibleMovies)).toEqual(['Amélie', 'Zodiac', 'Heat'])
  })

  it('applies select filters immediately', () => {
    const { result } = renderHook(() => useMovieFilters(movies))
    act(() => result.current.setFilter({ genre: 'Crime' }))
    expect(names(result.current.visibleMovies)).toEqual(['Zodiac', 'Heat'])
    act(() => result.current.setFilter({ year: '1995' }))
    expect(names(result.current.visibleMovies)).toEqual(['Heat'])
    expect(result.current.filters).toMatchObject({ genre: 'Crime', year: '1995', country: 'all' })
  })

  it('changes the sort order', () => {
    const { result } = renderHook(() => useMovieFilters(movies))
    act(() => result.current.setSort('personal_desc'))
    expect(names(result.current.visibleMovies)).toEqual(['Heat', 'Amélie', 'Zodiac'])
  })

  it('debounces the search by 250ms but updates the input right away', () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useMovieFilters(movies))
    act(() => result.current.setSearch('heat'))
    expect(result.current.searchInput).toBe('heat')
    expect(result.current.visibleMovies).toHaveLength(3)
    act(() => vi.advanceTimersByTime(250))
    expect(names(result.current.visibleMovies)).toEqual(['Heat'])
    expect(result.current.filters.search).toBe('heat')
  })

  it('changes the list key whenever filters or sort change', () => {
    const { result } = renderHook(() => useMovieFilters(movies))
    const keys = new Set([result.current.listKey])
    act(() => result.current.setFilter({ genre: 'Crime' }))
    keys.add(result.current.listKey)
    act(() => result.current.setSort('name_asc'))
    keys.add(result.current.listKey)
    expect(keys.size).toBe(3)
  })

  it('keeps the list key stable across unrelated re-renders', () => {
    const { result, rerender } = renderHook(() => useMovieFilters(movies))
    const key = result.current.listKey
    rerender()
    expect(result.current.listKey).toBe(key)
  })
})
