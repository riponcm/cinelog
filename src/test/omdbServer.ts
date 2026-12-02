/**
 * A mock OMDb API for integration tests, built with MSW (Mock Service Worker).
 *
 * MSW intercepts requests at the network layer, so the app's real fetch code
 * runs unchanged — only the server on the other end is fake.
 */
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'

export const OMDB_URL = 'https://www.omdbapi.com/'

interface Film {
  Title: string
  Year: string
  Type: 'movie' | 'series' | 'game'
  Poster: string
  Runtime?: string
  Genre?: string
  Country?: string
  Language?: string
  imdbRating?: string
}

export const FILMS: Record<string, Film> = {
  tt0468569: {
    Title: 'The Dark Knight',
    Year: '2008',
    Type: 'movie',
    Poster: 'https://img.example/the-dark-knight.jpg',
    Runtime: '152 min',
    Genre: 'Action, Crime, Drama',
    Country: 'United States, United Kingdom',
    Language: 'English',
    imdbRating: '9.0',
  },
  tt1345836: {
    Title: 'The Dark Knight Rises',
    Year: '2012',
    Type: 'movie',
    Poster: 'https://img.example/the-dark-knight-rises.jpg',
    Runtime: '164 min',
    Genre: 'Action, Drama, Thriller',
    imdbRating: '8.4',
  },
  tt1569923: { Title: 'Batman: The Dark Knight Game', Year: '2011', Type: 'game', Poster: 'N/A' },
  tt0111161: {
    Title: 'The Shawshank Redemption',
    Year: '1994',
    Type: 'movie',
    Poster: 'https://img.example/shawshank.jpg',
    Runtime: '142 min',
    Genre: 'Drama',
    imdbRating: '9.3',
  },
}

/** Every request the app sent, in order (cleared between tests). */
export const requests: URL[] = []

/** When set, `?i=` lookups answer with this body instead of the film data. */
let lookupOverride: unknown = null
/** When set, every request answers with this body. */
let everythingOverride: unknown = null

export const omdbHandler = http.get(OMDB_URL, ({ request }) => {
  const url = new URL(request.url)
  const id = url.searchParams.get('i')
  const query = url.searchParams.get('s')

  if (everythingOverride) return HttpResponse.json(everythingOverride)
  if (id) {
    if (lookupOverride) return HttpResponse.json(lookupOverride)
    const film = FILMS[id]
    return HttpResponse.json(film ? { Response: 'True', imdbID: id, ...film } : { Response: 'False', Error: 'Error getting data.' })
  }
  if (query) {
    if (query.toLowerCase() === 'the') return HttpResponse.json({ Response: 'False', Error: 'Too many results.' })
    const hits = Object.entries(FILMS)
      .filter(([, f]) => f.Title.toLowerCase().includes(query.toLowerCase()))
      .map(([imdbID, f]) => ({ Title: f.Title, Year: f.Year, imdbID, Type: f.Type, Poster: f.Poster }))
    return HttpResponse.json(
      hits.length > 0
        ? { Response: 'True', Search: hits, totalResults: String(hits.length) }
        : { Response: 'False', Error: 'Movie not found!' },
    )
  }
  return HttpResponse.json({ Response: 'False', Error: 'Incorrect IMDb ID.' })
})

export const server = setupServer(omdbHandler)

server.events.on('request:start', ({ request }) => {
  requests.push(new URL(request.url))
})

/** Lookups by IMDb id (`?i=`) the app has made so far. */
export const lookups = () => requests.filter((u) => u.searchParams.has('i')).map((u) => u.searchParams.get('i'))
/** Title searches (`?s=`) the app has made so far. */
export const searches = () => requests.filter((u) => u.searchParams.has('s')).map((u) => u.searchParams.get('s'))

/** Make every OMDb request fail at the network level. */
export const networkDown = () => server.use(http.get(OMDB_URL, () => HttpResponse.error()))

/** Make `?i=` lookups answer with `body` (searches keep working). */
export const lookupAnswers = (body: unknown) => {
  lookupOverride = body
}

/** Make every request (searches and lookups) answer with `body`, e.g. an OMDb error. */
export const omdbAnswers = (body: unknown) => {
  everythingOverride = body
}

/** Undo every override and forget recorded requests. */
export function resetOmdb() {
  server.resetHandlers()
  lookupOverride = null
  everythingOverride = null
  requests.length = 0
}
