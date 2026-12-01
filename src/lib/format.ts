import type { WatchLocation } from '../types/movie'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

/** OMDb uses 'N/A' for missing values. */
export function isKnown(value: string | undefined | null): value is string {
  return !!value && value !== 'N/A'
}

/** Split a comma separated OMDb field ("Crime, Drama") into trimmed items. */
export function splitList(value: string | undefined | null): string[] {
  if (!isKnown(value)) return []
  return value.split(',').map((item) => item.trim()).filter(Boolean)
}

/**
 * Parse a watch date. YYYY-MM-DD is read as a local calendar date so the
 * day never shifts with the viewer's timezone.
 */
export function parseWatchDate(value: string): Date | null {
  if (!value) return null
  const iso = ISO_DATE.exec(value)
  const date = iso ? new Date(+iso[1], +iso[2] - 1, +iso[3]) : new Date(value)
  return isNaN(date.getTime()) ? null : date
}

/** Timestamp for sorting; unknown dates sort as the oldest. */
export function watchDateTime(value: string): number {
  return parseWatchDate(value)?.getTime() ?? 0
}

/** "2024-12-15" → "Dec 15, 2024". Unparseable text is returned as-is. */
export function formatDate(value: string): string {
  if (!value) return ''
  if (value.toLowerCase() === "can't remember") return "Can't remember"
  const date = parseWatchDate(value)
  if (!date) return value
  return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`
}

/** ['A', 'B'] → "A, B"; [0] → "Alone"; [] → "". */
export function formatWatchedWith(people: (string | number)[]): string {
  if (people.length === 0) return ''
  if (people.length === 1 && String(people[0]) === '0') return 'Alone'
  return people.join(', ')
}

export function watchLocationLabel(location: WatchLocation): 'Cinema' | 'Home' {
  return location === 1 ? 'Cinema' : 'Home'
}
