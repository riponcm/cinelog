import { describe, expect, it } from 'vitest'
import { makeMovie } from '../test/factories'
import { computeStats, computeWatchTime } from './stats'

describe('computeStats', () => {
  it('summarises the collection', () => {
    const stats = computeStats([
      makeMovie({ imdb_rating: '9.0', personal_rating: 9.6, rewatch_count: 2, genre: 'Drama, Crime' }),
      makeMovie({ imdb_rating: '8.0', personal_rating: 8, rewatch_count: 1, genre: 'Drama, Action' }),
      makeMovie({ imdb_rating: 'N/A', personal_rating: 0, rewatch_count: 0, genre: 'N/A' }),
    ])
    expect(stats).toEqual({
      total: 3,
      avgImdb: '8.5',
      avgPersonal: '8.8',
      totalRewatches: 3,
      genreCount: 3,
    })
  })

  it('shows a dash for averages when there is nothing to average', () => {
    const stats = computeStats([])
    expect(stats.avgImdb).toBe('—')
    expect(stats.avgPersonal).toBe('—')
    expect(stats.total).toBe(0)
  })
})

describe('computeWatchTime', () => {
  it('sums runtimes, counting every rewatch', () => {
    expect(
      computeWatchTime([
        makeMovie({ runtime: '142 min', rewatch_count: 1 }), // 284
        makeMovie({ runtime: '90 min' }), // 90
        makeMovie({ runtime: 'N/A', rewatch_count: 3 }), // ignored
      ]),
    ).toEqual({ hours: 6, minutes: 14 })
  })

  it('is zero for an empty collection', () => {
    expect(computeWatchTime([])).toEqual({ hours: 0, minutes: 0 })
  })
})
