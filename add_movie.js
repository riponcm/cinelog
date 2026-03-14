const fs = require('fs');
const https = require('https');
const readline = require('readline');

// The OMDb API key from your script.js
const OMDB_API_KEY = 'd91eb2b5';  // Change this if you ever change it in script.js
const MOVIES_FILE_PATH = './movies.json';

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const askQuestion = (query) => new Promise((resolve) => rl.question(query, resolve));

function fetchMovieData(imdbId) {
    return new Promise((resolve, reject) => {
        const url = `https://www.omdbapi.com/?apikey=${OMDB_API_KEY}&i=${imdbId}`;
        https.get(url, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    const parsed = JSON.parse(data);
                    if (parsed.Response === 'False') {
                        reject(new Error(parsed.Error));
                    } else {
                        resolve(parsed);
                    }
                } catch (e) {
                    reject(e);
                }
            });
        }).on('error', err => reject(err));
    });
}

async function addMovie() {
    console.log('\n--- 🎬 Add a Movie to CineLog ---\n');

    try {
        // Read existing movies
        let movies = [];
        if (fs.existsSync(MOVIES_FILE_PATH)) {
            const rawData = fs.readFileSync(MOVIES_FILE_PATH, 'utf-8');
            movies = JSON.parse(rawData);
        }

        // 1. Get IMDb ID
        const imdbId = await askQuestion('Enter IMDb ID (e.g. tt0068646): ');
        if (!imdbId.trim()) {
            console.log('Error: IMDb ID is required!');
            process.exit(1);
        }

        console.log(`\nFetching details for ${imdbId} from OMDb...\n`);
        const omdbData = await fetchMovieData(imdbId.trim());
        
        console.log(`Found: ${omdbData.Title} (${omdbData.Year})`);

        // Calculate next ID
        const nextId = movies.length > 0 ? Math.max(...movies.map(m => m.id || 0)) + 1 : 1;

        // Auto-fields
        const newMovie = {
            id: nextId,
            imdb_id: imdbId.trim(),
            name: omdbData.Title,
            imdb_link: `https://www.imdb.com/title/${imdbId.trim()}/`,
            personal_rating: 0,
            mood_labels: [],
            comments: "",
            rewatch_count: 0,
            watch_date: "",
            watched_with: []
        };

        // 2. Personal Rating
        const ratingStr = await askQuestion('Personal Rating (e.g. 9.5): ');
        newMovie.personal_rating = ratingStr ? parseFloat(ratingStr) : 0;

        // 3. Mood Labels
        const moodsStr = await askQuestion('Mood Labels (comma separated, e.g. Intense, Classic, Dark): ');
        if (moodsStr.trim()) {
            newMovie.mood_labels = moodsStr.split(',').map(m => m.trim());
        }

        // 4. Comments
        newMovie.comments = await askQuestion('Comments (What did you think?): ');

        // 5. Rewatch Count
        const rewatchStr = await askQuestion('Rewatch Count (0 if first time): ');
        newMovie.rewatch_count = rewatchStr ? parseInt(rewatchStr) : 0;

        // 6. Watch Date
        const today = new Date().toISOString().split('T')[0];
        const dateStr = await askQuestion(`Watch Date (Hit enter for today: ${today}): `);
        newMovie.watch_date = dateStr.trim() ? dateStr.trim() : today;

        // 7. Watched With
        const watchedWithStr = await askQuestion('Watched With (comma separated names): ');
        if (watchedWithStr.trim()) {
            newMovie.watched_with = watchedWithStr.split(',').map(n => n.trim());
        }

        // Save
        movies.push(newMovie);
        fs.writeFileSync(MOVIES_FILE_PATH, JSON.stringify(movies, null, 2), 'utf-8');

        console.log(`\n✅ Successfully added "${newMovie.name}" to movies.json!`);

    } catch (err) {
        console.error('\n❌ Error:', err.message);
    } finally {
        rl.close();
    }
}

addMovie();
