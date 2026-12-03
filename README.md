<div align="center">
  <img src="demo/header.svg" alt="FilmLog" width="100%"/>
</div>

<div align="center">

[![CI](https://github.com/leafs2/filmlog-tdd/actions/workflows/ci.yml/badge.svg)](https://github.com/leafs2/filmlog-tdd/actions/workflows/ci.yml)
[![Powered by OMDb](https://img.shields.io/badge/API-OMDb-4a6fa5?style=flat-square)](https://www.omdbapi.com/)
[![React](https://img.shields.io/badge/Stack-React%20%2B%20Tailwind-0f1222?style=flat-square&logo=react&logoColor=61dafb)](https://react.dev/)
[![Static Site](https://img.shields.io/badge/Hosting-Static-2d6a4f?style=flat-square)](https://github.com/leafs2/filmlog-tdd)

**A movie watchlist and film journal for everyone who visits.**  
No sign-up. No backend. Each visitor's list lives in their own browser.

</div>

---

## What It Does

FilmLog lets anyone with the link keep their own log of the films they have watched. Visitors record only the personal details — their rating, notes, who they watched with. Everything else (poster, genre, runtime, IMDb score) is fetched automatically from the OMDb API.

Every visitor starts with an empty watchlist. There are no accounts: each list is stored in that visitor's browser (`localStorage`), so it is private to them and needs no database.

> **Good to know:** because the list lives in the browser, it does not sync between devices, and clearing the browser's site data deletes it.

---

## Features

- **Personal watchlists** — every visitor gets their own list, stored only in their browser
- **Auto metadata** — poster, title, genre, country, runtime, and IMDb rating fetched from OMDb
- **Per-year grouping** — films organised by release year, newest first, with Show more / Show less
- **Search, filter and sort** — search titles, people, notes and moods; filter by genre, country or year; sort by watch date, IMDb score, your rating, year or name
- **Stats** — total films, average IMDb and personal ratings, rewatches, genres explored, and total time watched
- **Poster reel** — the hero filmstrip scrolls through the posters of your recently watched films

> Adding, editing and deleting films from the page is in development.

---

## Tech Stack

| Concern | Solution |
|---|---|
| UI | [React 19](https://react.dev/) + TypeScript |
| Styling | [Tailwind CSS v4](https://tailwindcss.com/) — design tokens in `src/index.css` (`@theme`) |
| Build | [Vite](https://vite.dev/) |
| Tests | [Vitest](https://vitest.dev/), [Testing Library](https://testing-library.com/), [MSW](https://mswjs.io/), [Puppeteer](https://pptr.dev/) — see `docs/testing/add-movie.md` |
| Movie data | [OMDb API](https://www.omdbapi.com/) — free tier, key in `.env.local` |
| Watchlists | Browser `localStorage` (key `filmlog:movies`) |
| Hosting | Any static host (GitHub Pages, Netlify, Vercel, …) |

---

## Getting Started

Requires [Node.js](https://nodejs.org/) 20 or newer (22.12 or newer to run the tests).

### 1. Install and run

```bash
git clone https://github.com/leafs2/filmlog-tdd.git
cd filmlog-tdd
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

### 2. Get a free OMDb API key

Register at [omdbapi.com](https://www.omdbapi.com/apikey.aspx) — the free tier allows 1 000 requests per day.

Copy `.env.example` to `.env.local` and fill in your key:

```bash
VITE_OMDB_API_KEY=your_key_here
```

Restart `npm run dev` afterwards. Without a key the app runs in demo mode with placeholder metadata.

> **Note:** the key is bundled into the front-end code and is visible to anyone who opens the site, and every visitor's lookups count against its daily quota. That is unavoidable without a backend, so use a free key dedicated to this project.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server with hot reload |
| `npm run build` | Type-check and build the static site into `dist/` |
| `npm run preview` | Serve the built `dist/` locally |
| `npm test` | Run the test suite once |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:coverage` | Run the tests with a coverage report (in `coverage/`) |
| `npm run test:e2e` | Build the site with a fake API key and run the Puppeteer end-to-end tests in Chrome |
| `npm run lint` | Lint the project with ESLint |

Every push runs the same checks on GitHub Actions (`.github/workflows/ci.yml`): lint, type check, unit and integration tests with a coverage floor, build, and the E2E tests. The coverage report and screenshots of failed E2E tests are kept as downloadable artifacts of each run.

### 3. Deploy (free)

FilmLog builds to a static site in `dist/`. For every platform:

- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Environment variable:** `VITE_OMDB_API_KEY` = your OMDb key (it is read at build time)

<details>
<summary><strong>Netlify</strong></summary>

1. Go to [app.netlify.com](https://app.netlify.com/) and sign in with GitHub
2. Click **Add new site** → **Import an existing project** and select the repository
3. Build command `npm run build`, publish directory `dist`
4. Under **Site configuration** → **Environment variables**, add `VITE_OMDB_API_KEY`
5. Click **Deploy site**

</details>

<details>
<summary><strong>Vercel</strong></summary>

1. Go to [vercel.com](https://vercel.com/) and sign in with GitHub
2. Click **Add New** → **Project** → import the repository
3. Framework Preset: **Vite** (build and output settings are filled in automatically)
4. Under **Environment Variables**, add `VITE_OMDB_API_KEY`
5. Click **Deploy**

</details>

<details>
<summary><strong>GitHub Pages</strong></summary>

A project site is served from a sub-path (`https://username.github.io/<repo>/`), so build with that base path:

```bash
npm run build -- --base=/<repo>/
```

Then publish `dist/` — for example with the official [Vite GitHub Pages workflow](https://vite.dev/guide/static-deploy.html#github-pages). Add `VITE_OMDB_API_KEY` as a repository secret and pass it to the build step as an environment variable.

</details>

---

## How Watchlists Are Stored

Each browser keeps its list under the `localStorage` key `filmlog:movies`:

```json
{
  "version": 1,
  "entries": [
    {
      "id": 1,
      "imdb_id": "tt0317248",
      "personal_rating": 9.1,
      "mood_labels": ["Emotional", "Inspiring"],
      "comments": "One of the most affecting films I have ever seen.",
      "rewatch_count": 1,
      "watch_date": "2025-03-10",
      "watched_with": ["Nabil"],
      "watch_location": 0
    }
  ]
}
```

Only the visitor's own details are stored; OMDb metadata is fetched fresh on each visit.

| Field | Type | Notes |
|---|---|---|
| `id` | integer | Unique within the list |
| `imdb_id` | string | From the IMDb URL — e.g. `tt0317248` |
| `name` | string | Optional — overrides the OMDb title |
| `personal_rating` | number | 0 – 10 (0 means not rated) |
| `mood_labels` | string[] | Free-form tags shown as chips |
| `comments` | string | A personal note; displayed as a pull-quote |
| `rewatch_count` | integer | Number of times watched after the first viewing |
| `watch_date` | string | `YYYY-MM-DD` or any label (e.g. `"Can't remember"`) |
| `watched_with` | string[] | Names of people; `[0]` means watched alone |
| `watch_location` | integer | `0` = Home, `1` = Cinema |

Only `id` and `imdb_id` are required; everything else has a sensible default.

To start over in a browser, delete the `filmlog:movies` entry in DevTools (**Application** → **Local Storage**).

---

## Project Structure

```
src/
├── components/   UI components (Header, Hero, MovieCard, …)
├── config/       site.ts — hero text, repository link, credits
├── hooks/        useMovies (loading + stats), useMovieFilters (search/filter/sort)
├── lib/          pure functions: sorting, filtering, grouping, stats, formatting
├── services/     OMDb client and localStorage persistence
├── types/        shared TypeScript types
└── index.css     Tailwind theme (colours, fonts, animations)
```

---

## Customization

**Text and links** — the hero text, the GitHub link and the footer credit live in `src/config/site.ts`.

**Colours and fonts** — all design tokens are defined in the `@theme` block at the top of `src/index.css` and become Tailwind utilities (`bg-card`, `text-gold`, …):

```css
@theme {
  --color-gold: #c4943a;   /* primary accent */
  --color-deep: #06070d;   /* page background */
  --color-card: #0f1222;   /* card background */
}
```

The hero gradient is the `bg-gradient-hero` utility in the same file.

---

## Credits

FilmLog is based on [CineLog](https://github.com/riponcm/cinelog) by Ripon — the original design and concept come from that project. FilmLog rebuilds it with React, TypeScript and Tailwind CSS and turns it from a personal journal into a watchlist anyone can use.
