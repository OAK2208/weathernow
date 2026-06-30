/* ==========================================================
   ui.js — UI Rendering & DOM Manipulation
   WeatherNow — Phase 6 (Geolocation)
   ==========================================================
   Handles:
   - Caching DOM element references
   - Showing / hiding the circular loading spinner
   - Disabling / enabling search + location controls
   - Displaying error messages with icon
   - Updating the weather card with live API data
   - Clearing old data before a new search
   - Dynamic weather themes

   Depends on: utils.js (capitalizeWords, isDaytime)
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
  locationBtn:    document.getElementById('locationBtn'),
  historySection: document.getElementById('historySection'),
  historyList:    document.getElementById('historyList'),
  clearHistoryBtn:document.getElementById('clearHistoryBtn'),
  celsiusBtn:     document.getElementById('celsiusBtn'),
  fahrenheitBtn:  document.getElementById('fahrenheitBtn'),
  unitToggle:     document.getElementById('unitToggle'),
  forecastSection:document.getElementById('forecastSection'),
  forecastLoader: document.getElementById('forecastLoader'),
  forecastError:  document.getElementById('forecastError'),
  forecastGrid:   document.getElementById('forecastGrid'),
  aqiSection:     document.getElementById('aqiSection'),
  aqiLoader:      document.getElementById('aqiLoader'),
  aqiError:       document.getElementById('aqiError'),
  aqiContent:     document.getElementById('aqiContent'),
  aqiBadge:       document.getElementById('aqiBadge'),
  aqiValue:       document.getElementById('aqiValue'),
  aqiStatus:      document.getElementById('aqiStatus'),
  aqiRecommendation: document.getElementById('aqiRecommendation'),
  aqiAdviceList:  document.getElementById('aqiAdviceList'),
  aqiPm25:        document.getElementById('aqiPm25'),
  aqiPm10:        document.getElementById('aqiPm10'),
  aqiCo:          document.getElementById('aqiCo'),
  aqiNo2:         document.getElementById('aqiNo2'),
  aqiSo2:         document.getElementById('aqiSo2'),
  aqiO3:          document.getElementById('aqiO3'),
  alertsSection:  document.getElementById('alertsSection'),
  alertsLoader:   document.getElementById('alertsLoader'),
  alertsContent:  document.getElementById('alertsContent'),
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
  // Also disable location button to prevent concurrent requests
  disableLocationBtn();

  // Disable search history buttons and clear button
  const historyButtons = DOM.historyList.querySelectorAll('.history__item');
  historyButtons.forEach((btn) => {
    btn.disabled = true;
    btn.classList.add('history__item--disabled');
  });
  DOM.clearHistoryBtn.disabled = true;
  DOM.clearHistoryBtn.classList.add('history__clear-btn--disabled');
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
  // Also re-enable location button
  enableLocationBtn();

  // Enable search history buttons and clear button
  const historyButtons = DOM.historyList.querySelectorAll('.history__item');
  historyButtons.forEach((btn) => {
    btn.disabled = false;
    btn.classList.remove('history__item--disabled');
  });
  DOM.clearHistoryBtn.disabled = false;
  DOM.clearHistoryBtn.classList.remove('history__clear-btn--disabled');
}


/* ----------------------------------------------------------
   disableLocationBtn()
   ----------------------------------------------------------
   Disables the location button during any loading state.
   ---------------------------------------------------------- */
function disableLocationBtn() {
  DOM.locationBtn.disabled = true;
  DOM.locationBtn.classList.add('location-btn--disabled');
}


/* ----------------------------------------------------------
   enableLocationBtn()
   ----------------------------------------------------------
   Re-enables the location button after loading completes.
   ---------------------------------------------------------- */
function enableLocationBtn() {
  DOM.locationBtn.disabled = false;
  DOM.locationBtn.classList.remove('location-btn--disabled');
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

  // Clear forecast
  clearForecast();

  // Clear AQI
  clearAqi();

  // Clear alerts
  clearAlerts();
}


/* ----------------------------------------------------------
   updateWeather(data, unit)
   ----------------------------------------------------------
   Populates the weather card with live data from the
   OpenWeatherMap API response.

   @param {Object} data — Parsed JSON from getWeatherByCity()
   @param {string} [unit='metric'] — Active temperature unit

   API Response Structure (relevant fields):
   {
     name:    "London",
     sys:     { country: "GB" },
     main:    { temp, feels_like, humidity, pressure },
     weather: [{ description, icon }],
     wind:    { speed }
   }
   ---------------------------------------------------------- */
function updateWeather(data, unit = 'metric') {
  // --- Destructure the data we need ---
  const { name, sys, main, weather } = data;

  // --- City & Country ---
  DOM.cityName.textContent = `${name}, ${sys.country}`;

  // --- Weather Description (capitalize each word) ---
  DOM.weatherDesc.textContent = capitalizeWords(weather[0].description);

  // --- Humidity & Pressure (these are static unit-agnostic stats) ---
  DOM.humidityValue.textContent  = `${main.humidity}%`;
  DOM.pressureValue.textContent  = `${main.pressure} hPa`;

  // --- Temperature, Feels Like, & Wind Speed (unit-specific values) ---
  updateWeatherValues(data, unit);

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


/* ----------------------------------------------------------
   renderSearchHistory()
   ----------------------------------------------------------
   Renders the recent searches list. Saves the JSON stringified
   history array to compare on subsequent requests, ensuring
   the DOM is only re-rendered when changes occur.
   ---------------------------------------------------------- */
let lastRenderedHistory = null;

function renderSearchHistory() {
  const history = getSearchHistory();
  const historyString = JSON.stringify(history);

  // Performance optimization: prevent unnecessary DOM re-writes
  if (historyString === lastRenderedHistory) {
    return;
  }
  lastRenderedHistory = historyString;

  // Empty state handling
  if (history.length === 0) {
    DOM.historyList.innerHTML = '<p class="history__empty">No recent searches</p>';
    DOM.clearHistoryBtn.classList.add('hidden');
    return;
  }

  DOM.clearHistoryBtn.classList.remove('hidden');

  // Map each search query to an accessible button element
  DOM.historyList.innerHTML = history
    .map((city) => {
      return `
        <button
          type="button"
          class="history__item"
          data-city="${city}"
          aria-label="Search weather for ${city}"
        >${city}</button>
      `;
    })
    .join('');
}


/* ----------------------------------------------------------
   updateWeatherValues(data, unit)
   ----------------------------------------------------------
   Updates only the temperature, feels-like, and wind speed values
   in the UI based on the chosen unit. Avoids re-rendering
   the entire weather card.
   ---------------------------------------------------------- */
function updateWeatherValues(data, unit) {
  if (!data) return;

  const { main, wind } = data;

  // Convert & update current temp
  const tempVal = convertTemperature(main.temp, unit);
  DOM.temperature.textContent = `${Math.round(tempVal)}°${
    unit === 'metric' ? 'C' : 'F'
  }`;

  // Convert & update feels-like temp
  const feelsLikeVal = convertTemperature(main.feels_like, unit);
  DOM.feelsLikeValue.textContent = `${Math.round(feelsLikeVal)}°${
    unit === 'metric' ? 'C' : 'F'
  }`;

  // Convert & update wind speed (m/s for metric, mph for imperial)
  const baseWindSpeed = wind.speed;
  const windVal = convertWindSpeed(baseWindSpeed, unit);
  DOM.windSpeedValue.textContent = `${windVal.toFixed(1)} ${
    unit === 'metric' ? 'm/s' : 'mph'
  }`;
}


/* ----------------------------------------------------------
   updateUnitToggleUI(activeUnit)
   ----------------------------------------------------------
   Updates the active/highlight styles and aria-pressed attributes
   of the temperature unit toggle buttons.
   ---------------------------------------------------------- */
function updateUnitToggleUI(activeUnit) {
  if (activeUnit === 'metric') {
    DOM.celsiusBtn.classList.add('unit-toggle__btn--active');
    DOM.celsiusBtn.setAttribute('aria-pressed', 'true');
    DOM.fahrenheitBtn.classList.remove('unit-toggle__btn--active');
    DOM.fahrenheitBtn.setAttribute('aria-pressed', 'false');
  } else {
    DOM.celsiusBtn.classList.remove('unit-toggle__btn--active');
    DOM.celsiusBtn.setAttribute('aria-pressed', 'false');
    DOM.fahrenheitBtn.classList.add('unit-toggle__btn--active');
    DOM.fahrenheitBtn.setAttribute('aria-pressed', 'true');
  }
}


/* ----------------------------------------------------------
   showForecastLoading()
   ----------------------------------------------------------
   Reveals the forecast container, displays the skeleton loader,
   and hides the forecast grid/errors.
   ---------------------------------------------------------- */
function showForecastLoading() {
  DOM.forecastSection.classList.remove('hidden');
  DOM.forecastLoader.classList.remove('hidden');
  DOM.forecastLoader.setAttribute('aria-hidden', 'false');
  DOM.forecastGrid.classList.add('hidden');
  DOM.forecastError.classList.add('hidden');
}


/* ----------------------------------------------------------
   hideForecastLoading()
   ----------------------------------------------------------
   Hides the forecast skeleton loader cards.
   ---------------------------------------------------------- */
function hideForecastLoading() {
  DOM.forecastLoader.classList.add('hidden');
  DOM.forecastLoader.setAttribute('aria-hidden', 'true');
}


/* ----------------------------------------------------------
   showForecastError()
   ----------------------------------------------------------
   Reveals the forecast container and shows a fallback error message
   indicating forecast retrieval failed, while preserving current weather.
   ---------------------------------------------------------- */
function showForecastError() {
  DOM.forecastSection.classList.remove('hidden');
  DOM.forecastError.classList.remove('hidden');
  DOM.forecastGrid.classList.add('hidden');
  hideForecastLoading();
}


/* ----------------------------------------------------------
   clearForecast()
   ----------------------------------------------------------
   Hides and clears the forecast section. Called during new searches.
   ---------------------------------------------------------- */
function clearForecast() {
  DOM.forecastSection.classList.add('hidden');
  DOM.forecastError.classList.add('hidden');
  DOM.forecastGrid.innerHTML = '';
}


/* ----------------------------------------------------------
   updateForecast(processedDays, unit)
   ----------------------------------------------------------
   Renders the 5 processed forecast days inside the forecast grid.
   ---------------------------------------------------------- */
function updateForecast(processedDays, unit = 'metric') {
  if (!processedDays || processedDays.length === 0) {
    showForecastError();
    return;
  }

  // Hide errors and show forecast grid
  DOM.forecastError.classList.add('hidden');
  DOM.forecastGrid.classList.remove('hidden');

  // Render cards
  DOM.forecastGrid.innerHTML = processedDays
    .map((day) => {
      const maxTemp = convertTemperature(day.tempMax, unit);
      const minTemp = convertTemperature(day.tempMin, unit);
      const iconUrl = `https://openweathermap.org/img/wn/${day.icon}@2x.png`;
      const descCapitalized = capitalizeWords(day.description);

      return `
        <article class="forecast__card" aria-label="Forecast for ${day.dayName}">
          <h3 class="forecast__day">${day.dayName}</h3>
          <div class="forecast__icon">
            <img
              src="${iconUrl}"
              alt="${day.description}"
              width="48"
              height="48"
              loading="lazy"
            />
          </div>
          <p class="forecast__desc" title="${descCapitalized}">${descCapitalized}</p>
          <div class="forecast__temps">
            <span class="forecast__temp-max" data-celsius="${day.tempMax}" aria-label="Maximum temperature">${Math.round(maxTemp)}°</span>
            <span class="forecast__temp-min" data-celsius="${day.tempMin}" aria-label="Minimum temperature">${Math.round(minTemp)}°</span>
          </div>
        </article>
      `;
    })
    .join('');
}


/* ----------------------------------------------------------
   updateForecastValues(unit)
   ----------------------------------------------------------
   Updates only the temperature text nodes within already rendered
   forecast cards when switching units, preventing DOM rebuilding.
   ---------------------------------------------------------- */
function updateForecastValues(unit) {
  const maxSpans = DOM.forecastGrid.querySelectorAll('.forecast__temp-max');
  const minSpans = DOM.forecastGrid.querySelectorAll('.forecast__temp-min');

  maxSpans.forEach((span) => {
    const c = parseFloat(span.dataset.celsius);
    if (!isNaN(c)) {
      const temp = convertTemperature(c, unit);
      span.textContent = `${Math.round(temp)}°`;
    }
  });

  minSpans.forEach((span) => {
    const c = parseFloat(span.dataset.celsius);
    if (!isNaN(c)) {
      const temp = convertTemperature(c, unit);
      span.textContent = `${Math.round(temp)}°`;
    }
  });
}


/* ----------------------------------------------------------
   Phase 10: Air Quality Index UI Rendering
   ---------------------------------------------------------- */

/**
 * Toggles AQI section state to loading: displays loader, hides content/errors.
 */
function showAqiLoading() {
  if (DOM.aqiSection) DOM.aqiSection.classList.remove('hidden');
  if (DOM.aqiLoader) {
    DOM.aqiLoader.classList.remove('hidden');
    DOM.aqiLoader.setAttribute('aria-hidden', 'false');
  }
  if (DOM.aqiContent) DOM.aqiContent.classList.add('hidden');
  if (DOM.aqiError) DOM.aqiError.classList.add('hidden');
}

/**
 * Hides AQI loading skeleton.
 */
function hideAqiLoading() {
  if (DOM.aqiLoader) {
    DOM.aqiLoader.classList.add('hidden');
    DOM.aqiLoader.setAttribute('aria-hidden', 'true');
  }
}

/**
 * Displays error state for the AQI section.
 */
function showAqiError() {
  if (DOM.aqiSection) DOM.aqiSection.classList.remove('hidden');
  if (DOM.aqiError) DOM.aqiError.classList.remove('hidden');
  if (DOM.aqiContent) DOM.aqiContent.classList.add('hidden');
  hideAqiLoading();
}

/**
 * Resets AQI details and hides the card.
 */
function clearAqi() {
  if (DOM.aqiSection) DOM.aqiSection.classList.add('hidden');
  if (DOM.aqiError) DOM.aqiError.classList.add('hidden');
  if (DOM.aqiValue) DOM.aqiValue.textContent = '--';
  if (DOM.aqiStatus) DOM.aqiStatus.textContent = '--';
  if (DOM.aqiRecommendation) DOM.aqiRecommendation.textContent = '--';
  if (DOM.aqiAdviceList) DOM.aqiAdviceList.innerHTML = '';
  if (DOM.aqiPm25) DOM.aqiPm25.textContent = '--';
  if (DOM.aqiPm10) DOM.aqiPm10.textContent = '--';
  if (DOM.aqiCo) DOM.aqiCo.textContent = '--';
  if (DOM.aqiNo2) DOM.aqiNo2.textContent = '--';
  if (DOM.aqiSo2) DOM.aqiSo2.textContent = '--';
  if (DOM.aqiO3) DOM.aqiO3.textContent = '--';
  if (DOM.aqiBadge) DOM.aqiBadge.setAttribute('data-aqi', '1');
}

/**
 * Populates AQI card elements and renders recommendations & pollutants.
 */
function updateAqi(aqiData) {
  if (!aqiData || !aqiData.list || aqiData.list.length === 0) {
    showAqiError();
    return;
  }

  // Hide errors and reveal AQI content
  if (DOM.aqiError) DOM.aqiError.classList.add('hidden');
  if (DOM.aqiContent) DOM.aqiContent.classList.remove('hidden');

  const mainData = aqiData.list[0];
  const aqi = mainData.main.aqi; // 1 to 5
  const components = mainData.components; // pollutant concentrations

  // Update badge and numeric value
  if (DOM.aqiValue) DOM.aqiValue.textContent = aqi;
  if (DOM.aqiBadge) DOM.aqiBadge.setAttribute('data-aqi', aqi);

  // Map values to custom specifications
  const desc = getAQIDescription(aqi);
  if (DOM.aqiStatus) DOM.aqiStatus.textContent = desc.status;
  if (DOM.aqiRecommendation) DOM.aqiRecommendation.textContent = desc.summary;

  // Render bullet list of advice
  if (DOM.aqiAdviceList && desc.advice) {
    DOM.aqiAdviceList.innerHTML = desc.advice
      .map(
        (item) => `
        <li class="aqi__advice-item">
          <span class="aqi__advice-check" aria-hidden="true">${desc.adviceIcon}</span>
          <span class="aqi__advice-text">${item}</span>
        </li>
      `
      )
      .join('');
  }

  // Render individual pollutants with 1 decimal accuracy (if present)
  if (components) {
    if (DOM.aqiPm25 && components.pm2_5 !== undefined) DOM.aqiPm25.textContent = components.pm2_5.toFixed(1);
    if (DOM.aqiPm10 && components.pm10 !== undefined) DOM.aqiPm10.textContent = components.pm10.toFixed(1);
    if (DOM.aqiCo && components.co !== undefined) DOM.aqiCo.textContent = components.co.toFixed(1);
    if (DOM.aqiNo2 && components.no2 !== undefined) DOM.aqiNo2.textContent = components.no2.toFixed(1);
    if (DOM.aqiSo2 && components.so2 !== undefined) DOM.aqiSo2.textContent = components.so2.toFixed(1);
    if (DOM.aqiO3 && components.o3 !== undefined) DOM.aqiO3.textContent = components.o3.toFixed(1);
  }
}


/* ==========================================================
   27. SMART WEATHER ALERTS UI LIFECYCLE
   ========================================================== */

/**
 * Shows the alerts loader skeleton.
 */
function showAlertsLoading() {
  if (DOM.alertsSection) DOM.alertsSection.classList.remove('hidden');
  if (DOM.alertsLoader) {
    DOM.alertsLoader.classList.remove('hidden');
    DOM.alertsLoader.setAttribute('aria-hidden', 'false');
  }
  if (DOM.alertsContent) DOM.alertsContent.classList.add('hidden');
}

/**
 * Hides the alerts loader skeleton.
 */
function hideAlertsLoading() {
  if (DOM.alertsLoader) {
    DOM.alertsLoader.classList.add('hidden');
    DOM.alertsLoader.setAttribute('aria-hidden', 'true');
  }
}

/**
 * Clears and hides the alerts section.
 */
function clearAlerts() {
  if (DOM.alertsSection) DOM.alertsSection.classList.add('hidden');
  if (DOM.alertsContent) {
    DOM.alertsContent.innerHTML = '';
    DOM.alertsContent.classList.add('hidden');
  }
}

/**
 * Updates the Smart Weather Alerts section using generated alerts.
 * @param {Object} weatherData — Current weather API response
 * @param {Object} forecastData — Forecast API response
 * @param {Object} aqiData — AQI API response
 */
function updateAlerts(weatherData, forecastData, aqiData) {
  if (!weatherData) {
    clearAlerts();
    return;
  }

  // Generate the active alerts array (max 3 items)
  const activeAlerts = generateAlerts(weatherData, forecastData, aqiData);

  if (!activeAlerts || activeAlerts.length === 0) {
    clearAlerts();
    return;
  }

  // Build HTML representation
  const alertsHtml = activeAlerts
    .map(
      (alert) => `
      <div class="alert-item alert-item--${alert.accent}" role="status">
        <span class="alert-item__icon" aria-hidden="true">${alert.icon}</span>
        <div class="alert-item__text">
          <h3 class="alert-item__title">${alert.title}</h3>
          <p class="alert-item__desc">${alert.desc}</p>
        </div>
      </div>
    `
    )
    .join('');

  if (DOM.alertsContent) {
    DOM.alertsContent.innerHTML = alertsHtml;
    DOM.alertsContent.classList.remove('hidden');
  }

  if (DOM.alertsSection) {
    DOM.alertsSection.classList.remove('hidden');
  }
}


