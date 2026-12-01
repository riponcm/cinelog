<div align="center">
  <img src="demo/header.svg" alt="CineLog" width="100%"/>
</div>

<div align="center">

[![License: MIT](https://img.shields.io/badge/License-MIT-c4943a?style=flat-square)](LICENSE)
[![Powered by OMDb](https://img.shields.io/badge/API-OMDb-4a6fa5?style=flat-square)](https://www.omdbapi.com/)
[![React](https://img.shields.io/badge/Stack-React%20%2B%20Tailwind-0f1222?style=flat-square&logo=react&logoColor=61dafb)](https://react.dev/)
[![Static Site](https://img.shields.io/badge/Hosting-Static-2d6a4f?style=flat-square)](https://github.com/riponcm/cinelog)

**A personal film journal built with React, TypeScript, and Tailwind CSS.**  
No backend. No database. Your log lives in your browser.

</div>

---

## What It Does

CineLog turns your personal movie log into a polished, filterable watchlist. You supply only the personal data — your rating, your notes, who you watched it with. The app fetches everything else (poster, genre, runtime, IMDb score) automatically from the OMDb API at runtime.

Your log is stored in the browser's `localStorage`. On the first visit it is seeded from `public/movies.json`.

<br/>

<div align="center">
  <img src="demo/01-hero.jpg" alt="Hero section" width="100%"/>
</div>

---

## Features

- **Auto metadata** — poster, title, genre, country, runtime, and IMDb rating fetched live from OMDb
- **Per-year grouping** — films organised by release year, newest first
- **Show more / Show less** — years with more than 4 films collapse gracefully; expand with a single click
- **Search, filter and sort** — search titles, people, notes and moods; filter by genre, country or year; sort by watch date, IMDb score, your rating, year or name
- **Stats bar** — total films, average IMDb and personal ratings, total rewatches, and genres explored
- **Watch-time counter** — total hours watched, counting every rewatch
- **Browser storage** — no server or database; works as a static site
- **Demo mode** — runs without an API key using placeholder metadata

<br/>

<div align="center">
  <img src="demo/02-listing.jpg" alt="Movie listing" width="100%"/>
</div>

---

## Tech Stack

| Concern | Solution |
|---|---|
| UI | [React 19](https://react.dev/) + TypeScript |
| Styling | [Tailwind CSS v4](https://tailwindcss.com/) — design tokens in `src/index.css` (`@theme`) |
| Build | [Vite](https://vite.dev/) |
| Tests | [Vitest](https://vitest.dev/) + [Testing Library](https://testing-library.com/) |
| Movie data | [OMDb API](https://www.omdbapi.com/) — free tier, key in `.env.local` |
| Personal data | Browser `localStorage`, seeded from `public/movies.json` |
| Hosting | Any static host (GitHub Pages, Netlify, Vercel, …) |

---

## Getting Started

Requires [Node.js](https://nodejs.org/) 20 or newer (22.12 or newer to run the tests).

### 1. Install and run

```bash
git clone https://github.com/riponcm/cinelog.git
cd cinelog
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

### 2. Get a free OMDb API key

Register at [omdbapi.com](https://www.omdbapi.com/apikey.aspx) — the free tier allows 1 000 requests per day, which is more than enough for a personal library.

Copy `.env.example` to `.env.local` and fill in your key:

```bash
VITE_OMDB_API_KEY=your_key_here
```

Restart `npm run dev` afterwards. Without a key the app runs in demo mode with placeholder metadata.

> **Note:** the key is bundled into the front-end code and is visible to anyone who opens the site. That is unavoidable without a backend, so use a free key dedicated to this project.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server with hot reload |
| `npm run build` | Type-check and build the static site into `dist/` |
| `npm run preview` | Serve the built `dist/` locally |
| `npm test` | Run the test suite once |
| `npm run test:watch` | Run tests in watch mode |
| `npm run lint` | Lint the project with ESLint |

### 3. Deploy (free)

CineLog builds to a static site in `dist/`. For every platform:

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

To use a custom domain, go to **Domain management** → **Add a custom domain** and follow the DNS instructions.

</details>

<details>
<summary><strong>Vercel</strong></summary>

1. Go to [vercel.com](https://vercel.com/) and sign in with GitHub
2. Click **Add New** → **Project** → import the repository
3. Framework Preset: **Vite** (build and output settings are filled in automatically)
4. Under **Environment Variables**, add `VITE_OMDB_API_KEY`
5. Click **Deploy**

Every push to `main` triggers an automatic redeploy. To use a custom domain, go to **Project Settings** → **Domains**.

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

## Adding a Film

`public/movies.json` is the starter collection loaded on a visit with no saved data. Append one object to the array:

```json
{
  "id": 23,
  "imdb_id": "tt0317248",
  "personal_rating": 9.1,
  "mood_labels": ["Emotional", "Inspiring", "Dark"],
  "comments": "One of the most affecting films I have ever seen.",
  "rewatch_count": 1,
  "watch_date": "2025-03-10",
  "watched_with": ["Nabil"],
  "watch_location": 0
}
```

The poster, title, and all metadata load automatically.

> **Note:** after the first visit the collection is read from `localStorage`, so later edits to `movies.json` will not appear in a browser that has already opened the site. To reload the starter file, clear the `cinelog:movies` entry in your browser's DevTools (**Application** → **Local Storage**).

**Field reference:**

| Field | Type | Notes |
|---|---|---|
| `id` | integer | Unique |
| `imdb_id` | string | From the IMDb URL — e.g. `tt0317248` |
| `name` | string | Optional — overrides the OMDb title |
| `personal_rating` | number | 0 – 10 (0 means not rated) |
| `mood_labels` | string[] | Free-form tags shown as chips |
| `comments` | string | Your personal note; displayed as a pull-quote |
| `rewatch_count` | integer | Number of times watched after the first viewing |
| `watch_date` | string | `YYYY-MM-DD` or any label (e.g. `"Can't remember"`) |
| `watched_with` | string[] | Names of people; use `[0]` for solo |
| `watch_location` | integer | `0` = Home, `1` = Cinema |

Only `id` and `imdb_id` are required; everything else has a sensible default.

<br/>

<div align="center">
  <img src="demo/03-show-more.jpg" alt="Show more feature" width="100%"/>
</div>

---

## Stats at a Glance

The stats bar at the bottom of the page summarises your entire library — total films, average IMDb rating, average personal rating, total rewatches, and genres explored. The header shows the total time watched, counting each rewatch.

<br/>

<div align="center">
  <img src="demo/04-stats.jpg" alt="Stats bar" width="100%"/>
</div>

---

## Project Structure

```
src/
├── components/   UI components (Header, Hero, MovieCard, …)
├── config/       site.ts — your name, hero text, filmstrip photos
├── hooks/        useMovies (loading + stats), useMovieFilters (search/filter/sort)
├── lib/          pure functions: sorting, filtering, grouping, stats, formatting
├── services/     OMDb client and localStorage persistence
├── types/        shared TypeScript types
└── index.css     Tailwind theme (colours, fonts, animations)
public/
├── movies.json   starter collection
└── images/       filmstrip photos
```

---

## Customization

**Personal details** — your name, the hero text, the GitHub link and the filmstrip photos live in `src/config/site.ts`.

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

## Support This Project

If CineLog saves you time or inspires your own film tracker, please consider leaving a star on the repository. It takes one second and means a great deal — it helps others discover the project and keeps the motivation to improve it alive.

**[Star this repository on GitHub](https://github.com/riponcm/cinelog)**

---

## License

Released under the [MIT License](LICENSE). Use it, fork it, adapt it — credit appreciated but not required.
