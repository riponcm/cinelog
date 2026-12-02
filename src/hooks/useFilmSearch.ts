import { useEffect, useState } from 'react'
import { parseImdbId } from '../lib/validation'
import { omdbErrorMessage } from '../components/addMovieMessages'
import { lookupOmdb, searchOmdb, SEARCH_MIN_CHARS, type SearchResult } from '../services/omdb'
import { useDebouncedValue } from './useDebouncedValue'

export const SEARCH_DEBOUNCE_MS = 350

export type SearchView =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'hint'; message: string }
  | { kind: 'results'; results: SearchResult[] }
  | { kind: 'message'; message: string }

type Settled = Exclude<SearchView, { kind: 'idle' } | { kind: 'loading' } | { kind: 'hint' }>

async function runSearch(query: string): Promise<Settled> {
  const imdbId = parseImdbId(query)
  if (imdbId) {
    const found = await lookupOmdb(imdbId)
    if (found.status === 'found') {
      const { name, year, poster } = found.details
      return { kind: 'results', results: [{ imdb_id: imdbId, title: name, year, poster, type: 'movie' }] }
    }
    return { kind: 'message', message: found.status === 'not_found' ? 'No film has that IMDb ID.' : omdbErrorMessage(found.message) }
  }

  const outcome = await searchOmdb(query)
  switch (outcome.status) {
    case 'ok':
      return outcome.results.length > 0
        ? { kind: 'results', results: outcome.results }
        : { kind: 'message', message: `No films match "${query.trim()}".` }
    case 'too_broad':
      return { kind: 'message', message: 'Too many matches. Try a more specific title.' }
    case 'no_api_key':
      return { kind: 'message', message: 'Searching needs an OMDb API key. Paste an IMDb link instead.' }
    case 'error':
      return { kind: 'message', message: omdbErrorMessage(outcome.message) }
    case 'too_short':
      return { kind: 'message', message: '' } // not reached: filtered out before searching
  }
}

/**
 * Title search for the "add film" dialog. Waits for typing to pause, accepts
 * a pasted IMDb link (looked up directly), and ignores answers to queries
 * the user has already changed.
 */
export function useFilmSearch(query: string): SearchView {
  const debounced = useDebouncedValue(query, SEARCH_DEBOUNCE_MS)
  const [settled, setSettled] = useState<{ query: string; view: Settled } | null>(null)

  const text = debounced.trim()
  const searchable = text !== '' && (parseImdbId(text) !== null || [...text].length >= SEARCH_MIN_CHARS)

  useEffect(() => {
    if (!searchable) return
    let current = true
    runSearch(debounced).then((view) => {
      if (current) setSettled({ query: debounced, view })
    })
    return () => {
      current = false
    }
  }, [debounced, searchable])

  if (query.trim() === '') return { kind: 'idle' }
  if (!searchable) {
    return text === '' ? { kind: 'idle' } : { kind: 'hint', message: `Type at least ${SEARCH_MIN_CHARS} characters to search.` }
  }
  if (settled?.query !== debounced || debounced !== query) return { kind: 'loading' }
  return settled.view
}
