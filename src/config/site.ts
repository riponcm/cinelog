/**
 * Personal text and photos shown on the page.
 * Edit this file to make the site your own.
 */

export interface MemoryPhoto {
  url: string
  caption: string
  /** CSS object-position, e.g. 'top', 'center', 'top left'. */
  focus?: string
}

const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`

export const site = {
  heroEyebrow: "— Ripon's Personal Movies and Series Collection",
  heroSubtitle: "A curated collection of films I've experienced — rated, reviewed, and remembered.",
  repoUrl: 'https://github.com/leafs2/filmlog-tdd',

  /** FilmLog is based on this project — credited in the footer. */
  credit: { name: 'CineLog', author: 'Ripon', url: 'https://github.com/riponcm/cinelog' },

  /** Photos in the hero filmstrip (files live in public/images/). */
  memoryPhotos: [
    { url: asset('images/1.jpg'), caption: 'Movie night vibes', focus: 'top' },
    { url: asset('images/2.jpg'), caption: 'Movie night vibes', focus: 'center' },
    { url: asset('images/3.jpg'), caption: 'Movie night vibes', focus: 'center' },
    { url: asset('images/4.jpg'), caption: 'Movie night vibes', focus: 'center' },
    { url: asset('images/5.jpg'), caption: 'Movie night vibes', focus: 'center' },
    { url: asset('images/6.jpg'), caption: 'Movie night vibes', focus: 'center' },
    { url: asset('images/7.jpg'), caption: 'Movie night vibes', focus: 'center' },
  ] satisfies MemoryPhoto[],
}
