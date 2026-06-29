/* ==========================================================
   utils.js — Utility / Helper Functions
   WeatherNow — Phase 3 (API Integration)
   ==========================================================
   Contains:
   - Input validation & sanitisation
   - Text formatting helpers
   - General-purpose utilities

   All functions are pure (no side-effects) and reusable.
   ========================================================== */

'use strict';

/* ----------------------------------------------------------
   validateCityInput(value)
   ----------------------------------------------------------
   Trims whitespace and checks that the input is not empty.
   Returns the trimmed string if valid, or null if invalid.
   ---------------------------------------------------------- */
function validateCityInput(value) {
  // Remove leading/trailing whitespace
  const trimmed = value.trim();

  // Return null for empty strings so callers can handle it
  if (trimmed === '') {
    return null;
  }

  return trimmed;
}

/* ----------------------------------------------------------
   capitalizeWords(str)
   ----------------------------------------------------------
   Capitalizes the first letter of every word in a string.
   Used to format weather descriptions like "clear sky" → "Clear Sky".
   ---------------------------------------------------------- */
function capitalizeWords(str) {
  return str
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/* ----------------------------------------------------------
   isDaytime(dt, sunrise, sunset)
   ----------------------------------------------------------
   Determines whether it is currently day or night at the
   searched city, using Unix timestamps from the API.

   @param {number} dt      — Current time (Unix, seconds)
   @param {number} sunrise — Sunrise time (Unix, seconds)
   @param {number} sunset  — Sunset time (Unix, seconds)
   @returns {boolean}      — true if daytime, false if night
   ---------------------------------------------------------- */
function isDaytime(dt, sunrise, sunset) {
  return dt >= sunrise && dt < sunset;
}
