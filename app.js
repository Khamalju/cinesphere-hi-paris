// CineSphere - Application Logic

// Application State
const state = {
    movies: [],          // Original parsed data
    filteredMovies: [],  // Data after applying filters
    genresList: [],      // Unique genres with counts
    languagesList: [],   // Unique languages
    
    // Active Filters
    activeTab: 'explorer',
    selectedGenreView: null,
    searchQuery: '',
    selectedGenres: new Set(),
    minYear: 1902,
    maxYear: 2024,
    minRating: 0.0,
    selectedLanguage: 'all',
    
    // Sort & Pagination
    sortKey: 'Popularity',
    sortOrder: 'desc',
    currentPage: 1,
    pageSize: 24,
    viewMode: 'grid',    // 'grid' or 'list'
    
    // Chart instances (to update dynamically)
    charts: {
        genres: null,
        ratings: null,
        years: null,
        correlation: null
    },
    
    // Carousel State
    carouselMovies: [],
    carouselCurrentIndex: 0,
    carouselTimer: null,
    
    // Explorer Carousel State
    explorerCarouselMovies: [],
    explorerCarouselCurrentIndex: 0,
    explorerCarouselTimer: null
};

// DOM Elements
const elements = {
    loadingOverlay: document.getElementById('loading-overlay'),
    globalSearch: document.getElementById('global-search'),
    clearSearch: document.getElementById('clear-search'),
    pageTitle: document.getElementById('page-title'),
    pageSubtitle: document.getElementById('page-subtitle'),
    
    // Tab contents
    tabDashboard: document.getElementById('tab-dashboard'),
    tabExplorer: document.getElementById('tab-explorer'),
    heroCarousel: document.getElementById('hero-carousel'),
    explorerCarousel: document.getElementById('explorer-carousel'),
    navBtns: document.querySelectorAll('.nav-btn'),
    
    // KPIs
    kpiTotalMovies: document.getElementById('kpi-total-movies'),
    kpiAvgRating: document.getElementById('kpi-avg-rating'),
    kpiAvgPopularity: document.getElementById('kpi-avg-popularity'),
    kpiMainLang: document.getElementById('kpi-main-lang'),
    
    // Explorer & Filters
    resetFilters: document.getElementById('reset-filters'),
    genresFilterList: document.getElementById('genres-filter-list'),
    yearRangeLabel: document.getElementById('year-range-label'),
    filterYearMin: document.getElementById('filter-year-min'),
    filterYearMax: document.getElementById('filter-year-max'),
    ratingLabel: document.getElementById('rating-label'),
    filterRatingMin: document.getElementById('filter-rating-min'),
    filterLanguage: document.getElementById('filter-language'),
    sortKey: document.getElementById('sort-key'),
    sortOrder: document.getElementById('sort-order'),
    filteredCount: document.getElementById('filtered-count'),
    totalCount: document.getElementById('total-count'),
    viewGridBtn: document.getElementById('view-grid-btn'),
    viewListBtn: document.getElementById('view-list-btn'),
    moviesContainer: document.getElementById('movies-container'),
    
    // Pagination
    paginationPrev: document.getElementById('pagination-prev'),
    paginationNext: document.getElementById('pagination-next'),
    paginationInfo: document.getElementById('pagination-info'),
    
    // Modal
    movieModal: document.getElementById('movie-modal'),
    modalBackdrop: document.getElementById('modal-backdrop'),
    modalCloseBtn: document.getElementById('modal-close-btn'),
    modalBodyContent: document.getElementById('modal-body-content')
};

// Fallback Poster Image
const FALLBACK_POSTER = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300" viewBox="0 0 24 24" fill="none" stroke="%23374151" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-film"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 3v18"/><path d="M17 3v18"/><path d="M3 7h4"/><path d="M3 12h4"/><path d="M3 17h4"/><path d="M17 7h4"/><path d="M17 12h4"/><path d="M17 17h4"/></svg>';

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    setupEventListeners();
});

// Load and Parse CSV
function loadData() {
    Papa.parse('movies.csv', {
        download: true,
        header: true,
        skipEmptyLines: true,
        complete: function(results) {
            processParsedData(results.data);
            hideLoading();
            lucide.createIcons();
        },
        error: function(err) {
            console.error('Erreur lors du chargement du CSV:', err);
            alert('Impossible de charger le fichier movies.csv. Assurez-vous d\'exécuter l\'application via un serveur local (ex: python -m http.server).');
        }
    });
}

// Hide Loading Screen
function hideLoading() {
    elements.loadingOverlay.classList.add('hidden');
}

// Process Raw CSV Rows
function processParsedData(rawData) {
    state.movies = rawData.map((row, index) => {
        // Parse Genres
        const genres = row.Genre ? row.Genre.split(',').map(g => g.trim()).filter(g => g !== "") : [];
        
        // Parse Release Year
        let year = null;
        if (row.Release_Date) {
            const parts = row.Release_Date.split('-');
            if (parts.length > 0) {
                const parsedYear = parseInt(parts[0]);
                if (!isNaN(parsedYear)) year = parsedYear;
            }
        }
        
        // Float conversion
        const rating = row.Vote_Average ? parseFloat(row.Vote_Average) : 0.0;
        const popularity = row.Popularity ? parseFloat(row.Popularity) : 0.0;
        const voteCount = row.Vote_Count ? parseInt(row.Vote_Count) : 0;
        
        return {
            id: index,
            title: row.Title || 'Sans titre',
            overview: row.Overview || 'Aucun résumé disponible pour ce film.',
            releaseDate: row.Release_Date || '',
            year: year,
            popularity: popularity,
            voteCount: voteCount,
            voteAverage: rating,
            language: row.Original_Language ? row.Original_Language.trim() : 'unknown',
            genres: genres,
            posterUrl: row.Poster_Url || ''
        };
    }).filter(m => m.title !== 'Sans titre'); // Filter out empty garbage rows

    state.filteredMovies = [...state.movies];
    
    // Extract Unique Genres and Languages for filters
    extractFilterData();
    
    // Initial Render
    elements.totalCount.textContent = state.movies.length;
    populateLanguagesFilter();
    renderGenreChips();
    
    // Set slider bounds from data
    const validYears = state.movies.map(m => m.year).filter(y => y !== null);
    if (validYears.length > 0) {
        const minVal = Math.min(...validYears);
        const maxVal = Math.max(...validYears);
        elements.filterYearMin.min = minVal;
        elements.filterYearMin.value = minVal;
        elements.filterYearMax.max = maxVal;
        elements.filterYearMax.value = maxVal;
        state.minYear = minVal;
        state.maxYear = maxVal;
        elements.yearRangeLabel.textContent = `${minVal} - ${maxVal}`;
    }

    // Initialize Carousel of recent movies
    initHeroCarousel();
    
    // Initialize Carousel of top rated movies in Explorer
    initExplorerCarousel();

    applyFilters();
}

// Extract filter metadata (all unique genres/languages with counts)
function extractFilterData() {
    const genreCounts = {};
    const languageCounts = {};
    
    state.movies.forEach(movie => {
        movie.genres.forEach(g => {
            genreCounts[g] = (genreCounts[g] || 0) + 1;
        });
        if (movie.language) {
            languageCounts[movie.language] = (languageCounts[movie.language] || 0) + 1;
        }
    });
    
    // Genre list sorted by count descending
    state.genresList = Object.entries(genreCounts)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count);
        
    // Languages list sorted by count descending
    state.languagesList = Object.entries(languageCounts)
        .map(([code, count]) => ({ code, count }))
        .sort((a, b) => b.count - a.count);
}

// Render dynamic checkable genre chips in filter sidebar
function renderGenreChips() {
    elements.genresFilterList.innerHTML = '';
    state.genresList.forEach(genre => {
        const chip = document.createElement('button');
        chip.className = 'genre-chip';
        chip.dataset.genre = genre.name;
        chip.setAttribute('role', 'checkbox');
        chip.setAttribute('aria-checked', 'false');
        chip.setAttribute('aria-label', `Genre ${genre.name}, ${genre.count} films`);
        chip.innerHTML = `${genre.name} <span class="count" aria-hidden="true">${genre.count}</span>`;
        
        chip.addEventListener('click', () => {
            const isActive = state.selectedGenres.has(genre.name);
            if (isActive) {
                state.selectedGenres.delete(genre.name);
                chip.classList.remove('active');
                chip.setAttribute('aria-checked', 'false');
            } else {
                state.selectedGenres.add(genre.name);
                chip.classList.add('active');
                chip.setAttribute('aria-checked', 'true');
            }
            applyFilters();
        });
        elements.genresFilterList.appendChild(chip);
    });
}

// Populate languages drop-down
function populateLanguagesFilter() {
    elements.filterLanguage.innerHTML = '<option value="all">Toutes les langues</option>';
    
    // Mapping of ISO language codes to full names (for top languages)
    const langNames = {
        'en': 'Anglais (en)',
        'ja': 'Japonais (ja)',
        'es': 'Espagnol (es)',
        'fr': 'Français (fr)',
        'ko': 'Coréen (ko)',
        'zh': 'Chinois (zh)',
        'it': 'Italien (it)',
        'cn': 'Cantonnais (cn)',
        'ru': 'Russe (ru)',
        'de': 'Allemand (de)',
        'pt': 'Portugais (pt)',
        'hi': 'Hindi (hi)',
        'sv': 'Suédois (sv)',
        'it': 'Italien (it)'
    };
    
    state.languagesList.forEach(lang => {
        const name = langNames[lang.code] || `Autre (${lang.code})`;
        const option = document.createElement('option');
        option.value = lang.code;
        option.textContent = `${name} [${lang.count}]`;
        elements.filterLanguage.appendChild(option);
    });
}

// Setup Application Listeners
function setupEventListeners() {
    // Sidebar toggle (Collapsible sidebar)
    const sidebar = document.querySelector('.app-sidebar');
    const sidebarToggle = document.getElementById('sidebar-toggle');
    if (sidebarToggle && sidebar) {
        sidebarToggle.addEventListener('click', () => {
            const isCollapsed = sidebar.classList.toggle('collapsed');
            sidebarToggle.setAttribute('aria-expanded', !isCollapsed);
            
            // Set label and toggle icon
            if (isCollapsed) {
                sidebarToggle.setAttribute('aria-label', "Déployer la barre latérale");
            } else {
                sidebarToggle.setAttribute('aria-label', "Réduire la barre latérale");
            }
        });
    }

    // Theme Switcher (Clair / Sombre)
    const themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
        // Load initial theme
        const savedTheme = localStorage.getItem('theme') || 'dark';
        if (savedTheme === 'light') {
            document.body.classList.add('light-theme');
            themeToggle.querySelector('.sun-icon').style.display = 'none';
            themeToggle.querySelector('.moon-icon').style.display = 'block';
            themeToggle.setAttribute('aria-label', "Basculer vers le mode sombre");
        }
        
        themeToggle.addEventListener('click', () => {
            const isLight = document.body.classList.toggle('light-theme');
            const sunIcon = themeToggle.querySelector('.sun-icon');
            const moonIcon = themeToggle.querySelector('.moon-icon');
            
            if (isLight) {
                localStorage.setItem('theme', 'light');
                sunIcon.style.display = 'none';
                moonIcon.style.display = 'block';
                themeToggle.setAttribute('aria-label', "Basculer vers le mode sombre");
            } else {
                localStorage.setItem('theme', 'dark');
                sunIcon.style.display = 'block';
                moonIcon.style.display = 'none';
                themeToggle.setAttribute('aria-label', "Basculer vers le mode clair");
            }
            
            // Refresh charts if we are on dashboard tab to update labels color
            if (state.activeTab === 'dashboard') {
                updateCharts();
            }
        });
    }

    // User Dropdown Menu Toggle (Top Navigation)
    const userMenuBtn = document.getElementById('user-menu-btn');
    const userDropdown = document.getElementById('user-dropdown');
    if (userMenuBtn && userDropdown) {
        userMenuBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = userDropdown.classList.toggle('active');
            userMenuBtn.setAttribute('aria-expanded', isOpen);
        });
        
        // Close dropdown when clicking outside
        document.addEventListener('click', () => {
            userDropdown.classList.remove('active');
            userMenuBtn.setAttribute('aria-expanded', 'false');
        });
        
        // Export CSV handler
        document.getElementById('menu-export-csv').addEventListener('click', () => {
            exportToCSV();
        });
        
        // Reset all filters handler
        document.getElementById('menu-reset-all').addEventListener('click', () => {
            resetAllFilters();
        });
        
        // About handler
        document.getElementById('menu-about').addEventListener('click', () => {
            alert("CineSphere v1.0.0\nDéveloppé dans le cadre du Challenge Hi! PARIS.\nVisualisation interactive de base de données de films.");
        });
    }

    // Tab switching
    elements.navBtns.forEach(btn => {
        if (btn.id === 'theme-toggle') return; // Ignore theme toggle btn
        
        btn.addEventListener('click', () => {
            const tabName = btn.dataset.tab;
            switchTab(tabName);
        });
    });
    
    // Search
    elements.globalSearch.addEventListener('input', (e) => {
        state.searchQuery = e.target.value.trim().toLowerCase();
        if (state.searchQuery) {
            elements.clearSearch.style.display = 'block';
        } else {
            elements.clearSearch.style.display = 'none';
        }
        applyFilters();
    });
    
    elements.clearSearch.addEventListener('click', () => {
        elements.globalSearch.value = '';
        state.searchQuery = '';
        elements.clearSearch.style.display = 'none';
        applyFilters();
    });

    // Rating Slider
    elements.filterRatingMin.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        state.minRating = val;
        elements.ratingLabel.textContent = val.toFixed(1);
        applyFilters();
    });
    
    // Year Slider Double Event
    elements.filterYearMin.addEventListener('input', (e) => {
        const minVal = parseInt(elements.filterYearMin.value);
        const maxVal = parseInt(elements.filterYearMax.value);
        
        if (minVal > maxVal) {
            elements.filterYearMin.value = maxVal;
            state.minYear = maxVal;
        } else {
            state.minYear = minVal;
        }
        elements.yearRangeLabel.textContent = `${state.minYear} - ${state.maxYear}`;
        applyFilters();
    });
    
    elements.filterYearMax.addEventListener('input', (e) => {
        const minVal = parseInt(elements.filterYearMin.value);
        const maxVal = parseInt(elements.filterYearMax.value);
        
        if (maxVal < minVal) {
            elements.filterYearMax.value = minVal;
            state.maxYear = minVal;
        } else {
            state.maxYear = maxVal;
        }
        elements.yearRangeLabel.textContent = `${state.minYear} - ${state.maxYear}`;
        applyFilters();
    });

    // Language select
    elements.filterLanguage.addEventListener('change', (e) => {
        state.selectedLanguage = e.target.value;
        applyFilters();
    });

    // Sort options
    elements.sortKey.addEventListener('change', (e) => {
        state.sortKey = e.target.value;
        applyFilters();
    });
    elements.sortOrder.addEventListener('change', (e) => {
        state.sortOrder = e.target.value;
        applyFilters();
    });

    // Reset filters
    elements.resetFilters.addEventListener('click', () => {
        resetAllFilters();
    });

    // View modes
    elements.viewGridBtn.addEventListener('click', () => {
        state.viewMode = 'grid';
        elements.viewGridBtn.classList.add('active');
        elements.viewListBtn.classList.remove('active');
        renderMovies();
    });
    elements.viewListBtn.addEventListener('click', () => {
        state.viewMode = 'list';
        elements.viewListBtn.classList.add('active');
        elements.viewGridBtn.classList.remove('active');
        renderMovies();
    });

    // Pagination
    elements.paginationPrev.addEventListener('click', () => {
        if (state.currentPage > 1) {
            state.currentPage--;
            renderMovies();
        }
    });
    elements.paginationNext.addEventListener('click', () => {
        const totalPages = Math.ceil(state.filteredMovies.length / state.pageSize);
        if (state.currentPage < totalPages) {
            state.currentPage++;
            renderMovies();
        }
    });

    // Modal Close
    elements.modalCloseBtn.addEventListener('click', closeModal);
    elements.modalBackdrop.addEventListener('click', closeModal);
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeModal();
    });
}

// Switch between dashboard and explorer tabs
function switchTab(tabName) {
    if (state.activeTab === tabName) return;
    
    state.activeTab = tabName;
    
    // Update menu UI
    elements.navBtns.forEach(btn => {
        if (btn.dataset.tab === tabName) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
    
    // Show/hide sections
    if (tabName === 'dashboard') {
        elements.tabDashboard.classList.add('active');
        elements.tabExplorer.classList.remove('active');
        elements.pageTitle.innerHTML = `Tableau de Bord Analytique <span class="title-brand-badge">CineSphere</span>`;
        elements.pageSubtitle.textContent = "Aperçu, indicateurs de performance et analyses statistiques du catalogue";
        // Refresh charts on tab focus
        setTimeout(updateCharts, 50);
    } else {
        elements.tabExplorer.classList.add('active');
        elements.tabDashboard.classList.remove('active');
        elements.pageTitle.innerHTML = `Explorateur de Films <span class="title-brand-badge">CineSphere</span>`;
        elements.pageSubtitle.textContent = "Moteur de recherche multicritères et fiches détaillées des films";
    }
}

// Reset all filtering criteria to defaults
function resetAllFilters() {
    state.searchQuery = '';
    elements.globalSearch.value = '';
    elements.clearSearch.style.display = 'none';
    
    state.selectedGenres.clear();
    document.querySelectorAll('.genre-chip').forEach(c => {
        c.classList.remove('active');
        c.setAttribute('aria-checked', 'false');
    });
    
    const validYears = state.movies.map(m => m.year).filter(y => y !== null);
    const minVal = Math.min(...validYears);
    const maxVal = Math.max(...validYears);
    elements.filterYearMin.value = minVal;
    elements.filterYearMax.value = maxVal;
    state.minYear = minVal;
    state.maxYear = maxVal;
    elements.yearRangeLabel.textContent = `${minVal} - ${maxVal}`;
    
    state.minRating = 0.0;
    elements.filterRatingMin.value = 0;
    elements.ratingLabel.textContent = "0.0";
    
    state.selectedLanguage = 'all';
    elements.filterLanguage.value = 'all';
    
    state.sortKey = 'Popularity';
    elements.sortKey.value = 'Popularity';
    state.sortOrder = 'desc';
    elements.sortOrder.value = 'desc';
    
    applyFilters();
}

// Filter core logic
function applyFilters() {
    state.filteredMovies = state.movies.filter(movie => {
        // 1. Text Search query (title or overview or genres)
        if (state.searchQuery) {
            const matchesTitle = movie.title.toLowerCase().includes(state.searchQuery);
            const matchesOverview = movie.overview.toLowerCase().includes(state.searchQuery);
            const matchesGenreText = movie.genres.some(g => g.toLowerCase().includes(state.searchQuery));
            if (!matchesTitle && !matchesOverview && !matchesGenreText) {
                return false;
            }
        }
        
        // 2. Genre Chips (Must match at least one of the selected genres, if any)
        if (state.selectedGenres.size > 0) {
            const hasGenre = movie.genres.some(g => state.selectedGenres.has(g));
            if (!hasGenre) return false;
        }
        
        // 3. Release Year range
        if (movie.year !== null) {
            if (movie.year < state.minYear || movie.year > state.maxYear) {
                return false;
            }
        } else {
            // If movie has no date, only show it if the full range is selected
            const validYears = state.movies.map(m => m.year).filter(y => y !== null);
            if (state.minYear > Math.min(...validYears) || state.maxYear < Math.max(...validYears)) {
                return false;
            }
        }
        
        // 4. Rating Min
        if (movie.voteAverage < state.minRating) return false;
        
        // 5. Language select
        if (state.selectedLanguage !== 'all') {
            if (movie.language !== state.selectedLanguage) return false;
        }
        
        return true;
    });
    
    // Sort movies
    sortMovies();
    
    // Reset pagination to first page
    state.currentPage = 1;
    
    // Reset individual genre page view on new filters
    state.selectedGenreView = null;
    
    // Update stats UI
    elements.filteredCount.textContent = state.filteredMovies.length;
    
    // Render views based on active tab
    if (state.activeTab === 'dashboard') {
        updateDashboardKPIs();
        updateCharts();
    } else {
        renderMovies();
    }
    
    updateDashboardKPIs(); // Keep KPIs sync'd
}

// Sorting logic
function sortMovies() {
    state.filteredMovies.sort((a, b) => {
        let valA = a[state.sortKey === 'Release_Date' ? 'releaseDate' : state.sortKey === 'Vote_Average' ? 'voteAverage' : state.sortKey.toLowerCase()];
        let valB = b[state.sortKey === 'Release_Date' ? 'releaseDate' : state.sortKey === 'Vote_Average' ? 'voteAverage' : state.sortKey.toLowerCase()];
        
        // Handle null values
        if (valA === null || valA === undefined || valA === '') return 1;
        if (valB === null || valB === undefined || valB === '') return -1;
        
        let comparison = 0;
        if (typeof valA === 'string') {
            comparison = valA.localeCompare(valB);
        } else {
            comparison = valA - valB;
        }
        
        return state.sortOrder === 'desc' ? -comparison : comparison;
    });
}

// Render movie list/grid with pagination
// Helper function to create movie cards with accessibility and event handlers
function createMovieCardElement(movie, viewMode) {
    const card = document.createElement('div');
    card.className = 'movie-card';
    card.setAttribute('tabindex', '0');
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `Voir les détails du film ${movie.title}`);
    
    card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openMovieDetails(movie);
        }
    });

    let ratingClass = 'rating-mid';
    if (movie.voteAverage >= 7.5) ratingClass = 'rating-high';
    else if (movie.voteAverage < 5.5) ratingClass = 'rating-low';
    
    const posterSrc = movie.posterUrl ? movie.posterUrl : FALLBACK_POSTER;
    const genreTags = movie.genres.slice(0, 2).map(g => `<span class="card-genre-tag">${g}</span>`).join('');
    
    if (viewMode === 'grid') {
        card.innerHTML = `
            <div class="movie-poster-container">
                <img class="movie-poster" src="${posterSrc}" alt="${movie.title}" loading="lazy" onerror="this.onerror=null; this.src='${FALLBACK_POSTER}';">
                <div class="rating-badge ${ratingClass}">
                    <i data-lucide="star" style="width: 12px; height: 12px; fill: white;"></i>
                    <span>${movie.voteAverage.toFixed(1)}</span>
                </div>
                <div class="card-hover-overlay">
                    <p class="hover-overview">${movie.overview}</p>
                    <button class="btn-view-details">
                        <i data-lucide="eye" style="width: 16px; height: 16px;"></i>
                        Voir détails
                    </button>
                </div>
            </div>
            <div class="movie-card-info">
                <h4 class="movie-title" title="${movie.title}">${movie.title}</h4>
                <div>
                    <div class="movie-meta-row">
                        <span>${movie.year || 'Année inconnue'}</span>
                        <span style="text-transform: uppercase;">${movie.language}</span>
                    </div>
                    <div class="movie-genre-tags">
                        ${genreTags}
                    </div>
                </div>
            </div>
        `;
    } else {
        card.innerHTML = `
            <div class="movie-poster-container">
                <img class="movie-poster" src="${posterSrc}" alt="${movie.title}" loading="lazy" onerror="this.onerror=null; this.src='${FALLBACK_POSTER}';">
            </div>
            <div class="movie-card-info">
                <div>
                    <h4 class="movie-title">${movie.title}</h4>
                    <div class="movie-meta-row">
                        <span class="rating-badge ${ratingClass}" style="position: static; display: inline-flex;">
                            <i data-lucide="star" style="width: 12px; height: 12px; fill: white;"></i>
                            ${movie.voteAverage.toFixed(1)}
                        </span>
                        <span>${movie.year || 'Année inconnue'}</span>
                        <span style="text-transform: uppercase;">Langue: ${movie.language}</span>
                        <span>Popularité: ${movie.popularity.toFixed(1)}</span>
                    </div>
                    <p class="movie-overview-list">${movie.overview}</p>
                </div>
                <div class="movie-genre-tags">
                    ${movie.genres.map(g => `<span class="card-genre-tag">${g}</span>`).join('')}
                </div>
            </div>
            <div class="list-actions">
                <button class="btn btn-secondary btn-view-details" style="box-shadow: none;">
                    <i data-lucide="eye" style="width: 16px; height: 16px;"></i> Détails
                </button>
            </div>
        `;
    }
    
    const openDetailTrigger = card.querySelector('.btn-view-details') || card;
    openDetailTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        openMovieDetails(movie);
    });
    
    return card;
}

// Render movie list/grid with pagination or Netflix sections
// Render movie list/grid with pagination or Netflix sections
function renderMovies() {
    elements.moviesContainer.innerHTML = '';
    
    if (state.filteredMovies.length === 0) {
        elements.moviesContainer.className = 'movies-grid';
        elements.moviesContainer.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 60px 20px; color: var(--text-secondary);">
                <i data-lucide="info" style="width: 48px; height: 48px; margin: 0 auto 16px; color: var(--accent);"></i>
                <p style="font-size: 1.1rem; font-weight: 500; margin-bottom: 8px;">Aucun film ne correspond à vos critères</p>
                <p class="text-secondary" style="font-size: 0.9rem;">Essayez d'élargir votre recherche ou de réinitialiser les filtres.</p>
            </div>
        `;
        const paginationContainer = document.querySelector('.pagination-container');
        if (paginationContainer) paginationContainer.style.display = 'none';
        lucide.createIcons();
        return;
    }
    
    if (state.viewMode === 'grid') {
        elements.moviesContainer.className = 'movies-grid';
        
        // Group by Genre Sections
        const genresMap = {};
        state.filteredMovies.forEach(movie => {
            movie.genres.forEach(genre => {
                if (!genresMap[genre]) {
                    genresMap[genre] = [];
                }
                genresMap[genre].push(movie);
            });
        });
        
        // Check if we are viewing a single developed genre view
        if (state.selectedGenreView && genresMap[state.selectedGenreView]) {
            const genreMovies = genresMap[state.selectedGenreView];
            
            // Show pagination in single genre detail view
            const paginationContainer = document.querySelector('.pagination-container');
            if (paginationContainer) paginationContainer.style.display = 'flex';
            
            // Setup page index
            const startIndex = (state.currentPage - 1) * state.pageSize;
            const endIndex = Math.min(startIndex + state.pageSize, genreMovies.length);
            const paginatedMovies = genreMovies
                .sort((a, b) => b.popularity - a.popularity)
                .slice(startIndex, endIndex);

            // Render Header with Back Button
            const headerContainer = document.createElement('div');
            headerContainer.className = 'genre-detail-view-header';
            headerContainer.style.gridColumn = '1 / -1';
            headerContainer.innerHTML = `
                <button class="btn btn-secondary back-to-genres-btn" id="btn-back-to-genres" style="padding: 10px 18px !important;">
                    <i data-lucide="arrow-left" style="width: 16px; height: 16px; margin-right: 6px; vertical-align: middle;"></i>
                    Retour aux genres
                </button>
                <div style="display: flex; align-items: baseline; gap: 12px;">
                    <h2 style="font-family: var(--font-heading); font-weight: 800; font-size: 1.8rem; margin: 0; color: var(--text-primary);">Genre : ${state.selectedGenreView}</h2>
                    <span class="genre-detail-count" style="font-size: 0.9rem; color: var(--text-secondary); background: var(--bg-tertiary); padding: 4px 12px; border-radius: var(--radius-full); font-weight: 500;">
                        ${genreMovies.length} films
                    </span>
                </div>
            `;
            
            elements.moviesContainer.appendChild(headerContainer);

            // Back button listener
            headerContainer.querySelector('#btn-back-to-genres').addEventListener('click', () => {
                state.selectedGenreView = null;
                state.currentPage = 1;
                renderMovies();
            });

            // Render movie cards in a flat grid
            paginatedMovies.forEach(movie => {
                elements.moviesContainer.appendChild(createMovieCardElement(movie, 'grid'));
            });
            
            // Update pagination panel
            const totalPages = Math.ceil(genreMovies.length / state.pageSize);
            elements.paginationPrev.disabled = state.currentPage === 1;
            elements.paginationNext.disabled = state.currentPage === totalPages;
            elements.paginationInfo.textContent = `Page ${state.currentPage} de ${totalPages}`;
            
            lucide.createIcons();
            return;
        }

        // --- Multi-genre rows (Netflix Overview) ---
        // Sort genres by movie count descending
        const sortedGenres = Object.keys(genresMap)
            .sort((a, b) => genresMap[b].length - genresMap[a].length)
            .slice(0, 10); // Display top 10 genres
            
        if (sortedGenres.length === 0) {
            sortedGenres.push('Tous les Films');
            genresMap['Tous les Films'] = state.filteredMovies;
        }

        // Hide pagination in grid overview
        const paginationContainer = document.querySelector('.pagination-container');
        if (paginationContainer) paginationContainer.style.display = 'none';

        sortedGenres.forEach(genreName => {
            const genreMovies = genresMap[genreName];
            const displayMovies = genreMovies
                .sort((a, b) => b.popularity - a.popularity)
                .slice(0, 6); // Limit to top 6 thumbnails visible on screen (Netflix style)

            const section = document.createElement('div');
            section.className = 'genre-group-section';
            section.innerHTML = `
                <div class="genre-group-header">
                    <div style="display: flex; align-items: baseline; gap: 12px;">
                        <h3 class="genre-group-title">${genreName}</h3>
                        <span class="genre-group-count">${genreMovies.length} films</span>
                    </div>
                    <button class="develop-genre-btn" data-genre="${genreName}">
                        Développer <i data-lucide="arrow-right" style="width: 14px; height: 14px; margin-left: 4px; vertical-align: middle;"></i>
                    </button>
                </div>
                <div class="genre-movies-row"></div>
            `;
            
            // Bind Develop click event
            section.querySelector('.develop-genre-btn').addEventListener('click', () => {
                state.selectedGenreView = genreName;
                state.currentPage = 1;
                renderMovies();
            });

            const row = section.querySelector('.genre-movies-row');
            displayMovies.forEach(movie => {
                row.appendChild(createMovieCardElement(movie, 'grid'));
            });
            
            elements.moviesContainer.appendChild(section);
        });
        
        lucide.createIcons();
    } else {
        // List View - Keep normal flat pagination
        elements.moviesContainer.className = 'movies-list';
        
        const paginationContainer = document.querySelector('.pagination-container');
        if (paginationContainer) paginationContainer.style.display = 'flex';
        
        const startIndex = (state.currentPage - 1) * state.pageSize;
        const endIndex = Math.min(startIndex + state.pageSize, state.filteredMovies.length);
        const paginatedMovies = state.filteredMovies.slice(startIndex, endIndex);
        
        paginatedMovies.forEach(movie => {
            elements.moviesContainer.appendChild(createMovieCardElement(movie, 'list'));
        });
        
        const totalPages = Math.ceil(state.filteredMovies.length / state.pageSize);
        elements.paginationPrev.disabled = state.currentPage === 1;
        elements.paginationNext.disabled = state.currentPage === totalPages;
        elements.paginationInfo.textContent = `Page ${state.currentPage} de ${totalPages}`;
        
        lucide.createIcons();
    }
}

// Update KPI Stats summary cards
function updateDashboardKPIs() {
    if (state.filteredMovies.length === 0) {
        elements.kpiTotalMovies.textContent = "0";
        elements.kpiAvgRating.textContent = "-";
        elements.kpiAvgPopularity.textContent = "-";
        elements.kpiMainLang.textContent = "-";
        return;
    }
    
    // 1. Total movies count
    elements.kpiTotalMovies.textContent = state.filteredMovies.length.toLocaleString('fr');
    
    // 2. Average rating
    const totalRating = state.filteredMovies.reduce((acc, curr) => acc + curr.voteAverage, 0);
    const avgRating = totalRating / state.filteredMovies.length;
    elements.kpiAvgRating.textContent = `${avgRating.toFixed(2)}/10`;
    
    // 3. Average popularity
    const totalPopularity = state.filteredMovies.reduce((acc, curr) => acc + curr.popularity, 0);
    const avgPopularity = totalPopularity / state.filteredMovies.length;
    elements.kpiAvgPopularity.textContent = avgPopularity.toFixed(1);
    
    // 4. Main language
    const langCount = {};
    state.filteredMovies.forEach(m => {
        if (m.language) langCount[m.language] = (langCount[m.language] || 0) + 1;
    });
    let mainLang = '-';
    let maxLangCount = 0;
    Object.entries(langCount).forEach(([lang, count]) => {
        if (count > maxLangCount) {
            maxLangCount = count;
            mainLang = lang.toUpperCase();
        }
    });
    elements.kpiMainLang.textContent = mainLang;
}

// Initialize & Redraw all Charts dynamically
function updateCharts() {
    if (state.activeTab !== 'dashboard') return;
    
    // Theme-dependent colors for accessibility & visibility
    const isLightTheme = document.body.classList.contains('light-theme');
    const chartTextColor = isLightTheme ? '#475569' : '#a1a1aa';
    const chartGridColor = isLightTheme ? 'rgba(15, 23, 42, 0.05)' : 'rgba(255, 255, 255, 0.05)';
    const tooltipBg = isLightTheme ? '#ffffff' : '#0f1524';
    const tooltipBorder = isLightTheme ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.08)';
    
    // --- 1. GENRES CHART (Horizontal Bar Chart) ---
    // Count occurrences of genres inside filtered subset
    const genreCounts = {};
    const genrePopularityTotal = {};
    
    state.filteredMovies.forEach(m => {
        m.genres.forEach(g => {
            genreCounts[g] = (genreCounts[g] || 0) + 1;
            genrePopularityTotal[g] = (genrePopularityTotal[g] || 0) + m.popularity;
        });
    });
    
    const sortedFilteredGenres = Object.entries(genreCounts)
        .map(([name, count]) => {
            const avgPop = genrePopularityTotal[name] / count;
            return { name, count, avgPop };
        })
        .sort((a, b) => b.count - a.count)
        .slice(0, 10); // Take top 10
        
    const genreLabels = sortedFilteredGenres.map(g => g.name);
    const genreDataCounts = sortedFilteredGenres.map(g => g.count);
    const genreDataPopularity = sortedFilteredGenres.map(g => parseFloat(g.avgPop.toFixed(1)));
    
    if (state.charts.genres) state.charts.genres.destroy();
    
    const ctxGenres = document.getElementById('chart-genres').getContext('2d');
    state.charts.genres = new Chart(ctxGenres, {
        type: 'bar',
        data: {
            labels: genreLabels,
            datasets: [
                {
                    label: 'Nombre de films',
                    data: genreDataCounts,
                    backgroundColor: 'rgba(226, 182, 89, 0.75)',
                    borderColor: 'rgb(226, 182, 89)',
                    borderWidth: 1,
                    borderRadius: 6,
                    yAxisID: 'y',
                },
                {
                    label: 'Popularité moyenne',
                    data: genreDataPopularity,
                    backgroundColor: 'rgba(167, 139, 250, 0.4)',
                    borderColor: 'rgb(167, 139, 250)',
                    borderWidth: 1.5,
                    borderRadius: 6,
                    type: 'line',
                    yAxisID: 'yPopularity',
                    tension: 0.3
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top',
                    labels: { color: chartTextColor, font: { family: 'Plus Jakarta Sans', weight: '600' } }
                },
                tooltip: { backgroundColor: tooltipBg, titleColor: isLightTheme ? '#0f172a' : '#fff', bodyColor: chartTextColor, borderColor: tooltipBorder, borderWidth: 1 }
            },
            scales: {
                x: {
                    grid: { color: chartGridColor },
                    ticks: { color: chartTextColor, font: { family: 'Plus Jakarta Sans' } }
                },
                y: {
                    type: 'linear',
                    display: true,
                    position: 'left',
                    grid: { color: chartGridColor },
                    ticks: { color: chartTextColor },
                    title: { display: true, text: 'Volume de Films', color: chartTextColor }
                },
                yPopularity: {
                    type: 'linear',
                    display: true,
                    position: 'right',
                    grid: { drawOnChartArea: false }, // Avoid grid overlay duplication
                    ticks: { color: chartTextColor },
                    title: { display: true, text: 'Popularité', color: chartTextColor }
                }
            }
        }
    });

    // --- 2. RATINGS CHART (Histogram) ---
    // Distribute vote average into buckets: [0, 1), [1, 2), ..., [9, 10]
    const ratingBuckets = Array(10).fill(0);
    state.filteredMovies.forEach(m => {
        const rating = m.voteAverage;
        let index = Math.floor(rating);
        if (index === 10) index = 9; // Group 10.0 into 9-10 bucket
        if (index >= 0 && index < 10) {
            ratingBuckets[index]++;
        }
    });
    
    if (state.charts.ratings) state.charts.ratings.destroy();
    
    const ctxRatings = document.getElementById('chart-ratings').getContext('2d');
    state.charts.ratings = new Chart(ctxRatings, {
        type: 'bar',
        data: {
            labels: ['0-1', '1-2', '2-3', '3-4', '4-5', '5-6', '6-7', '7-8', '8-9', '9-10'],
            datasets: [{
                label: 'Nombre de films',
                data: ratingBuckets,
                backgroundColor: 'rgba(52, 211, 153, 0.65)',
                borderColor: 'rgb(52, 211, 153)',
                borderWidth: 1.5,
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: { backgroundColor: tooltipBg, titleColor: isLightTheme ? '#0f172a' : '#fff', bodyColor: chartTextColor, borderColor: tooltipBorder, borderWidth: 1 }
            },
            scales: {
                x: {
                    grid: { color: chartGridColor },
                    ticks: { color: chartTextColor },
                    title: { display: true, text: 'Note Moyenne', color: chartTextColor }
                },
                y: {
                    grid: { color: chartGridColor },
                    ticks: { color: chartTextColor },
                    title: { display: true, text: 'Films', color: chartTextColor }
                }
            }
        }
    });

    // --- 3. YEARS CHART (Releases over time) ---
    // Count releases per year
    const yearCounts = {};
    state.filteredMovies.forEach(m => {
        if (m.year) {
            yearCounts[m.year] = (yearCounts[m.year] || 0) + 1;
        }
    });
    
    // Sort chronologically
    const sortedYears = Object.keys(yearCounts).map(Number).sort((a, b) => a - b);
    const yearsLabels = sortedYears;
    const yearsData = sortedYears.map(y => yearCounts[y]);
    
    if (state.charts.years) state.charts.years.destroy();
    
    const ctxYears = document.getElementById('chart-years').getContext('2d');
    state.charts.years = new Chart(ctxYears, {
        type: 'line',
        data: {
            labels: yearsLabels,
            datasets: [{
                label: 'Sorties de films',
                data: yearsData,
                backgroundColor: 'rgba(226, 182, 89, 0.05)',
                borderColor: 'rgb(226, 182, 89)',
                borderWidth: 2,
                fill: true,
                pointRadius: yearsLabels.length > 50 ? 0 : 3, // Hide points if too dense
                pointHoverRadius: 5,
                tension: 0.25
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: { backgroundColor: tooltipBg, titleColor: isLightTheme ? '#0f172a' : '#fff', bodyColor: chartTextColor, borderColor: tooltipBorder, borderWidth: 1 }
            },
            scales: {
                x: {
                    grid: { color: chartGridColor },
                    ticks: { color: chartTextColor, maxTicksLimit: 15 }
                },
                y: {
                    grid: { color: chartGridColor },
                    ticks: { color: chartTextColor }
                }
            }
        }
    });

    // --- 4. CORRELATION CHART (Scatter Plot) ---
    // Render Popularity vs VoteAverage. Sample top movies to prevent browser lag.
    let sampledMovies = [...state.filteredMovies];
    if (sampledMovies.length > 800) {
        // Sort by Popularity or Vote count first and grab top 800 to ensure we have interesting data
        sampledMovies = sampledMovies
            .sort((a, b) => b.popularity - a.popularity)
            .slice(0, 800);
    }
    
    const scatterPoints = sampledMovies.map(m => ({
        x: m.voteAverage,
        y: m.popularity,
        title: m.title
    }));
    
    if (state.charts.correlation) state.charts.correlation.destroy();
    
    const ctxCorrelation = document.getElementById('chart-correlation').getContext('2d');
    state.charts.correlation = new Chart(ctxCorrelation, {
        type: 'scatter',
        data: {
            datasets: [{
                label: 'Films',
                data: scatterPoints,
                backgroundColor: 'rgba(167, 139, 250, 0.65)',
                borderColor: 'rgba(255, 255, 255, 0.05)',
                borderWidth: 1,
                pointRadius: 5,
                pointHoverRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: tooltipBg,
                    titleColor: isLightTheme ? '#0f172a' : '#fff',
                    bodyColor: chartTextColor,
                    borderColor: tooltipBorder,
                    borderWidth: 1,
                    callbacks: {
                        label: function(context) {
                            const movie = context.raw;
                            return `${movie.title} | Note: ${movie.x.toFixed(1)} | Pop: ${movie.y.toFixed(1)}`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    min: 0,
                    max: 10,
                    grid: { color: chartGridColor },
                    ticks: { color: chartTextColor },
                    title: { display: true, text: 'Note Moyenne (Vote Average)', color: chartTextColor, font: { weight: '600' } }
                },
                y: {
                    type: 'logarithmic', // Use log scale due to high popularity outliers
                    grid: { color: chartGridColor },
                    ticks: { color: chartTextColor },
                    title: { display: true, text: 'Popularité (Échelle Log)', color: chartTextColor, font: { weight: '600' } }
                }
            }
        }
    });
}

// Open Details Modal and populate contents
function openMovieDetails(movie) {
    elements.modalBodyContent.innerHTML = '';
    
    // Format Date
    let releaseDateStr = 'Inconnue';
    if (movie.releaseDate) {
        const parts = movie.releaseDate.split('-');
        if (parts.length === 3) {
            const date = new Date(parts[0], parts[1] - 1, parts[2]);
            releaseDateStr = date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
        } else {
            releaseDateStr = movie.releaseDate;
        }
    }
    
    // Rating class mapping
    let ratingClass = 'rating-mid';
    if (movie.voteAverage >= 7.5) ratingClass = 'rating-high';
    else if (movie.voteAverage < 5.5) ratingClass = 'rating-low';
    
    const posterSrc = movie.posterUrl ? movie.posterUrl : FALLBACK_POSTER;
    
    // Find Recommended Similar Movies
    // Logic: Movies that share at least one genre, sorted by popularity descending (excluding current movie)
    const similarMovies = state.movies
        .filter(m => m.id !== movie.id && m.genres.some(g => movie.genres.includes(g)))
        .sort((a, b) => b.popularity - a.popularity)
        .slice(0, 4); // Take top 4
        
    let recsHTML = '';
    if (similarMovies.length > 0) {
        recsHTML = `
            <div class="recommendations-section">
                <h4 class="detail-section-title">Recommandations Similaires</h4>
                <div class="recommendations-grid">
                    ${similarMovies.map(m => {
                        const recPoster = m.posterUrl ? m.posterUrl : FALLBACK_POSTER;
                        return `
                            <div class="recommendation-card" data-movie-id="${m.id}">
                                <img src="${recPoster}" alt="${m.title}" class="recommendation-poster" onerror="this.onerror=null; this.src='${FALLBACK_POSTER}';">
                                <div class="recommendation-info">
                                    <h5 class="recommendation-title" title="${m.title}">${m.title}</h5>
                                    <div class="recommendation-meta">
                                        <span>${m.year || 'N/A'}</span>
                                        <span class="recommendation-rating">
                                            <i data-lucide="star" style="width: 10px; height: 10px; fill: currentColor;"></i>
                                            ${m.voteAverage.toFixed(1)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
    }
    
    elements.modalBodyContent.innerHTML = `
        <div class="movie-detail-grid">
            <div class="detail-poster-wrapper">
                <img src="${posterSrc}" alt="${movie.title}" class="detail-poster" onerror="this.onerror=null; this.src='${FALLBACK_POSTER}';">
            </div>
            
            <div class="detail-info">
                <div>
                    <h2 class="detail-title">${movie.title}</h2>
                    <p class="text-secondary" style="font-size: 0.95rem; margin-top: 4px;">Sorti le ${releaseDateStr}</p>
                </div>
                
                <div class="detail-meta-badges">
                    <div class="detail-badge detail-badge-rating">
                        <i data-lucide="star" style="fill: currentColor;"></i>
                        <span>Note : ${movie.voteAverage.toFixed(1)} / 10 (${movie.voteCount.toLocaleString('fr')} votes)</span>
                    </div>
                    <div class="detail-badge">
                        <i data-lucide="languages"></i>
                        <span style="text-transform: uppercase;">Langue originale : ${movie.language}</span>
                    </div>
                </div>
                
                <div class="detail-genres">
                    ${movie.genres.map(g => `<span class="detail-genre-chip">${g}</span>`).join('')}
                </div>
                
                <div>
                    <h4 class="detail-section-title">Synopsis</h4>
                    <p class="detail-overview">${movie.overview}</p>
                </div>
                
                <div>
                    <h4 class="detail-section-title">Statistiques d'engagement</h4>
                    <div class="metrics-box-grid">
                        <div class="metric-box">
                            <div class="metric-box-val">${movie.popularity.toLocaleString('fr', {maximumFractionDigits: 1})}</div>
                            <div class="metric-box-lbl">Popularité</div>
                        </div>
                        <div class="metric-box">
                            <div class="metric-box-val">${movie.voteCount.toLocaleString('fr')}</div>
                            <div class="metric-box-lbl">Votes</div>
                        </div>
                        <div class="metric-box">
                            <div class="metric-box-val">${movie.year || 'N/A'}</div>
                            <div class="metric-box-lbl">Année</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        
        ${recsHTML}
    `;
    
    // Add event listeners to recommendations
    const recCards = elements.modalBodyContent.querySelectorAll('.recommendation-card');
    recCards.forEach(card => {
        card.addEventListener('click', () => {
            const mId = parseInt(card.dataset.movieId);
            const selectedRec = state.movies.find(m => m.id === mId);
            if (selectedRec) {
                // Smooth transition inside modal
                elements.modalBodyContent.scrollTo({ top: 0, behavior: 'smooth' });
                openMovieDetails(selectedRec);
            }
        });
    });
    
    // Trigger modal open in CSS
    elements.movieModal.classList.add('open');
    document.body.style.overflow = 'hidden'; // Lock background scroll
    
    lucide.createIcons();
}

// Close Details Modal
function closeModal() {
    elements.movieModal.classList.remove('open');
    document.body.style.overflow = ''; // Unlock background scroll
}

// Initialize the Hero Carousel with the most recent movies
function initHeroCarousel() {
    state.carouselMovies = state.movies
        .filter(m => m.posterUrl && m.overview && m.overview !== 'Aucun résumé disponible pour ce film.')
        .sort((a, b) => {
            if (a.releaseDate && b.releaseDate) {
                return b.releaseDate.localeCompare(a.releaseDate);
            }
            return (b.year || 0) - (a.year || 0);
        })
        .slice(0, 5); // Select top 5 most recent movies

    state.carouselCurrentIndex = 0;
    
    if (state.carouselMovies.length === 0) {
        elements.heroCarousel.style.display = 'none';
        return;
    }

    renderHeroCarousel();
    startCarouselAutoPlay();
}

// Render the active slide of the Carousel
function renderHeroCarousel() {
    if (state.carouselMovies.length === 0) return;
    
    const movie = state.carouselMovies[state.carouselCurrentIndex];
    
    // Format Date
    let releaseDateStr = 'Date inconnue';
    if (movie.releaseDate) {
        const parts = movie.releaseDate.split('-');
        if (parts.length === 3) {
            const date = new Date(parts[0], parts[1] - 1, parts[2]);
            releaseDateStr = date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
        } else {
            releaseDateStr = movie.releaseDate;
        }
    }
    
    const posterSrc = movie.posterUrl ? movie.posterUrl : FALLBACK_POSTER;
    
    // Indicators HTML
    const indicatorsHTML = state.carouselMovies.map((m, idx) => {
        return `<div class="carousel-dot ${idx === state.carouselCurrentIndex ? 'active' : ''}" data-index="${idx}"></div>`;
    }).join('');
    
    elements.heroCarousel.innerHTML = `
        <div class="carousel-slide-wrapper">
            <!-- Left side: Poster with controls -->
            <div class="carousel-poster-side">
                <img src="${posterSrc}" alt="${movie.title}" onerror="this.onerror=null; this.src='${FALLBACK_POSTER}';">
                <button class="carousel-control prev" id="carousel-prev-btn">
                    <i data-lucide="chevron-left"></i>
                </button>
                <button class="carousel-control next" id="carousel-next-btn">
                    <i data-lucide="chevron-right"></i>
                </button>
                <div class="carousel-indicators">
                    ${indicatorsHTML}
                </div>
            </div>
            
            <!-- Right side: Description next to it -->
            <div class="carousel-info-side">
                <span class="carousel-tag">Sortie Récente</span>
                <h3 class="carousel-title">${movie.title}</h3>
                
                <div class="carousel-meta">
                    <span class="carousel-rating">
                        <i data-lucide="star" style="fill: currentColor; width: 14px; height: 14px;"></i>
                        <span>${movie.voteAverage.toFixed(1)} / 10</span>
                    </span>
                    <span>Sorti en ${releaseDateStr}</span>
                    <span style="text-transform: uppercase;">Langue: ${movie.language}</span>
                </div>
                
                <p class="carousel-overview">${movie.overview}</p>
                
                <div class="carousel-genres">
                    ${movie.genres.map(g => `<span class="detail-genre-chip">${g}</span>`).join('')}
                </div>
                
                <button class="btn btn-primary carousel-details-btn" id="carousel-details-btn">
                    <i data-lucide="info" style="width: 16px; height: 16px;"></i> Plus d'informations
                </button>
            </div>
        </div>
    `;

    // Initialize Lucide Icons for dynamic content
    lucide.createIcons();

    // Event listeners
    document.getElementById('carousel-prev-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        navigateCarousel(-1);
    });
    
    document.getElementById('carousel-next-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        navigateCarousel(1);
    });

    document.getElementById('carousel-details-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        openMovieDetails(movie);
    });
    
    // Indicators events
    elements.heroCarousel.querySelectorAll('.carousel-dot').forEach(dot => {
        dot.addEventListener('click', (e) => {
            e.stopPropagation();
            const index = parseInt(dot.dataset.index);
            goToCarouselIndex(index);
        });
    });

    // Pause AutoPlay on Hover
    const wrapper = elements.heroCarousel.querySelector('.carousel-slide-wrapper');
    wrapper.addEventListener('mouseenter', stopCarouselAutoPlay);
    wrapper.addEventListener('mouseleave', startCarouselAutoPlay);
}

// Navigate carousel forward (+1) or backward (-1)
function navigateCarousel(direction) {
    state.carouselCurrentIndex = (state.carouselCurrentIndex + direction + state.carouselMovies.length) % state.carouselMovies.length;
    renderHeroCarousel();
}

// Jump to a specific slide index
function goToCarouselIndex(index) {
    state.carouselCurrentIndex = index;
    renderHeroCarousel();
}

// AutoPlay management
function startCarouselAutoPlay() {
    stopCarouselAutoPlay(); // Clear existing interval if any
    state.carouselTimer = setInterval(() => {
        navigateCarousel(1);
    }, 6000); // Rotate every 6 seconds
}

function stopCarouselAutoPlay() {
    if (state.carouselTimer) {
        clearInterval(state.carouselTimer);
        state.carouselTimer = null;
    }
}

// Initialize the Explorer Hero Carousel with the highest-rated popular movies (Top-Rated)
function initExplorerCarousel() {
    state.explorerCarouselMovies = state.movies
        .filter(m => m.posterUrl && m.overview && m.overview !== 'Aucun résumé disponible pour ce film.' && m.voteCount > 1200)
        .sort((a, b) => b.voteAverage - a.voteAverage || b.popularity - a.popularity)
        .slice(0, 5); // Select top 5 classics

    state.explorerCarouselCurrentIndex = 0;
    
    if (state.explorerCarouselMovies.length === 0) {
        elements.explorerCarousel.style.display = 'none';
        return;
    }

    renderExplorerCarousel();
    startExplorerCarouselAutoPlay();
}

// Render the active slide of the Explorer Carousel (Theatrical Backdrop Style)
function renderExplorerCarousel() {
    if (state.explorerCarouselMovies.length === 0) return;
    
    const movie = state.explorerCarouselMovies[state.explorerCarouselCurrentIndex];
    
    // Format Date
    let releaseDateStr = 'Date inconnue';
    if (movie.releaseDate) {
        const parts = movie.releaseDate.split('-');
        if (parts.length === 3) {
            const date = new Date(parts[0], parts[1] - 1, parts[2]);
            releaseDateStr = date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
        } else {
            releaseDateStr = movie.releaseDate;
        }
    }
    
    const posterSrc = movie.posterUrl ? movie.posterUrl : FALLBACK_POSTER;
    
    // Indicators HTML
    const indicatorsHTML = state.explorerCarouselMovies.map((m, idx) => {
        return `<div class="exp-carousel-dot ${idx === state.explorerCarouselCurrentIndex ? 'active' : ''}" data-index="${idx}"></div>`;
    }).join('');
    
    elements.explorerCarousel.innerHTML = `
        <!-- Background blurred poster -->
        <div class="exp-carousel-bg" style="background-image: url('${posterSrc}');"></div>
        
        <div class="exp-carousel-slide">
            <!-- Left side: Description with gradient overlay -->
            <div class="exp-carousel-info">
                <span class="carousel-tag" style="background: rgba(167, 139, 250, 0.1); color: var(--secondary-accent); border-color: rgba(167, 139, 250, 0.15);">Chef-d'œuvre Culte</span>
                <h3 class="carousel-title">${movie.title}</h3>
                
                <div class="carousel-meta">
                    <span class="carousel-rating">
                        <i data-lucide="star" style="fill: currentColor; width: 14px; height: 14px;"></i>
                        <span>${movie.voteAverage.toFixed(1)} / 10 (${movie.voteCount.toLocaleString('fr')} votes)</span>
                    </span>
                    <span>Sorti en ${releaseDateStr}</span>
                    <span style="text-transform: uppercase;">Langue: ${movie.language}</span>
                </div>
                
                <p class="carousel-overview">${movie.overview}</p>
                
                <div class="carousel-genres">
                    ${movie.genres.map(g => `<span class="detail-genre-chip">${g}</span>`).join('')}
                </div>
                
                <button class="btn btn-primary carousel-details-btn" id="exp-carousel-details-btn" style="background: linear-gradient(135deg, var(--secondary-accent) 0%, #7c3aed 100%); color: #fff; box-shadow: 0 4px 10px rgba(167, 139, 250, 0.3);">
                    <i data-lucide="info" style="width: 16px; height: 16px;"></i> Plus d'informations
                </button>
            </div>
            
            <!-- Right side: Prominent 3D Movie Poster -->
            <div class="exp-carousel-poster-side">
                <button class="exp-carousel-control prev" id="exp-carousel-prev-btn">
                    <i data-lucide="chevron-left"></i>
                </button>
                <div class="exp-carousel-poster-wrapper">
                    <img src="${posterSrc}" alt="${movie.title}" class="exp-carousel-poster" onerror="this.onerror=null; this.src='${FALLBACK_POSTER}';">
                </div>
                <button class="exp-carousel-control next" id="exp-carousel-next-btn">
                    <i data-lucide="chevron-right"></i>
                </button>
                <div class="exp-carousel-indicators">
                    ${indicatorsHTML}
                </div>
            </div>
        </div>
    `;

    // Initialize Lucide Icons for dynamic content
    lucide.createIcons();

    // Event listeners
    document.getElementById('exp-carousel-prev-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        navigateExplorerCarousel(-1);
    });
    
    document.getElementById('exp-carousel-next-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        navigateExplorerCarousel(1);
    });

    document.getElementById('exp-carousel-details-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        openMovieDetails(movie);
    });
    
    // Indicators events
    elements.explorerCarousel.querySelectorAll('.exp-carousel-dot').forEach(dot => {
        dot.addEventListener('click', (e) => {
            e.stopPropagation();
            const index = parseInt(dot.dataset.index);
            goToExplorerCarouselIndex(index);
        });
    });

    // Pause AutoPlay on Hover
    const slide = elements.explorerCarousel.querySelector('.exp-carousel-slide');
    slide.addEventListener('mouseenter', stopExplorerCarouselAutoPlay);
    slide.addEventListener('mouseleave', startExplorerCarouselAutoPlay);
}

// Navigate Explorer Carousel forward (+1) or backward (-1)
function navigateExplorerCarousel(direction) {
    state.explorerCarouselCurrentIndex = (state.explorerCarouselCurrentIndex + direction + state.explorerCarouselMovies.length) % state.explorerCarouselMovies.length;
    renderExplorerCarousel();
}

// Jump to a specific Explorer Carousel slide index
function goToExplorerCarouselIndex(index) {
    state.explorerCarouselCurrentIndex = index;
    renderExplorerCarousel();
}

// AutoPlay management for Explorer Carousel
function startExplorerCarouselAutoPlay() {
    stopExplorerCarouselAutoPlay(); // Clear existing interval if any
    state.explorerCarouselTimer = setInterval(() => {
        navigateExplorerCarousel(1);
    }, 7000); // Rotate every 7 seconds
}

// Stop AutoPlay for Explorer Carousel
function stopExplorerCarouselAutoPlay() {
    if (state.explorerCarouselTimer) {
        clearInterval(state.explorerCarouselTimer);
        state.explorerCarouselTimer = null;
    }
}

// Export current filtered movie selection to a downloadable CSV file
function exportToCSV() {
    if (state.filteredMovies.length === 0) {
        alert("Aucun film à exporter.");
        return;
    }
    
    // Construct CSV headers and rows
    const headers = ['id', 'title', 'release_date', 'genres', 'vote_average', 'vote_count', 'popularity', 'original_language', 'overview'];
    const csvRows = [headers.join(',')];
    
    state.filteredMovies.forEach(m => {
        const row = [
            m.id,
            `"${m.title.replace(/"/g, '""')}"`,
            m.releaseDate,
            `"${m.genres.join(', ')}"`,
            m.voteAverage,
            m.voteCount,
            m.popularity,
            m.language,
            `"${m.overview.replace(/"/g, '""')}"`
        ];
        csvRows.push(row.join(','));
    });
    
    const csvContent = "data:text/csv;charset=utf-8," + csvRows.join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `cinesphere_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}


