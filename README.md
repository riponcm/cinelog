<div align="center">
  <img src="demo/header.svg" alt="CineLog" width="100%"/>
</div>

<div align="center">

[![License: MIT](https://img.shields.io/badge/License-MIT-c4943a?style=flat-square)](LICENSE)
[![Powered by OMDb](https://img.shields.io/badge/API-OMDb-4a6fa5?style=flat-square)](https://www.omdbapi.com/)
[![Vanilla JS](https://img.shields.io/badge/Stack-Vanilla%20JS-0f1222?style=flat-square&logo=javascript&logoColor=f7df1e)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Static Site](https://img.shields.io/badge/Hosting-Static-2d6a4f?style=flat-square)](https://github.com/riponcm/cinelog)

**A personal, self-hosted film journal built with pure HTML, CSS, and JavaScript.**  
No framework. No build step. No database. Just a JSON file and your taste in cinema.

</div>

---

## What It Does

CineLog turns a plain `movies.json` file into a polished, filterable watchlist. You supply only the personal data — your rating, your notes, who you watched it with. The app fetches everything else (poster, genre, runtime, IMDb score) automatically from the OMDb API at runtime.

<br/>

<div align="center">
  <img src="demo/01-hero.jpg" alt="Hero section" width="100%"/>
</div>

---

## Features

- **Zero maintenance** — add a movie by appending one JSON object with its IMDb ID
- **Auto metadata** — poster, title, genre, country, runtime, and IMDb rating fetched live from OMDb
- **Per-year grouping** — films organised by release year, newest first
- **Show more / Show less** — years with more than 4 films collapse gracefully; expand with a single click
- **Filter and sort** — filter by mood tag, sort by personal rating, IMDb score, or watch date
- **Stats bar** — live counters for total films, hours watched, and unique directors
- **Fully responsive** — works cleanly at any screen width down to 375 px
- **No cookies, no tracking, no dependencies** — ships as a single folder of static files

<br/>

<div align="center">
  <img src="demo/02-listing.jpg" alt="Movie listing" width="100%"/>
</div>

---

## Tech Stack

| Concern | Solution |
|---|---|
| Markup | Semantic HTML5 |
| Styling | Custom CSS with design tokens (`--accent-gold`, `--bg-deep`, etc.) |
| Logic | Vanilla JavaScript (ES2020+) |
| Movie data | [OMDb API](https://www.omdbapi.com/) — free tier, key in `script.js` |
| Personal data | `movies.json` — the only file you need to edit |
| Hosting | Any static host (GitHub Pages, Netlify, Vercel, a plain file server) |

---

## Getting Started

### 1. Clone and serve

```bash
git clone https://github.com/riponcm/cinelog.git
cd cinelog
npx serve .          # or: python3 -m http.server 3456
```

Open `http://localhost:3000` (or whichever port `serve` picks).

### 2. Get a free OMDb API key

Register at [omdbapi.com](https://www.omdbapi.com/apikey.aspx) — the free tier allows 1 000 requests per day, which is more than enough for a personal library.

Replace the key in `script.js`:

```js
const OMDB_KEY = 'your_key_here';
```

### 3. Deploy (free)

CineLog is a static site — no server, no build step. Drop it on any of these platforms for free.

<details>
<summary><strong>GitHub Pages</strong></summary>

1. Push the repo to GitHub
2. Go to **Settings** → **Pages**
3. Source: **Deploy from a branch** → select `main`, folder `/ (root)`
4. Hit Save — the site is live at `https://username.github.io/cinelog` within a minute

</details>

<details>
<summary><strong>Netlify</strong></summary>

1. Go to [app.netlify.com](https://app.netlify.com/) and sign in with GitHub
2. Click **Add new site** → **Import an existing project**
3. Select the `cinelog` repository
4. Leave the build settings blank (no build command, publish directory: `/`)
5. Click **Deploy site**

The site is live instantly with a Netlify subdomain. To use a custom domain, go to **Domain management** → **Add a custom domain** and follow the DNS instructions.

Alternatively, drag-and-drop the entire project folder onto [app.netlify.com/drop](https://app.netlify.com/drop) for a one-click deploy without connecting a repo.

</details>

<details>
<summary><strong>Vercel</strong></summary>

1. Go to [vercel.com](https://vercel.com/) and sign in with GitHub
2. Click **Add New** → **Project** → import the `cinelog` repository
3. Framework Preset: select **Other**
4. Leave the build and output settings empty
5. Click **Deploy**

The site is live at `https://cinelog-username.vercel.app`. Every push to `main` triggers an automatic redeploy.

To use a custom domain, go to **Project Settings** → **Domains** and add your domain.

</details>

---

## Adding a Film

Open `movies.json` and append one object to the array:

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

That is all. Save the file, refresh the page. The poster, title, and all metadata load automatically.

**Field reference:**

| Field | Type | Notes |
|---|---|---|
| `id` | integer | Unique, sequential |
| `imdb_id` | string | From the IMDb URL — e.g. `tt0317248` |
| `personal_rating` | number | 0 – 10 |
| `mood_labels` | string[] | Free-form tags shown as chips |
| `comments` | string | Your personal note; displayed as a pull-quote |
| `rewatch_count` | integer | Number of times watched after the first viewing |
| `watch_date` | string | `YYYY-MM-DD` or any label |
| `watched_with` | string[] | Names of people; use `[0]` for solo |
| `watch_location` | integer | `0` = Home, `1` = Theatre |

<br/>

<div align="center">
  <img src="demo/03-show-more.jpg" alt="Show more feature" width="100%"/>
</div>

---

## Stats at a Glance

The stats bar at the bottom of the page aggregates your entire library in real time — total films logged, total hours watched, and unique directors encountered.

<br/>

<div align="center">
  <img src="demo/04-stats.jpg" alt="Stats bar" width="100%"/>
</div>

---

## Customization

All colours are defined as CSS custom properties at the top of `style.css`. Swap out the palette in one place:

```css
:root {
    --accent-gold:       #c4943a;   /* primary accent */
    --bg-deep:           #06070d;   /* page background */
    --bg-card:           #0f1222;   /* card background */
    --gradient-hero:     linear-gradient(135deg, #c4943a 0%, #d06840 45%, #b85870 100%);
}
```

---

## Support This Project

If CineLog saves you time or inspires your own film tracker, please consider leaving a star on the repository. It takes one second and means a great deal — it helps others discover the project and keeps the motivation to improve it alive.

**[Star this repository on GitHub](https://github.com/riponcm/cinelog)**

---

## License

Released under the [MIT License](LICENSE). Use it, fork it, adapt it — credit appreciated but not required.
