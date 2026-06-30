/* ==========================================================
   script.js — Main Application Entry Point
   WeatherNow — Phase 8 (Temperature Unit Toggle)
   ==========================================================
   Orchestrates the entire app:
   - Initialises on DOMContentLoaded
   - Wires up event listeners (search, Enter key, location, history, unit toggle)
   - Coordinates between api.js, ui.js, and utils.js
   - Manages the full search workflow with robust error handling
   - Applies dynamic weather themes via updateTheme()
   - Handles geolocation for "Use My Location" feature
   - Manages search history (localStorage caching)
   - Manages temperature unit toggling and state persistence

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
   cachedCoordinates — Session Coordinate Cache
   ----------------------------------------------------------
   Stores the user's last known coordinates in memory.
   If the user presses "Use My Location" again during
   the same session, we reuse these instead of prompting
   the browser's geolocation API again (faster, no re-prompt).

   Cleared on page refresh (session-only).
   ---------------------------------------------------------- */
let cachedCoordinates = null;


/* ----------------------------------------------------------
   Global State Variables — Phase 9
   ----------------------------------------------------------
   currentUnit         — Unit system ('metric' or 'imperial')
   currentWeatherData  — Stores last successful API response
                         for non-fetching unit switches.
   currentForecastData — Stores last successful processed forecast
                         for non-fetching unit switches.
   ---------------------------------------------------------- */
let currentUnit = localStorage.getItem('weatherNow_unit') || 'metric';
let currentWeatherData = null;
let currentForecastData = null;
let currentAqiData = null;


/* ----------------------------------------------------------
   GEOLOCATION_TIMEOUT_MS
   ----------------------------------------------------------
   Maximum time (ms) to wait for the browser to return
   a position before treating it as a timeout error.
   ---------------------------------------------------------- */
const GEOLOCATION_TIMEOUT_MS = 10000; // 10 seconds


/* ----------------------------------------------------------
   getCurrentLocation()
   ----------------------------------------------------------
   Wraps navigator.geolocation.getCurrentPosition() in a
   Promise so we can use async/await.

   @returns {Object} — { latitude, longitude }
   @throws  {Error}  — Descriptive, user-friendly error

   Handles:
   - Permission denied
   - Position unavailable
   - Timeout
   - Browser not supported
   ---------------------------------------------------------- */
function getCurrentLocation() {
  return new Promise((resolve, reject) => {
    // 1. Check if the browser supports geolocation
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by your browser.'));
      return;
    }

    // 2. Request the user's position
    navigator.geolocation.getCurrentPosition(
      // --- Success callback ---
      (position) => {
        const { latitude, longitude } = position.coords;
        resolve({ latitude, longitude });
      },

      // --- Error callback ---
      (error) => {
        switch (error.code) {
          case error.PERMISSION_DENIED:
            reject(new Error('Location access denied. Please allow location permissions and try again.'));
            break;
          case error.POSITION_UNAVAILABLE:
            reject(new Error('Unable to determine your location. Please try again.'));
            break;
          case error.TIMEOUT:
            reject(new Error('Location request timed out. Please try again.'));
            break;
          default:
            reject(new Error('An unknown location error occurred. Please try again.'));
        }
      },

      // --- Options ---
      {
        enableHighAccuracy: false,     // Don't need GPS-level accuracy for weather
        timeout: GEOLOCATION_TIMEOUT_MS,
        maximumAge: 300000,            // Accept cached position up to 5 minutes old
      }
    );
  });
}


/* ----------------------------------------------------------
   handleLocationSearch()
   ----------------------------------------------------------
   Location button handler — gets the user's coordinates,
   fetches weather, and updates the UI. Reuses the same
   loading/error/theme logic as handleSearch().

   Workflow:
   1. Guard against concurrent searches
   2. Clear old data & errors
   3. Show loading spinner
   4. Get coordinates (cached or fresh)
   5. Fetch weather by coordinates
   6. Update UI + theme
   7. Handle errors gracefully
   8. Always hide spinner & unlock search
   ---------------------------------------------------------- */
async function handleLocationSearch() {
  // 1. Prevent duplicate requests
  if (isSearching) return;

  // 2. Lock the search state
  isSearching = true;

  // 3. Clear previous data & errors
  clearWeather();

  // 4. Show loading state
  showLoading();
  showForecastLoading();
  showAqiLoading();
  showAlertsLoading();

  try {
    // 5. Get coordinates — use cache if available
    let coords;

    if (cachedCoordinates) {
      // Reuse cached position (no browser prompt)
      coords = cachedCoordinates;
    } else {
      // Request fresh position from the browser
      coords = await getCurrentLocation();

      // Cache for this session
      cachedCoordinates = coords;
    }

    // 6. Fetch current weather, forecast, and AQI in parallel
    const weatherPromise = getWeatherByCoordinates(coords.latitude, coords.longitude);
    const forecastPromise = getForecastByCoordinates(coords.latitude, coords.longitude).catch((err) => {
      console.error('Forecast retrieval failed:', err);
      return null;
    });
    const aqiPromise = getAirQuality(coords.latitude, coords.longitude).catch((err) => {
      console.error('AQI retrieval failed:', err);
      return null;
    });

    const [weatherData, forecastData, aqiData] = await Promise.all([weatherPromise, forecastPromise, aqiPromise]);

    // Cache the response in-memory for unit switches
    currentWeatherData = weatherData;

    // 7. Populate the UI with the response using selected unit
    updateWeather(weatherData, currentUnit);

    // 8. Apply dynamic background theme
    updateTheme(weatherData);

    // 8.5. Save resolved city to history
    saveSearchHistory(weatherData.name);
    renderSearchHistory();

    // 8.6. Process and render forecast
    if (forecastData && forecastData.list) {
      const processedDays = processForecastData(forecastData.list);
      currentForecastData = processedDays;
      updateForecast(processedDays, currentUnit);
    } else {
      currentForecastData = null;
      showForecastError();
    }

    // 8.7. Render AQI
    if (aqiData) {
      currentAqiData = aqiData;
      updateAqi(aqiData);
    } else {
      currentAqiData = null;
      showAqiError();
    }

    // 8.8. Render Smart Weather Alerts
    updateAlerts(weatherData, forecastData, aqiData);
  } catch (error) {
    // 9. Display the user-friendly error message
    showError(error.message);

    // 10. Reset to default theme on error
    resetTheme();
  } finally {
    // 11. Always clean up — hide spinner & unlock search
    hideLoading();
    hideForecastLoading();
    hideAqiLoading();
    hideAlertsLoading();
    isSearching = false;
  }
}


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
   7. Apply dynamic theme
   8. Save search history and update history component
   9. Handle any errors gracefully
   10. Always hide spinner & re-enable search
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
  showForecastLoading();
  showAqiLoading();
  showAlertsLoading();

  try {
    // 6. Fetch weather data and forecast in parallel
    const weatherPromise = getWeatherByCity(city);
    const forecastPromise = getForecastByCity(city).catch((err) => {
      console.error('Forecast retrieval failed:', err);
      return null;
    });

    const [weatherData, forecastData] = await Promise.all([weatherPromise, forecastPromise]);

    // Cache the response in-memory for unit switches
    currentWeatherData = weatherData;

    // 7. Populate the UI with the response using selected unit
    updateWeather(weatherData, currentUnit);

    // 8. Apply dynamic background theme based on weather
    updateTheme(weatherData);

    // 8.5. Save searched city to history
    saveSearchHistory(weatherData.name);
    renderSearchHistory();

    // 8.6. Process and render forecast
    if (forecastData && forecastData.list) {
      const processedDays = processForecastData(forecastData.list);
      currentForecastData = processedDays;
      updateForecast(processedDays, currentUnit);
    } else {
      currentForecastData = null;
      showForecastError();
    }

    // 8.7. Fetch and render AQI using coordinates from weatherData
    if (weatherData && weatherData.coord) {
      try {
        const aqiData = await getAirQuality(weatherData.coord.lat, weatherData.coord.lon);
        currentAqiData = aqiData;
        updateAqi(aqiData);
      } catch (err) {
        console.error('AQI retrieval failed:', err);
        currentAqiData = null;
        showAqiError();
      }
    } else {
      currentAqiData = null;
      showAqiError();
    }

    // 8.8. Render Smart Weather Alerts
    updateAlerts(weatherData, forecastData, currentAqiData);
  } catch (error) {
    // 9. Display the user-friendly error message.
    //    All errors from api.js are already formatted for the user,
    //    so we just pass them through directly.
    showError(error.message);

    // 10. Reset to default theme on error
    resetTheme();
  } finally {
    // 11. Always clean up — hide spinner & unlock search
    hideLoading();
    hideForecastLoading();
    hideAqiLoading();
    hideAlertsLoading();
    isSearching = false;
  }
}


/* ----------------------------------------------------------
   init()
   ----------------------------------------------------------
   Bootstraps the application:
   - Attaches click listener to the search button
   - Attaches keydown listener for the Enter key
   - Attaches click listener to the location button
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

  // --- Location Button Click ---
  DOM.locationBtn.addEventListener('click', handleLocationSearch);

  // --- Render Search History on Load ---
  renderSearchHistory();

  // --- Clear History Click ---
  DOM.clearHistoryBtn.addEventListener('click', () => {
    // Show native confirmation dialog
    const confirmClear = confirm('Are you sure you want to clear your recent searches?');
    if (confirmClear) {
      clearSearchHistory();
      renderSearchHistory();
    }
  });

  // --- History Item Click (Event Delegation) ---
  DOM.historyList.addEventListener('click', (event) => {
    const item = event.target.closest('.history__item');
    if (!item) return;

    const city = item.dataset.city;
    if (city) {
      // Fill the search input and trigger search
      DOM.searchInput.value = city;
      handleSearch();
    }
  });

  // --- Initialize Unit Toggle Buttons ---
  updateUnitToggleUI(currentUnit);

  // --- Temperature Unit Toggle Click (Event Delegation) ---
  DOM.unitToggle.addEventListener('click', (event) => {
    const btn = event.target.closest('.unit-toggle__btn');
    if (!btn) return;

    const targetUnit = btn.id === 'celsiusBtn' ? 'metric' : 'imperial';

    // Guard: ignore if unit remains the same
    if (targetUnit === currentUnit) return;

    currentUnit = targetUnit;
    try {
      localStorage.setItem('weatherNow_unit', currentUnit);
    } catch (e) {
      console.error('Failed to save unit to localStorage:', e);
    }

    // Sync button states in UI
    updateUnitToggleUI(currentUnit);

    // Refresh weather card dynamically using conversion helpers
    if (currentWeatherData) {
      updateWeatherValues(currentWeatherData, currentUnit);
    }

    // Refresh forecast cards dynamically without API call
    if (currentForecastData) {
      updateForecastValues(currentUnit);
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
