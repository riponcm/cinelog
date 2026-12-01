import { describe, expect, it } from 'vitest'
import {
  formatDate,
  formatWatchedWith,
  isKnown,
  parseWatchDate,
  splitList,
  watchLocationLabel,
} from './format'

describe('isKnown', () => {
  it('rejects empty and N/A values', () => {
    expect(isKnown('')).toBe(false)
    expect(isKnown('N/A')).toBe(false)
    expect(isKnown(undefined)).toBe(false)
    expect(isKnown('Drama')).toBe(true)
  })
})

describe('splitList', () => {
  it('splits a comma separated OMDb field and trims each item', () => {
    expect(splitList('Crime, Drama,Thriller')).toEqual(['Crime', 'Drama', 'Thriller'])
  })

  it('returns an empty list for unknown values', () => {
    expect(splitList('N/A')).toEqual([])
    expect(splitList('')).toEqual([])
  })
})

describe('parseWatchDate', () => {
  it('parses YYYY-MM-DD as a local calendar date', () => {
    const d = parseWatchDate('2024-12-15')!
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2024, 11, 15])
  })

  it('returns null for text that is not a date', () => {
    expect(parseWatchDate("Can't remember")).toBeNull()
    expect(parseWatchDate('')).toBeNull()
  })
})

describe('formatDate', () => {
  it('formats ISO dates as "Mon D, YYYY"', () => {
    expect(formatDate('2024-12-15')).toBe('Dec 15, 2024')
    expect(formatDate('2025-01-05')).toBe('Jan 5, 2025')
  })

  it('normalises "can\'t remember" regardless of case', () => {
    expect(formatDate("CAN'T REMEMBER")).toBe("Can't remember")
  })

  it('returns unparseable text unchanged', () => {
    expect(formatDate('not sure')).toBe('not sure')
  })

  it('returns an empty string for an empty date', () => {
    expect(formatDate('')).toBe('')
  })
})

describe('formatWatchedWith', () => {
  it('joins companion names', () => {
    expect(formatWatchedWith(['Saiful', 'Nabil'])).toBe('Saiful, Nabil')
  })

  it('treats [0] as watched alone', () => {
    expect(formatWatchedWith([0])).toBe('Alone')
    expect(formatWatchedWith(['0'])).toBe('Alone')
  })

  it('returns an empty string when nobody is recorded', () => {
    expect(formatWatchedWith([])).toBe('')
  })
})

describe('watchLocationLabel', () => {
  it('maps 1 to Cinema and anything else to Home', () => {
    expect(watchLocationLabel(1)).toBe('Cinema')
    expect(watchLocationLabel(0)).toBe('Home')
  })
})
