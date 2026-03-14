# 🎬 CineLog — Personal Movie Watchlist

A beautiful, cinematic dark-themed movie watchlist website. Add movies to a simple JSON file, push to GitHub, and your collection auto-updates on GitHub Pages.

![CineLog](https://img.shields.io/badge/CineLog-Movie_Watchlist-f0a030?style=for-the-badge)

## ✨ Features

- **Auto-fetch movie data** from OMDb API (poster, genre, rating, language, country, runtime, director, cast)
- **Film strip photo memories** — parallax scrolling filmstrip with your personal movie-watching photos
- **Total watch time counter** — header shows total hours & minutes spent watching (including rewatches)
- **Personal entries** — your rating, mood labels, comments, rewatch count, watch date, watched-with
- **Recently added slider** — hero section showcasing latest films
- **Search** — find movies by name, genre, director, actor, or your comments
- **Sort** — by IMDb rating, personal rating, year, name, or watch date
- **Filter** — by genre, country, and release year
- **Stats dashboard** — total films, average ratings, rewatches, genres explored
- **Responsive design** — works on desktop, tablet, and mobile
- **Dark cinematic theme** — ambient glow effects, smooth animations

## 🚀 Quick Setup

### 1. Get a Free OMDb API Key
- Go to [https://www.omdbapi.com/apikey.aspx](https://www.omdbapi.com/apikey.aspx)
- Select **FREE** tier (1,000 requests/day — more than enough)
- Check your email and activate the key

### 2. Add Your API Key
Open `script.js` and replace line 6:
```js
const OMDB_API_KEY = 'YOUR_API_KEY_HERE';  // Replace with your key
```

### 3. Add Your Movies
Edit `movies.json` — each movie entry looks like this:
```json
{
    "id": 1,
    "imdb_id": "tt0111161",
    "name": "The Shawshank Redemption",
    "imdb_link": "https://www.imdb.com/title/tt0111161/",
    "personal_rating": 9.8,
    "mood_labels": ["Inspiring", "Emotional", "Mind-Bending"],
    "comments": "A masterpiece of hope and resilience.",
    "rewatch_count": 4,
    "watch_date": "2024-12-15",
    "watched_with": ["Saiful", "Nabil"]
}
```

**How to find the IMDb ID:**
- Go to any movie on IMDb
- The URL looks like: `https://www.imdb.com/title/tt0111161/`
- The `tt0111161` part is the IMDb ID

### 4. Deploy to GitHub Pages
1. Push the repo to GitHub
2. Go to **Settings → Pages**
3. Source: **Deploy from a branch**
4. Branch: `main`, folder: `/ (root)`
5. Your site will be live at `https://yourusername.github.io/cinelog/`

## 📁 File Structure

```
cinelog/
├── index.html      → Main HTML page
├── style.css       → Dark cinematic theme styles
├── script.js       → App logic, OMDb API, search/sort/filter
├── movies.json     → Your movie collection data
└── README.md       → This file
```

## 🎨 Available Mood Labels

Use any of these pre-styled mood labels in your `mood_labels` array:

| Label | Color |
|-------|-------|
| Inspiring | Gold |
| Emotional | Pink |
| Mind-Bending | Purple |
| Thrilling | Orange |
| Dark | Steel |
| Classic | Warm Gold |
| Feel-Good | Green |
| Epic | Blue |
| Intense | Red |

You can also add custom labels — they'll display with a default style.

## 📝 Daily Workflow

```bash
# 1. Edit movies.json — add your new movie entry
# 2. Commit and push
git add movies.json
git commit -m "Add: Movie Name"
git push
# 3. GitHub Pages auto-deploys in ~1 minute
```

## 🛠 Customization

- **Colors**: Edit CSS variables in `:root` section of `style.css`
- **Fonts**: Change Google Fonts imports in `index.html`
- **Footer**: Update your name and GitHub repo link in `index.html`
- **Memory Photos**: Edit the `memoryPhotos` array in `script.js` — add URLs to your personal photos with captions
  ```js
  const memoryPhotos = [
      { url: 'https://your-photo-link.jpg', caption: 'Movie night with friends' },
      { url: 'https://another-photo.jpg', caption: 'Cinema trip 2025' }
  ];
  ```

## 📄 License

Personal project. Feel free to fork and customize for your own use.

---

**Designed & Built by Ripon**
