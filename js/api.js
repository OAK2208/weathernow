/* ==========================================================
   api.js — API Calls & Data Fetching
   WeatherNow — Phase 4 (Error Handling & Loading)
   ==========================================================
   Handles:
   - Fetching current weather data from OpenWeatherMap
   - Building the request URL from CONFIG values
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
   getWeatherByCity(city)
   ----------------------------------------------------------
   Fetches current weather data for a given city name.

   @param  {string} city — The city name to search for
   @returns {Object}     — Parsed JSON weather data
   @throws {Error}       — Descriptive, user-friendly error

   Error handling covers:
   - 404: City not found
   - 401: Invalid API key
   - 429: Rate limit exceeded
   - Network offline / DNS failure
   - Request timeout (AbortController)

   Usage:
     const data = await getWeatherByCity('London');
   ---------------------------------------------------------- */
async function getWeatherByCity(city) {
  // 1. Build the full API URL with query parameters
  const url = `${CONFIG.BASE_URL}?q=${encodeURIComponent(city)}&appid=${CONFIG.API_KEY}&units=${CONFIG.UNITS}&lang=${CONFIG.LANG}`;

  // 2. Set up an AbortController to enforce a request timeout.
  //    If the server doesn't respond within REQUEST_TIMEOUT_MS,
  //    the fetch is aborted and a timeout error is thrown.
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    // 3. Make the network request with the abort signal
    const response = await fetch(url, { signal: controller.signal });

    // 4. Parse the JSON body (even error responses return JSON)
    const data = await response.json();

    // 5. Handle HTTP errors — OpenWeatherMap returns a "cod" field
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

    // 6. Return the parsed weather data on success
    return data;

  } catch (error) {
    // 7. Categorise network-level errors into user-friendly messages.
    //    These errors occur BEFORE we get an HTTP response.

    // Re-throw errors we already formatted (from step 5)
    if (error.message && !error.message.includes('fetch')) {
      // Check if it's one of our custom messages (not a raw browser error)
      const isCustomError = [
        'City not found',
        'Invalid API key',
        'Too many requests',
        'Something went wrong',
      ].some((msg) => error.message.includes(msg));

      if (isCustomError) {
        throw error;
      }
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
    // 8. Always clear the timeout to prevent memory leaks
    clearTimeout(timeoutId);
  }
}
