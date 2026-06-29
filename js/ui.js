/* ==========================================================
   ui.js — UI Rendering & DOM Manipulation
   WeatherNow — Phase 4 (Error Handling & Loading)
   ==========================================================
   Handles:
   - Caching DOM element references
   - Showing / hiding the circular loading spinner
   - Disabling / enabling the search button during loading
   - Displaying error messages with icon
   - Updating the weather card with live API data
   - Clearing old data before a new search

   Depends on: utils.js (capitalizeWords)
   ========================================================== */

'use strict';

/* ----------------------------------------------------------
   DOM — Cached Element References
   ----------------------------------------------------------
   We grab all elements once at load-time so we don't
   have to query the DOM on every single update.
   ---------------------------------------------------------- */
const DOM = {
  searchInput:    document.getElementById('searchInput'),
  searchBtn:      document.getElementById('searchBtn'),
  weatherCard:    document.getElementById('weatherCard'),
  weatherLoader:  document.getElementById('weatherLoader'),
  weatherIcon:    document.getElementById('weatherIcon'),
  cityName:       document.getElementById('cityName'),
  temperature:    document.getElementById('temperature'),
  weatherDesc:    document.getElementById('weatherDesc'),
  feelsLikeValue: document.getElementById('feelsLikeValue'),
  humidityValue:  document.getElementById('humidityValue'),
  windSpeedValue: document.getElementById('windSpeedValue'),
  pressureValue:  document.getElementById('pressureValue'),
  errorMessage:   document.getElementById('errorMessage'),
  errorText:      document.getElementById('errorText'),
};


/* ----------------------------------------------------------
   disableSearch()
   ----------------------------------------------------------
   Disables the search button and input while an API call
   is in progress. Prevents duplicate requests and gives
   the user a visual cue that work is happening.
   ---------------------------------------------------------- */
function disableSearch() {
  DOM.searchBtn.disabled = true;
  DOM.searchInput.disabled = true;
  DOM.searchBtn.classList.add('search__btn--disabled');
}


/* ----------------------------------------------------------
   enableSearch()
   ----------------------------------------------------------
   Re-enables the search button and input after the API
   call completes (success or error).
   ---------------------------------------------------------- */
function enableSearch() {
  DOM.searchBtn.disabled = false;
  DOM.searchInput.disabled = false;
  DOM.searchBtn.classList.remove('search__btn--disabled');
}


/* ----------------------------------------------------------
   showLoading()
   ----------------------------------------------------------
   Displays the circular spinner inside the weather card.
   Hides the weather data content and any existing error.
   Also disables search to prevent duplicate requests.
   ---------------------------------------------------------- */
function showLoading() {
  // Show the weather card container (spinner lives inside it)
  DOM.weatherCard.classList.remove('hidden');

  // Show the spinner overlay inside the card
  DOM.weatherLoader.classList.add('active');
  DOM.weatherLoader.setAttribute('aria-hidden', 'false');

  // Hide the weather data content (city, temp, etc.)
  hideWeatherContent();

  // Hide any previous error
  hideError();

  // Prevent user from firing another request
  disableSearch();
}


/* ----------------------------------------------------------
   hideLoading()
   ----------------------------------------------------------
   Hides the loading spinner. Called after the API
   responds (success or error). Also re-enables search.
   ---------------------------------------------------------- */
function hideLoading() {
  DOM.weatherLoader.classList.remove('active');
  DOM.weatherLoader.setAttribute('aria-hidden', 'true');

  // Re-enable search controls
  enableSearch();
}


/* ----------------------------------------------------------
   hideWeatherContent()
   ----------------------------------------------------------
   Hides all individual weather data elements inside the
   card so only the spinner is visible during loading.
   This avoids showing stale data alongside the spinner.
   ---------------------------------------------------------- */
function hideWeatherContent() {
  DOM.weatherIcon.classList.add('hidden');
  DOM.cityName.classList.add('hidden');
  DOM.temperature.classList.add('hidden');
  DOM.weatherDesc.classList.add('hidden');

  // Hide divider and details grid
  const divider = DOM.weatherCard.querySelector('.weather-card__divider');
  const details = DOM.weatherCard.querySelector('.weather-card__details');
  if (divider) divider.classList.add('hidden');
  if (details) details.classList.add('hidden');
}


/* ----------------------------------------------------------
   showWeatherContent()
   ----------------------------------------------------------
   Reveals all weather data elements inside the card
   after the data has been populated.
   ---------------------------------------------------------- */
function showWeatherContent() {
  DOM.weatherIcon.classList.remove('hidden');
  DOM.cityName.classList.remove('hidden');
  DOM.temperature.classList.remove('hidden');
  DOM.weatherDesc.classList.remove('hidden');

  const divider = DOM.weatherCard.querySelector('.weather-card__divider');
  const details = DOM.weatherCard.querySelector('.weather-card__details');
  if (divider) divider.classList.remove('hidden');
  if (details) details.classList.remove('hidden');
}


/* ----------------------------------------------------------
   showError(message)
   ----------------------------------------------------------
   Displays a user-friendly error message with an icon
   below the search bar. Uses aria-live="polite" so screen
   readers announce the error without interrupting.

   @param {string} message — The error text to display
   ---------------------------------------------------------- */
function showError(message) {
  DOM.errorText.textContent = message;
  DOM.errorMessage.classList.add('active');

  // Hide the weather card entirely on errors
  DOM.weatherCard.classList.add('hidden');
}


/* ----------------------------------------------------------
   hideError()
   ----------------------------------------------------------
   Hides the error message component. Called at the start
   of every new search.
   ---------------------------------------------------------- */
function hideError() {
  DOM.errorMessage.classList.remove('active');
  DOM.errorText.textContent = '';
}


/* ----------------------------------------------------------
   clearWeather()
   ----------------------------------------------------------
   Resets all weather display fields to their default
   placeholder values. Called before every new search so
   stale data is never shown.
   ---------------------------------------------------------- */
function clearWeather() {
  DOM.cityName.textContent       = 'City Name';
  DOM.temperature.textContent    = '--°C';
  DOM.weatherDesc.textContent    = '--';
  DOM.feelsLikeValue.textContent = '--°C';
  DOM.humidityValue.textContent  = '--%';
  DOM.windSpeedValue.textContent = '-- m/s';
  DOM.pressureValue.textContent  = '-- hPa';

  // Reset icon to the default SVG placeholder
  DOM.weatherIcon.innerHTML = `
    <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor"
         stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>
      <path d="M22 10a2 2 0 0 0-2-2h-.6"/>
    </svg>
  `;

  // Hide errors
  hideError();
}


/* ----------------------------------------------------------
   updateWeather(data)
   ----------------------------------------------------------
   Populates the weather card with live data from the
   OpenWeatherMap API response.

   @param {Object} data — Parsed JSON from getWeatherByCity()

   API Response Structure (relevant fields):
   {
     name:    "London",
     sys:     { country: "GB" },
     main:    { temp, feels_like, humidity, pressure },
     weather: [{ description, icon }],
     wind:    { speed }
   }
   ---------------------------------------------------------- */
function updateWeather(data) {
  // --- Destructure the data we need ---
  const { name, sys, main, weather, wind } = data;

  // --- City & Country ---
  DOM.cityName.textContent = `${name}, ${sys.country}`;

  // --- Temperature (rounded to nearest integer) ---
  DOM.temperature.textContent = `${Math.round(main.temp)}°C`;

  // --- Weather Description (capitalize each word) ---
  DOM.weatherDesc.textContent = capitalizeWords(weather[0].description);

  // --- Detail Stats ---
  DOM.feelsLikeValue.textContent = `${Math.round(main.feels_like)}°C`;
  DOM.humidityValue.textContent  = `${main.humidity}%`;
  DOM.windSpeedValue.textContent = `${main.wind_speed ?? wind.speed} m/s`;
  DOM.pressureValue.textContent  = `${main.pressure} hPa`;

  // --- Weather Icon (from OpenWeatherMap CDN) ---
  const iconCode = weather[0].icon;
  const iconUrl  = `https://openweathermap.org/img/wn/${iconCode}@2x.png`;

  DOM.weatherIcon.innerHTML = `
    <img
      src="${iconUrl}"
      alt="${weather[0].description}"
      width="80"
      height="80"
    />
  `;

  // --- Reveal the weather card and its content ---
  DOM.weatherCard.classList.remove('hidden');
  showWeatherContent();
}


/* ----------------------------------------------------------
   THEME_MAP — Weather Condition → CSS Class
   ----------------------------------------------------------
   Maps the API's weather.main string to a CSS class name.
   Each condition has a day and night variant.
   The CSS classes are defined in style.css (section 16+).

   OpenWeatherMap conditions reference:
   https://openweathermap.org/weather-conditions
   ---------------------------------------------------------- */
const THEME_MAP = {
  Clear:        { day: 'theme-clear-day',        night: 'theme-clear-night' },
  Clouds:       { day: 'theme-clouds-day',       night: 'theme-clouds-night' },
  Rain:         { day: 'theme-rain-day',          night: 'theme-rain-night' },
  Drizzle:      { day: 'theme-rain-day',          night: 'theme-rain-night' },
  Thunderstorm: { day: 'theme-thunderstorm-day',  night: 'theme-thunderstorm-night' },
  Snow:         { day: 'theme-snow-day',          night: 'theme-snow-night' },
  Mist:         { day: 'theme-mist-day',          night: 'theme-mist-night' },
  Fog:          { day: 'theme-mist-day',          night: 'theme-mist-night' },
  Haze:         { day: 'theme-mist-day',          night: 'theme-mist-night' },
  Smoke:        { day: 'theme-mist-day',          night: 'theme-mist-night' },
  Dust:         { day: 'theme-dust-day',          night: 'theme-dust-night' },
  Sand:         { day: 'theme-dust-day',          night: 'theme-dust-night' },
  Ash:          { day: 'theme-dust-day',          night: 'theme-dust-night' },
  Squall:       { day: 'theme-thunderstorm-day',  night: 'theme-thunderstorm-night' },
  Tornado:      { day: 'theme-thunderstorm-day',  night: 'theme-thunderstorm-night' },
};

/* Default theme when the condition is unknown */
const THEME_DEFAULT = { day: 'theme-default-day', night: 'theme-default-night' };


/* ----------------------------------------------------------
   ALL_THEME_CLASSES — Flat list of every possible theme class
   ----------------------------------------------------------
   Built dynamically from THEME_MAP so we never forget to
   update it when adding a new theme.
   ---------------------------------------------------------- */
const ALL_THEME_CLASSES = [
  ...new Set(
    Object.values(THEME_MAP)
      .flatMap((t) => [t.day, t.night])
  ),
  THEME_DEFAULT.day,
  THEME_DEFAULT.night,
];


/* ----------------------------------------------------------
   currentTheme — Tracks the active theme class
   ----------------------------------------------------------
   Used to avoid redundant DOM updates when the same city
   is searched again or the weather hasn't changed.
   ---------------------------------------------------------- */
let currentTheme = null;


/* ----------------------------------------------------------
   updateTheme(weatherData)
   ----------------------------------------------------------
   Applies a dynamic background theme to <body> based on
   the current weather condition and day/night status.

   @param {Object} weatherData — Full API response from
                                  getWeatherByCity()

   Logic:
   1. Extract the primary weather condition (weather[0].main)
   2. Determine day/night using dt, sunrise, sunset
   3. Look up the matching theme class from THEME_MAP
   4. Skip if the theme hasn't changed (performance)
   5. Remove all old theme classes, apply the new one
   ---------------------------------------------------------- */
function updateTheme(weatherData) {
  const { weather, dt, sys } = weatherData;

  // 1. Get the primary weather condition (e.g. "Clear", "Rain")
  const condition = weather[0].main;

  // 2. Determine if it's day or night at the searched location
  const isDay = isDaytime(dt, sys.sunrise, sys.sunset);
  const period = isDay ? 'day' : 'night';

  // 3. Look up the theme — fall back to default for unknown conditions
  const themeEntry = THEME_MAP[condition] || THEME_DEFAULT;
  const themeClass = themeEntry[period];

  // 4. Skip DOM update if the theme hasn't changed
  if (themeClass === currentTheme) return;

  // 5. Remove all previous theme classes from <body>
  document.body.classList.remove(...ALL_THEME_CLASSES);

  // 6. Apply the new theme class
  document.body.classList.add(themeClass);

  // 7. Cache the active theme
  currentTheme = themeClass;
}


/* ----------------------------------------------------------
   resetTheme()
   ----------------------------------------------------------
   Removes all weather theme classes from <body>.
   Called when the search fails or the user clears data,
   returning the app to its default appearance.
   ---------------------------------------------------------- */
function resetTheme() {
  document.body.classList.remove(...ALL_THEME_CLASSES);
  currentTheme = null;
}
