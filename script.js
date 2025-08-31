class MovieExplorer {
    constructor() {
        this.API_KEY = "3da2f8dc7532ed075bb7b7081538b13d"; // ← put your TMDB key here
        this.BASE_URL = "https://api.themoviedb.org/3";
        this.IMAGE_BASE_URL = "https://image.tmdb.org/t/p/w500";
        this.FALLBACK_IMAGE =
            'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjgwIiBoZWlnaHQ9IjMwMCIgdmlld0JveD0iMCAwIDI4MCAzMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIyODAiIGhlaWdodD0iMzAwIiBmaWxsPSIjMzMzIi8+Cjx0ZXh0IHg9IjE0MCIgeT0iMTUwIiBmaWxsPSIjNjY2IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iLjNlbSI+Tm8gSW1hZ2U8L3RleHQ+Cjwvc3ZnPg==';

        this.genres = {};             // { id: "Action", ... }
        this.currentPage = 1;
        this.isSearching = false;
        this.currentFilters = { genre: "", year: "", sort: "" };

        this.init();
    }

    async init() {
        this.setupEventListeners();
        await this.loadGenres();
        this.setupYearFilter();
        await this.loadTrendingMovies();
        await this.loadRandomMovies();
    }

    setupEventListeners() {
        const searchInput  = document.getElementById("searchInput");
        const genreFilter  = document.getElementById("genreFilter");
        const yearFilter   = document.getElementById("yearFilter");
        const sortFilter   = document.getElementById("sortFilter");
        const clearBtn     = document.getElementById("clearBtn");
        const trendingPrev = document.getElementById("trendingPrev");
        const trendingNext = document.getElementById("trendingNext");

        let searchTimeout;
        searchInput.addEventListener("input", (e) => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => this.handleSearch(e.target.value), 500);
        });

        genreFilter.addEventListener("change", () => this.handleFilterChange());
        yearFilter.addEventListener("change",  () => this.handleFilterChange());
        sortFilter.addEventListener("change",  () => this.handleFilterChange());
        clearBtn.addEventListener("click",     () => this.clearFilters());

        trendingPrev.addEventListener("click", () => this.scrollCarousel("trendingCarousel", "prev"));
        trendingNext.addEventListener("click", () => this.scrollCarousel("trendingCarousel", "next"));
    }

    async loadGenres() {
        try {
            const res  = await fetch(`${this.BASE_URL}/genre/movie/list?api_key=${this.API_KEY}`);
            const data = await res.json();
            if (!data.genres) return;

            this.genres = data.genres.reduce((acc, g) => (acc[g.id] = g.name, acc), {});
            const genreSelect = document.getElementById("genreFilter");
            data.genres.forEach((g) => {
                const opt = document.createElement("option");
                opt.value = g.id;
                opt.textContent = g.name;
                genreSelect.appendChild(opt);
            });
        } catch (e) {
            console.error("Error loading genres:", e);
        }
    }

    setupYearFilter() {
        const yearSelect  = document.getElementById("yearFilter");
        const currentYear = new Date().getFullYear();
        for (let year = currentYear; year >= 1990; year--) {
            const opt = document.createElement("option");
            opt.value = year;
            opt.textContent = year;
            yearSelect.appendChild(opt);
        }
    }

    async loadTrendingMovies() {
        try {
            const res  = await fetch(`${this.BASE_URL}/trending/movie/week?api_key=${this.API_KEY}`);
            const data = await res.json();
            const trendingMovies = (data.results || []).slice(0, 10);
            this.displayTrendingMovies(trendingMovies);
        } catch (e) {
            console.error("Error loading trending movies:", e);
            document.getElementById("trendingCarousel").innerHTML =
                '<div class="error">Failed to load trending movies</div>';
        }
    }

    displayTrendingMovies(movies, containerId = "trendingCarousel") {
        const el = document.getElementById(containerId);
        if (!el) return;
        el.innerHTML = movies.map((m, i) => this.createTrendingCard(m, i + 1)).join("");
    }

    createTrendingCard(movie, rank) {
        const poster = movie.poster_path ? `${this.IMAGE_BASE_URL}${movie.poster_path}` : this.FALLBACK_IMAGE;
        const rating = movie.vote_average ? movie.vote_average.toFixed(1) : "N/A";
        const year   = movie.release_date ? new Date(movie.release_date).getFullYear() : "TBA";
        const genres = movie.genre_ids && movie.genre_ids.length ? movie.genre_ids
            .slice(0, 2)
            .map((id) => this.genres[id])
            .filter(Boolean)
            .join(", ") : "N/A";

        return `
        <div class="trending-card">
            <img src="${poster}" alt="${movie.title}" class="movie-poster"
                 loading="lazy" onerror="this.src='${this.FALLBACK_IMAGE}'" />
            <div class="trending-rank">${rank}</div>
            <div class="trending-overlay">
                <div class="trending-title">${movie.title}</div>
                <div class="trending-details">
                    <span class="trending-year">${year}</span>
                    <span class="trending-rating">⭐ ${rating}</span>
                </div>
                <div class="trending-genres">${genres}</div>
            </div>
        </div>`;
    }

    async loadRandomMovies() {
        try {
            const randomPage = Math.floor(Math.random() * 10) + 1;
            let url = `${this.BASE_URL}/discover/movie?api_key=${this.API_KEY}&page=${randomPage}`;
            if (this.currentFilters.sort)  url += `&sort_by=${this.currentFilters.sort}`;
            if (this.currentFilters.genre) url += `&with_genres=${this.currentFilters.genre}`; // ← fixed

            const res  = await fetch(url);
            const data = await res.json();
            this.displayMovies(data.results || [], "moviesGrid");
        } catch (e) {
            console.error("Error loading random movies", e);
            document.getElementById("moviesGrid").innerHTML =
                '<div class="error">Failed to load movies. Please try again.</div>';
        }
    }

    displayMovies(movies, containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;

        if (!movies || movies.length === 0) {
            container.innerHTML = `
                <div class="no-results">
                    <h2>🔍 No movies found</h2>
                    <p>Try adjusting your search or filters.</p>
                </div>`;
            return;
        }
        container.innerHTML = movies.map((m) => this.createMovieCard(m)).join("");
    }

    createMovieCard(movie) {
        const poster = movie.poster_path ? `${this.IMAGE_BASE_URL}${movie.poster_path}` : this.FALLBACK_IMAGE;
        const rating = movie.vote_average ? movie.vote_average.toFixed(1) : "N/A";
        const year   = movie.release_date ? new Date(movie.release_date).getFullYear() : "TBA";
        const desc   = movie.overview || "No description available.";
        const genres = movie.genre_ids && movie.genre_ids.length ? movie.genre_ids
            .slice(0, 2)
            .map((id) => this.genres[id])
            .filter(Boolean)
            .join(", ") : "N/A";

        return `
        <div class="movie-card">
            <img src="${poster}" alt="${movie.title}" class="movie-poster"
                 loading="lazy" onerror="this.src='${this.FALLBACK_IMAGE}'" />
            <div class="movie-info">
                <div class="movie-title">${movie.title}</div>
                <div class="movie-details">
                    <span class="movie-year">${year}</span>
                    <span class="movie-rating">⭐ ${rating}</span>
                </div>
                <div class="movie-genres">${genres}</div>
                <div class="movie-description">${desc}</div>
            </div>
        </div>`;
    }

    async handleSearch(query) {
        const q = query.trim();
        const clearBtn        = document.getElementById("clearBtn");
        const sectionTitle    = document.getElementById("randomSectionTitle");
        const trendingSection = document.getElementById("trendingSection");

        if (q === "") {
            this.isSearching = false;
            clearBtn.classList.remove("show");
            sectionTitle.textContent = "🎬 Discover Movies";
            trendingSection.style.display = "block";
            await this.loadTrendingMovies();
            await this.loadRandomMovies();
            return;
        }

        this.isSearching = true;
        clearBtn.classList.add("show");
        sectionTitle.textContent = `🔍 Search Results for "${q}"`;
        trendingSection.style.display = "none";

        try {
            document.getElementById("moviesGrid").innerHTML = '<div class="loading">Searching movies...</div>';

            let url = `${this.BASE_URL}/search/movie?api_key=${this.API_KEY}&query=${encodeURIComponent(q)}&page=1`;
            if (this.currentFilters.year) url += `&primary_release_year=${this.currentFilters.year}`;

            const res  = await fetch(url);
            const data = await res.json();

            let results = data.results || [];
            if (this.currentFilters.genre) {
                const g = parseInt(this.currentFilters.genre, 10);
                results = results.filter((m) => (m.genre_ids || []).includes(g));
            }
            if (this.currentFilters.sort) {
                results = this.sortMovies(results, this.currentFilters.sort);
            }
            this.displayMovies(results, "moviesGrid");
        } catch (e) {
            console.error("Error searching movies", e);
            document.getElementById("moviesGrid").innerHTML =
                '<div class="error">Search failed. Please try again.</div>';
        }
    }

    // Supports multiple synonymous values
    sortMovies(movies, sortBy) {
        switch (sortBy) {
            case "popularity.desc":
                return [...movies].sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
            case "vote_average.desc":
            case "rating.desc":
                return [...movies].sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0));
            case "release_date.desc":
            case "primary_release_date.desc":
                return [...movies].sort((a, b) => new Date(b.release_date || 0) - new Date(a.release_date || 0));
            case "title.asc":
            case "az":
                return [...movies].sort((a, b) => (a.title || "").localeCompare(b.title || ""));
            default:
                return movies;
        }
    }

    clearFilters() {
        const trendingSection = document.getElementById("trendingSection");
        this.currentFilters = { genre: "", year: "", sort: "" };

        document.getElementById("searchInput").value = "";
        document.getElementById("genreFilter").value = "";
        document.getElementById("yearFilter").value = "";
        document.getElementById("sortFilter").value = "";
        document.getElementById("clearBtn").classList.remove("show");
        document.getElementById("randomSectionTitle").textContent = "🎬 Discover Movies";

        this.isSearching = false;
        trendingSection.style.display = "block";
        this.loadTrendingMovies();
        this.loadRandomMovies();
    }

    scrollCarousel(id, dir) {
        const el = document.getElementById(id);
        if (!el) return;
        const amount = 400;
        el.scrollBy({ left: dir === "next" ? amount : -amount, behavior: "smooth" });
    }

    async handleFilterChange() {
        const searchInput  = document.getElementById("searchInput");
        const genreFilter  = document.getElementById("genreFilter");
        const yearFilter   = document.getElementById("yearFilter");
        const sortFilter   = document.getElementById("sortFilter");
        const clearBtn     = document.getElementById("clearBtn");
        const trendingSection = document.getElementById("trendingSection");

        this.currentFilters = {
            genre: genreFilter.value,
            year:  yearFilter.value,
            sort:  sortFilter.value,
        };

        if (this.currentFilters.genre || this.currentFilters.year || this.currentFilters.sort || searchInput.value.trim()) {
            clearBtn.classList.add("show");
        } else {
            clearBtn.classList.remove("show");
        }

        if (searchInput.value.trim()) {
            trendingSection.style.display = "none";
            await this.handleSearch(searchInput.value.trim());
        } else {
            if (this.currentFilters.genre || this.currentFilters.year || this.currentFilters.sort) {
                trendingSection.style.display = "none";
                document.getElementById("randomSectionTitle").textContent = "🎬 Filtered Movies";
                await this.loadFilteredMovies();
            } else {
                trendingSection.style.display = "block";
                document.getElementById("randomSectionTitle").textContent = "🎬 Discover Movies";
                await this.loadRandomMovies();
            }
        }
    }

    async loadFilteredMovies() {
        try {
            document.getElementById("moviesGrid").innerHTML = '<div class="loading">Loading filtered movies...</div>';
            let url = `${this.BASE_URL}/discover/movie?api_key=${this.API_KEY}&page=1`;
            if (this.currentFilters.genre) url += `&with_genres=${this.currentFilters.genre}`;
            if (this.currentFilters.year)  url += `&primary_release_year=${this.currentFilters.year}`;
            if (this.currentFilters.sort)  url += `&sort_by=${this.currentFilters.sort}`;

            const res  = await fetch(url);
            const data = await res.json();
            this.displayMovies(data.results || [], "moviesGrid");
        } catch (e) {
            console.error("Error loading filtered movies", e);
            document.getElementById("moviesGrid").innerHTML =
                '<div class="error">Failed to load filtered movies</div>';
        }
    }
}

document.addEventListener("DOMContentLoaded", () => new MovieExplorer());
