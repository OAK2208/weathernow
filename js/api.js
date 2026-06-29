/* ==========================================================
   api.js — API Calls & Data Fetching
   WeatherNow — Phase 9 (5-Day Forecast)
   ==========================================================
   Handles:
   - Fetching current weather by city name
   - Fetching current weather by coordinates (lat/lon)
   - Shared fetch logic via fetchWeather() helper
   - Building request URLs from CONFIG values
   - Parsing JSON responses
   - Throwing meaningful, user-friendly errors
   - Network error detection (offline, timeout, DNS failure)

   Depends on: config.js (CONFIG object)
   ========================================================== */

'use strict';

/* ----------------------------------------------------------
   REQUEST_TIMEOUT_MS
   ----------------------------------------------------------
   Maximum time (in milliseconds) to wait for a response
   before aborting the fetch. Prevents the app from hanging
   indefinitely on slow or unresponsive networks.
   ---------------------------------------------------------- */
const REQUEST_TIMEOUT_MS = 10000; // 10 seconds


/* ----------------------------------------------------------
   fetchWeather(url)
   ----------------------------------------------------------
   Shared fetch helper — used by both getWeatherByCity()
   and getWeatherByCoordinates(). Handles the entire
   fetch → parse → error chain so logic is never duplicated.

   @param  {string} url — The full API URL to fetch
   @returns {Object}    — Parsed JSON weather data
   @throws {Error}      — Descriptive, user-friendly error
   ---------------------------------------------------------- */
async function fetchWeather(url) {
  // 1. Set up an AbortController to enforce a request timeout.
  //    If the server doesn't respond within REQUEST_TIMEOUT_MS,
  //    the fetch is aborted and a timeout error is thrown.
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    // 2. Make the network request with the abort signal
    const response = await fetch(url, { signal: controller.signal });

    // 3. Parse the JSON body (even error responses return JSON)
    const data = await response.json();

    // 4. Handle HTTP errors — OpenWeatherMap returns a "cod" field
    //    that is NOT always an integer (can be "404" as a string)
    if (!response.ok) {
      switch (Number(data.cod)) {
        case 404:
          throw new Error('City not found. Please try another city.');
        case 401:
          throw new Error('Invalid API key. Please check your configuration.');
        case 429:
          throw new Error('Too many requests. Please wait a moment and try again.');
        default:
          throw new Error(data.message || `Something went wrong (Error ${response.status}).`);
      }
    }

    // 5. Return the parsed weather data on success
    return data;

  } catch (error) {
    // 6. Categorise network-level errors into user-friendly messages.
    //    These errors occur BEFORE we get an HTTP response.

    // Re-throw errors we already formatted (from step 4)
    const isCustomError = [
      'City not found',
      'Invalid API key',
      'Too many requests',
      'Something went wrong',
    ].some((msg) => error.message.includes(msg));

    if (isCustomError) {
      throw error;
    }

    // AbortController timeout
    if (error.name === 'AbortError') {
      throw new Error('Request timed out. Please check your connection and try again.');
    }

    // Network failure (offline, DNS, CORS, etc.)
    if (error instanceof TypeError) {
      throw new Error('Unable to connect. Please check your internet connection.');
    }

    // Catch-all for unexpected errors
    throw new Error('Unable to connect. Please check your internet connection.');

  } finally {
    // 7. Always clear the timeout to prevent memory leaks
    clearTimeout(timeoutId);
  }
}


/* ----------------------------------------------------------
   getWeatherByCity(city)
   ----------------------------------------------------------
   Fetches current weather data for a given city name.

   @param  {string} city — The city name to search for
   @returns {Object}     — Parsed JSON weather data
   @throws {Error}       — Descriptive, user-friendly error

   Usage:
     const data = await getWeatherByCity('London');
   ---------------------------------------------------------- */
async function getWeatherByCity(city) {
  const url = `${CONFIG.BASE_URL}?q=${encodeURIComponent(city)}&appid=${CONFIG.API_KEY}&units=${CONFIG.UNITS}&lang=${CONFIG.LANG}`;
  return fetchWeather(url);
}


/* ----------------------------------------------------------
   getWeatherByCoordinates(lat, lon)
   ----------------------------------------------------------
   Fetches current weather data for a given latitude and
   longitude. Used by the geolocation feature.

   @param  {number} lat — Latitude
   @param  {number} lon — Longitude
   @returns {Object}    — Parsed JSON weather data
   @throws {Error}      — Descriptive, user-friendly error

   Usage:
     const data = await getWeatherByCoordinates(51.5074, -0.1278);
   ---------------------------------------------------------- */
async function getWeatherByCoordinates(lat, lon) {
  const url = `${CONFIG.BASE_URL}?lat=${lat}&lon=${lon}&appid=${CONFIG.API_KEY}&units=${CONFIG.UNITS}&lang=${CONFIG.LANG}`;
  return fetchWeather(url);
}


/* ----------------------------------------------------------
   getForecastByCity(city)
   ----------------------------------------------------------
   Fetches 5-day / 3-hour forecast data for a given city name.

   @param  {string} city — The city name to search for
   @returns {Object}     — Parsed JSON forecast data
   @throws {Error}       — Descriptive error on failure
   ---------------------------------------------------------- */
async function getForecastByCity(city) {
  const url = `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(city)}&appid=${CONFIG.API_KEY}&units=${CONFIG.UNITS}&lang=${CONFIG.LANG}`;
  return fetchWeather(url);
}


/* ----------------------------------------------------------
   getForecastByCoordinates(lat, lon)
   ----------------------------------------------------------
   Fetches 5-day / 3-hour forecast data for a given latitude and
   longitude. Used by the geolocation feature.

   @param  {number} lat — Latitude
   @param  {number} lon — Longitude
   @returns {Object}    — Parsed JSON forecast data
   @throws {Error}      — Descriptive error on failure
   ---------------------------------------------------------- */
async function getForecastByCoordinates(lat, lon) {
  const url = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${CONFIG.API_KEY}&units=${CONFIG.UNITS}&lang=${CONFIG.LANG}`;
  return fetchWeather(url);
}


/* ----------------------------------------------------------
   getAirQuality(lat, lon)
   ----------------------------------------------------------
   Fetches air quality/pollution data for given coordinates.

   @param  {number} lat — Latitude
   @param  {number} lon — Longitude
   @returns {Object}    — Parsed JSON air pollution data
   @throws {Error}      — Descriptive error on failure
   ---------------------------------------------------------- */
async function getAirQuality(lat, lon) {
  const url = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${CONFIG.API_KEY}`;
  return fetchWeather(url);
}

