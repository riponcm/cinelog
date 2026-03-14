/* ============================================
   CineLog — Main Script
   ============================================ */

// ============ CONFIGURATION ============
// Get your FREE API key from: https://www.omdbapi.com/apikey.aspx
// Replace the key below with your own key
const OMDB_API_KEY = 'd91eb2b5';  // <-- REPLACE THIS

const OMDB_BASE = `https://www.omdbapi.com/?apikey=${OMDB_API_KEY}`;

// ============ MEMORY PHOTOS ============
// Add your personal movie-watching memory photos here
// These appear in the filmstrip on the hero section
// Replace these placeholder URLs with your own photo links
// Focus can be 'top', 'center', 'bottom', 'left', 'right' or any combination (e.g. 'top left')
const memoryPhotos = [
    {
        url: 'images/1.jpg',
        caption: 'Movie night vibes',focus:'top'
    },
    {
        url: 'images/2.jpg',
        caption: 'Movie night vibes',focus:'center'
    },
    {
       url: 'images/3.jpg',
        caption: 'Movie night vibes',focus:'center'
    },
    {
        url: 'images/4.jpg',
        caption: 'Movie night vibes',focus:'center'
    },
    {
        url: 'images/5.jpg',
        caption: 'Movie night vibes',focus:'center'
    },
    {
        url: 'images/6.jpg',
        caption: 'Movie night vibes',focus:'center'
    },
    {
        url: 'images/7.jpg',
        caption: 'Movie night vibes',focus:'center'
    },
    {
        url: 'images/8.jpg',
        caption: 'Movie night vibes',focus:'center'
    }
];

// ============ STATE ============
let allMovies = [];       // Combined: personal JSON + OMDb data
let filteredMovies = [];  // After search/filter/sort

// ============ INIT ============
document.addEventListener('DOMContentLoaded', init);

async function init() {
    try {
        // 1. Load personal movie data from JSON
        const response = await fetch('movies.json');
        const personalData = await response.json();

        // 2. Fetch OMDb data for each movie
        allMovies = await Promise.all(personalData.map(fetchMovieData));

        // 3. Populate filters
        populateFilters();

        // 4. Render everything
        filteredMovies = [...allMovies];
        sortMovies('recent');
        renderSlider();
        renderFilmstrip();
        renderMovies();
        updateStats();
        updateCounter();
        updateHoursCounter();

        // 5. Setup event listeners
        setupEventListeners();

        // 6. Hide loading
        setTimeout(() => {
            document.getElementById('loadingOverlay').classList.add('hidden');
        }, 600);

    } catch (error) {
        console.error('Failed to initialize:', error);
        document.getElementById('loadingOverlay').innerHTML = `
            <div class="loading-spinner">
                <p style="color: #e06848;">Error loading movies. Check console for details.</p>
                <p style="color: #565b73; margin-top: 8px; font-size: 0.8rem;">${error.message}</p>
            </div>
        `;
    }
}

// ============ FETCH OMDb DATA ============
async function fetchMovieData(movie) {
    const merged = { ...movie };

    // Auto-generate imdb_link if missing
    if (!merged.imdb_link && merged.imdb_id) {
        merged.imdb_link = `https://www.imdb.com/title/${merged.imdb_id}/`;
    }

    // Default missing fields
    if (merged.personal_rating === undefined) merged.personal_rating = 0;
    if (!merged.mood_labels) merged.mood_labels = [];
    if (!merged.comments) merged.comments = "";
    if (merged.rewatch_count === undefined) merged.rewatch_count = 0;
    if (!merged.watch_date) merged.watch_date = "";
    if (!merged.watched_with) merged.watched_with = [];
    if (merged.watch_location === undefined) merged.watch_location = 0;

    // If no API key is set, use placeholder data
    if (OMDB_API_KEY === 'YOUR_API_KEY_HERE') {
        // Sample runtimes for demo hours counter
        const sampleRuntimes = {
            'tt0111161': '142 min', 'tt0068646': '175 min', 'tt0468569': '152 min',
            'tt0109830': '142 min', 'tt0137523': '139 min', 'tt0120737': '178 min',
            'tt0816692': '169 min', 'tt0110912': '154 min', 'tt0167260': '201 min',
            'tt1375666': '148 min'
        };
        const defaultName = movie.name || 'Unknown Movie';
        return {
            ...merged,
            name: defaultName,
            poster: 'https://via.placeholder.com/300x450/131620/565b73?text=' + encodeURIComponent(defaultName),
            genre: 'Drama, Thriller',
            language: 'English',
            country: 'United States',
            year: '2024',
            runtime: sampleRuntimes[movie.imdb_id] || '120 min',
            director: 'N/A',
            actors: 'N/A',
            imdb_rating: '8.5',
            plot: 'Add your OMDb API key to auto-fetch movie data.'
        };
    }

    try {
        const res = await fetch(`${OMDB_BASE}&i=${movie.imdb_id}&plot=short`);
        const data = await res.json();

        if (data.Response === 'True') {
            // If name is missing in json, use OMDb Title
            if (!merged.name) {
                merged.name = data.Title || 'Unknown Movie';
            }
            merged.poster = data.Poster !== 'N/A' ? data.Poster : null;
            merged.genre = data.Genre || 'N/A';
            merged.language = data.Language || 'N/A';
            merged.country = data.Country || 'N/A';
            merged.year = data.Year || 'N/A';
            merged.runtime = data.Runtime || 'N/A';
            merged.director = data.Director || 'N/A';
            merged.actors = data.Actors || 'N/A';
            merged.imdb_rating = data.imdbRating || 'N/A';
            merged.plot = data.Plot || '';
        } else {
            if (!merged.name) merged.name = 'Unknown Movie';
            merged.poster = null;
            merged.imdb_rating = 'N/A';
            merged.genre = merged.language = merged.country = merged.year = merged.runtime = 'N/A';
        }
    } catch (err) {
        console.warn(`OMDb fetch failed for ${movie.imdb_id}:`, err);
        if (!merged.name) merged.name = 'Unknown Movie';
        merged.poster = null;
        merged.imdb_rating = 'N/A';
        merged.genre = merged.language = merged.country = merged.year = merged.runtime = 'N/A';
    }

    return merged;
}

// ============ POPULATE FILTERS ============
function populateFilters() {
    const genres = new Set();
    const countries = new Set();
    const years = new Set();

    allMovies.forEach(m => {
        if (m.genre && m.genre !== 'N/A') {
            m.genre.split(',').forEach(g => genres.add(g.trim()));
        }
        if (m.country && m.country !== 'N/A') {
            m.country.split(',').forEach(c => countries.add(c.trim()));
        }
        if (m.year && m.year !== 'N/A') {
            years.add(m.year);
        }
    });

    fillSelect('genreFilter', [...genres].sort());
    fillSelect('countryFilter', [...countries].sort());
    fillSelect('yearFilter', [...years].sort((a, b) => b - a));
}

function fillSelect(id, items) {
    const sel = document.getElementById(id);
    items.forEach(item => {
        const opt = document.createElement('option');
        opt.value = item;
        opt.textContent = item;
        sel.appendChild(opt);
    });
}

// ============ RENDER SLIDER ============
function renderSlider() {
    const track = document.getElementById('sliderTrack');
    const recent = [...allMovies]
        .sort((a, b) => {
            const dateA = new Date(a.watch_date);
            const dateB = new Date(b.watch_date);
            const timeA = isNaN(dateA) ? 0 : dateA.getTime();
            const timeB = isNaN(dateB) ? 0 : dateB.getTime();
            return timeB - timeA;
        })
        .slice(0, 8);

    track.innerHTML = recent.map(m => `
        <a class="slider-card" href="${m.imdb_link}" target="_blank" title="${m.name}">
            <img src="${m.poster || `https://via.placeholder.com/200x280/131620/565b73?text=${encodeURIComponent(m.name)}`}" 
                 alt="${m.name}" loading="lazy"
                 onerror="this.src='https://via.placeholder.com/200x280/131620/565b73?text=${encodeURIComponent(m.name)}'">
            <div class="slider-card-overlay">
                <div class="slider-card-title">${m.name}</div>
                <div class="slider-card-meta">★ ${m.imdb_rating} · ${m.year || ''}</div>
            </div>
        </a>
    `).join('');

    // Slider navigation
    document.getElementById('sliderPrev').addEventListener('click', () => {
        track.scrollBy({ left: -220, behavior: 'smooth' });
    });
    document.getElementById('sliderNext').addEventListener('click', () => {
        track.scrollBy({ left: 220, behavior: 'smooth' });
    });
}

// ============ RENDER MOVIES ============
function renderMovies() {
    const container = document.getElementById('movieContainer');
    const noResults = document.getElementById('noResults');

    if (filteredMovies.length === 0) {
        container.innerHTML = '';
        noResults.style.display = 'block';
        return;
    }

    noResults.style.display = 'none';

    // Group by release year
    const groups = {};
    filteredMovies.forEach(m => {
        const releaseYear = m.year && m.year !== 'N/A' ? m.year : 'Unknown';
        if (!groups[releaseYear]) groups[releaseYear] = [];
        groups[releaseYear].push(m);
    });

    // Sort year groups descending
    const sortedYears = Object.keys(groups).sort((a, b) => b - a);

    container.innerHTML = sortedYears.map(year => `
        <div class="year-group">
            <div class="year-header">
                <span class="year-label">${year}</span>
                <div class="year-line"></div>
                <span class="year-count">${groups[year].length} film${groups[year].length > 1 ? 's' : ''}</span>
            </div>
            ${groups[year].map((m, idx) => renderMovieRow(m, idx)).join('')}
        </div>
    `).join('');
}

function renderMovieRow(m, idx) {
    const posterUrl = m.poster || `https://via.placeholder.com/80x140/131620/565b73?text=No+Poster`;
    const genres = m.genre && m.genre !== 'N/A' ? m.genre.split(',').map(g => `<span class="meta-chip genre-chip">${g.trim()}</span>`).join('') : '';
    const country = m.country && m.country !== 'N/A' ? `<span class="meta-chip country-chip">${m.country.split(',')[0].trim()}</span>` : '';
    const language = m.language && m.language !== 'N/A' ? `<span class="meta-chip lang-chip">${m.language.split(',')[0].trim()}</span>` : '';
    const yearChip = m.year && m.year !== 'N/A' ? `<span class="meta-chip year-chip">${m.year}</span>` : '';
    const runtimeChip = m.runtime && m.runtime !== 'N/A' ? `<span class="meta-chip runtime-chip">${m.runtime}</span>` : '';

    const moodTags = (m.mood_labels || []).map(mood => `<span class="mood-tag" data-mood="${mood}">${mood}</span>`).join('');

    const watchDate = m.watch_date ? formatDate(m.watch_date) : '';
    
    let watchedWith = '';
    if (m.watched_with && m.watched_with.length > 0) {
        if (m.watched_with.length === 1 && (m.watched_with[0] === 0 || m.watched_with[0] === '0')) {
            watchedWith = 'Alone';
        } else {
            watchedWith = m.watched_with.join(', ');
        }
    }

    const watchLocationIcon = m.watch_location === 1 ? '🍿' : '🏠';
    const watchLocationText = m.watch_location === 1 ? 'Cinema Hall' : 'Home';

    return `
        <div class="movie-row" style="animation-delay: ${idx * 0.06}s">
            <div class="movie-poster-col">
                <img src="${posterUrl}" alt="${m.name}" loading="lazy"
                     onerror="this.src='https://via.placeholder.com/80x140/131620/565b73?text=N/A'">
            </div>
            <div class="movie-details-col">
                <div class="movie-top">
                    <div class="movie-title-group">
                        <h3 class="movie-title">
                            <a href="${m.imdb_link}" target="_blank" rel="noopener">${m.name}</a>
                        </h3>
                        <div class="movie-meta-line">
                            ${yearChip}${genres}${country}${language}${runtimeChip}
                        </div>
                    </div>
                    <div class="movie-ratings">
                        <div class="rating-badge imdb">
                            <span class="rating-source">IMDb</span>
                            <span class="rating-value">${m.imdb_rating}</span>
                        </div>
                        <div class="rating-badge personal">
                            <span class="rating-source">Mine</span>
                            <span class="rating-value">${m.personal_rating}</span>
                        </div>
                    </div>
                </div>

                ${moodTags || watchDate || watchedWith || m.rewatch_count !== undefined || m.watch_location !== undefined ? `
                <div class="movie-personal">
                    ${moodTags}
                    ${moodTags && (watchDate || watchedWith || m.rewatch_count !== undefined || m.watch_location !== undefined) ? '<span class="personal-divider"></span>' : ''}
                    ${watchDate ? `<span class="personal-info"><span class="info-icon">📅</span> ${watchDate}</span>` : ''}
                    ${m.rewatch_count !== undefined ? `<span class="personal-info"><span class="info-icon">🔁</span> <strong>${m.rewatch_count}x</strong> rewatched</span>` : ''}
                    ${watchedWith ? `<span class="personal-info"><span class="info-icon">${watchedWith === 'Alone' ? '👤' : '👥'}</span> ${watchedWith}</span>` : ''}
                    ${m.watch_location !== undefined ? `<span class="personal-info"><span class="info-icon">${watchLocationIcon}</span> ${watchLocationText}</span>` : ''}
                </div>
                ` : ''}

                ${m.comments ? `
                <div class="movie-comment">
                    <span class="comment-icon">💬</span>
                    <p class="comment-text">"${m.comments}"</p>
                </div>
                ` : ''}
            </div>
        </div>
    `;
}

// ============ SORTING ============
function sortMovies(criteria) {
    switch (criteria) {
        case 'recent':
            filteredMovies.sort((a, b) => {
                const dateA = new Date(a.watch_date);
                const dateB = new Date(b.watch_date);
                const timeA = isNaN(dateA) ? 0 : dateA.getTime();
                const timeB = isNaN(dateB) ? 0 : dateB.getTime();
                return timeB - timeA;
            });
            break;
        case 'imdb_desc':
            filteredMovies.sort((a, b) => parseFloat(b.imdb_rating || 0) - parseFloat(a.imdb_rating || 0));
            break;
        case 'imdb_asc':
            filteredMovies.sort((a, b) => parseFloat(a.imdb_rating || 0) - parseFloat(b.imdb_rating || 0));
            break;
        case 'personal_desc':
            filteredMovies.sort((a, b) => (b.personal_rating || 0) - (a.personal_rating || 0));
            break;
        case 'personal_asc':
            filteredMovies.sort((a, b) => (a.personal_rating || 0) - (b.personal_rating || 0));
            break;
        case 'year_desc':
            filteredMovies.sort((a, b) => parseInt(b.year || 0) - parseInt(a.year || 0));
            break;
        case 'year_asc':
            filteredMovies.sort((a, b) => parseInt(a.year || 0) - parseInt(b.year || 0));
            break;
        case 'name_asc':
            filteredMovies.sort((a, b) => a.name.localeCompare(b.name));
            break;
    }
}

// ============ FILTERING ============
function applyFilters() {
    const search = document.getElementById('searchInput').value.toLowerCase().trim();
    const genre = document.getElementById('genreFilter').value;
    const country = document.getElementById('countryFilter').value;
    const year = document.getElementById('yearFilter').value;
    const sort = document.getElementById('sortSelect').value;

    filteredMovies = allMovies.filter(m => {
        // Search
        if (search) {
            const haystack = `${m.name} ${m.genre} ${m.director} ${m.actors} ${m.comments} ${m.mood_labels?.join(' ')} ${m.watched_with?.join(' ')}`.toLowerCase();
            if (!haystack.includes(search)) return false;
        }

        // Genre
        if (genre !== 'all') {
            if (!m.genre || !m.genre.includes(genre)) return false;
        }

        // Country
        if (country !== 'all') {
            if (!m.country || !m.country.includes(country)) return false;
        }

        // Year (release year)
        if (year !== 'all') {
            if (m.year !== year) return false;
        }

        return true;
    });

    sortMovies(sort);
    renderMovies();
}

// ============ EVENT LISTENERS ============
function setupEventListeners() {
    // Search with debounce
    let searchTimeout;
    document.getElementById('searchInput').addEventListener('input', () => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(applyFilters, 250);
    });

    // Sort & Filters
    document.getElementById('sortSelect').addEventListener('change', applyFilters);
    document.getElementById('genreFilter').addEventListener('change', applyFilters);
    document.getElementById('countryFilter').addEventListener('change', applyFilters);
    document.getElementById('yearFilter').addEventListener('change', applyFilters);
}

// ============ STATS ============
function updateStats() {
    const total = allMovies.length;
    const imdbRatings = allMovies.filter(m => m.imdb_rating && m.imdb_rating !== 'N/A').map(m => parseFloat(m.imdb_rating));
    const personalRatings = allMovies.filter(m => m.personal_rating).map(m => m.personal_rating);
    const totalRewatches = allMovies.reduce((sum, m) => sum + (m.rewatch_count || 0), 0);

    const genres = new Set();
    allMovies.forEach(m => {
        if (m.genre && m.genre !== 'N/A') {
            m.genre.split(',').forEach(g => genres.add(g.trim()));
        }
    });

    document.getElementById('statTotal').textContent = total;
    document.getElementById('statAvgImdb').textContent = imdbRatings.length > 0
        ? (imdbRatings.reduce((a, b) => a + b, 0) / imdbRatings.length).toFixed(1)
        : '—';
    document.getElementById('statAvgPersonal').textContent = personalRatings.length > 0
        ? (personalRatings.reduce((a, b) => a + b, 0) / personalRatings.length).toFixed(1)
        : '—';
    document.getElementById('statRewatches').textContent = totalRewatches;
    document.getElementById('statGenres').textContent = genres.size;
}

function updateCounter() {
    document.getElementById('totalMovies').textContent = allMovies.length;
}

// ============ FILM STRIP MEMORIES ============
function renderFilmstrip() {
    const track = document.getElementById('filmstripTrack');
    if (!track || memoryPhotos.length === 0) return;

    // Double the photos for seamless infinite scroll
    const allPhotos = [...memoryPhotos, ...memoryPhotos];

    const framesHTML = allPhotos.map(photo => `
        <div class="filmstrip-frame">
            <img src="${photo.url}" alt="${photo.caption}" loading="lazy" style="object-position: ${photo.focus || 'center'}"
                 onerror="this.parentElement.style.display='none'">
            <div class="filmstrip-frame-overlay">
                <div class="filmstrip-frame-caption">${photo.caption}</div>
            </div>
        </div>
    `).join('');

    track.innerHTML = `<div class="filmstrip-scroll">${framesHTML}</div>`;

    // Adjust animation duration based on number of photos
    const scrollEl = track.querySelector('.filmstrip-scroll');
    if (scrollEl) {
        const duration = memoryPhotos.length * 3; // 3 seconds per photo
        scrollEl.style.animationDuration = `${duration}s`;
    }
}

// ============ HOURS COUNTER ============
function updateHoursCounter() {
    let totalMinutes = 0;

    allMovies.forEach(m => {
        if (m.runtime && m.runtime !== 'N/A') {
            // runtime is like "142 min"
            const mins = parseInt(m.runtime);
            if (!isNaN(mins)) {
                // Multiply by (rewatch_count + 1) to account for rewatches
                const watches = (m.rewatch_count || 0) + 1;
                totalMinutes += mins * watches;
            }
        }
    });

    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;

    document.getElementById('totalHours').textContent = hours;
    document.getElementById('totalMins').textContent = mins;
}

// ============ HELPERS ============
function formatDate(dateStr) {
    if (dateStr.toLowerCase() === "can't remember") return "Can't remember";
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}
