/* ==========================================================
   script.js — Main Application Entry Point
   WeatherNow — Phase 5 (Dynamic Weather Backgrounds)
   ==========================================================
   Orchestrates the entire app:
   - Initialises on DOMContentLoaded
   - Wires up event listeners (search button + Enter key)
   - Coordinates between api.js, ui.js, and utils.js
   - Manages the full search workflow with robust error handling
   - Applies dynamic weather themes via updateTheme()

   Depends on: config.js, utils.js, api.js, ui.js
   ========================================================== */

'use strict';

/* ----------------------------------------------------------
   isSearching (flag)
   ----------------------------------------------------------
   Prevents concurrent searches. Set to true while a
   search is in progress, false when complete.
   ---------------------------------------------------------- */
let isSearching = false;


/* ----------------------------------------------------------
   handleSearch()
   ----------------------------------------------------------
   Core search handler — validates input, calls the API,
   and updates the UI. This is the main "workflow" function.

   Workflow:
   1. Guard against concurrent searches
   2. Read & validate city input
   3. Clear old data & errors
   4. Show loading spinner (inside card)
   5. Call API
   6. Update UI with new data
   7. Handle any errors gracefully
   8. Always hide spinner & re-enable search
   ---------------------------------------------------------- */
async function handleSearch() {
  // 1. Prevent duplicate requests while one is already running
  if (isSearching) return;

  // 2. Read the input value and validate it
  const city = validateCityInput(DOM.searchInput.value);

  if (!city) {
    // Clear any old weather data so stale info isn't shown
    clearWeather();
    DOM.weatherCard.classList.add('hidden');
    showError('Please enter a city name.');
    // Reset theme to default (no stale background)
    resetTheme();
    return;
  }

  // 3. Lock the search state
  isSearching = true;

  // 4. Clear previous weather data & errors
  clearWeather();

  // 5. Show loading state (spinner inside card, search disabled)
  showLoading();

  try {
    // 6. Fetch weather data from the API
    const data = await getWeatherByCity(city);

    // 7. Populate the UI with the response
    updateWeather(data);

    // 8. Apply dynamic background theme based on weather
    updateTheme(data);
  } catch (error) {
    // 9. Display the user-friendly error message.
    //    All errors from api.js are already formatted for the user,
    //    so we just pass them through directly.
    showError(error.message);

    // 10. Reset to default theme on error
    resetTheme();
  } finally {
    // 9. Always clean up — hide spinner & unlock search
    hideLoading();
    isSearching = false;
  }
}


/* ----------------------------------------------------------
   init()
   ----------------------------------------------------------
   Bootstraps the application:
   - Attaches click listener to the search button
   - Attaches keydown listener for the Enter key
   - Hides the weather card on initial load (no data yet)
   - Logs a ready message to the console
   ---------------------------------------------------------- */
function init() {
  // Hide weather card on initial load — only show after a search
  DOM.weatherCard.classList.add('hidden');

  // --- Search Button Click ---
  DOM.searchBtn.addEventListener('click', handleSearch);

  // --- Enter Key Press ---
  DOM.searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      handleSearch();
    }
  });

  console.log('WeatherNow — App initialised ✓');
}


/* ----------------------------------------------------------
   DOMContentLoaded
   ----------------------------------------------------------
   Wait for the DOM to be fully parsed before initialising.
   This guarantees all elements exist when we cache them.
   ---------------------------------------------------------- */
document.addEventListener('DOMContentLoaded', init);
