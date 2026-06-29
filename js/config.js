/* ==========================================================
   config.js — App Configuration & Constants
   WeatherNow — Phase 3 (API Integration)
   ==========================================================
   Stores:
   - API key for OpenWeatherMap
   - Base URL for the weather endpoint
   - Default settings (units, language)

   HOW TO USE:
   Replace "YOUR_API_KEY" with your real OpenWeatherMap key.
   Get a free key at → https://openweathermap.org/appid
   ========================================================== */

'use strict';

/**
 * CONFIG — Central configuration object.
 * All API-related constants are stored here so they can
 * be updated in a single place.
 */
const CONFIG = {
  // 🔑 Your OpenWeatherMap API key (replace with your own)
  API_KEY: 'ac17edec19fd7766edd8c52db285b8fb',

  // 🌐 Base URL for the "Current Weather" endpoint
  BASE_URL: 'https://api.openweathermap.org/data/2.5/weather',

  // 📐 Units — 'metric' gives °C & m/s (use 'imperial' for °F & mph)
  UNITS: 'metric',

  // 🌍 Language code for weather descriptions
  LANG: 'en',
};
