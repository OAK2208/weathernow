/* ==========================================================
   utils.js — Utility / Helper Functions
   WeatherNow — Phase 8 (Temperature Unit Toggle)
   ==========================================================
   Contains:
   - Input validation & sanitisation
   - Text formatting helpers
   - General-purpose utilities
   - LocalStorage search history storage handlers

   All functions are pure (no side-effects) or scoped helpers.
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

/* ----------------------------------------------------------
   LocalStorage History Helpers
   ---------------------------------------------------------- */
const HISTORY_KEY = 'weatherNow_searchHistory';
const MAX_HISTORY_ITEMS = 5;

/**
 * Retrieves the search history array from localStorage.
 * @returns {string[]} Array of city names
 */
function getSearchHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error('Failed to parse search history from localStorage:', e);
    return [];
  }
}

/**
 * Saves a city to the search history in localStorage.
 * Removes duplicate entries (case-insensitive) and moves the city
 * to the top. Caps the total history size at MAX_HISTORY_ITEMS.
 * @param {string} city - The city name
 */
function saveSearchHistory(city) {
  if (!city) return;
  const history = getSearchHistory();
  const formattedCity = capitalizeWords(city.trim());

  // Filter out any existing case-insensitive duplicates
  const filtered = history.filter(
    (item) => item.toLowerCase() !== formattedCity.toLowerCase()
  );

  // Add the new search to the beginning
  filtered.unshift(formattedCity);

  // Limit history items to the maximum size
  if (filtered.length > MAX_HISTORY_ITEMS) {
    filtered.pop();
  }

  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(filtered));
  } catch (e) {
    console.error('Failed to save search history to localStorage:', e);
  }
}

/**
 * Clears the search history from localStorage.
 */
function clearSearchHistory() {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch (e) {
    console.error('Failed to clear search history from localStorage:', e);
  }
}

/* ----------------------------------------------------------
   Phase 8: Temperature and Wind Unit Conversions
   ---------------------------------------------------------- */

/**
 * Converts Celsius to Fahrenheit.
 * @param {number} c — Temperature in Celsius
 * @returns {number} Temperature in Fahrenheit
 */
function celsiusToFahrenheit(c) {
  return (c * 9) / 5 + 32;
}

/**
 * Converts Fahrenheit to Celsius.
 * @param {number} f — Temperature in Fahrenheit
 * @returns {number} Temperature in Celsius
 */
function fahrenheitToCelsius(f) {
  return ((f - 32) * 5) / 9;
}

/**
 * Converts temperature from metric (Celsius) to target unit.
 * @param {number} temp — Temperature in Celsius
 * @param {string} targetUnit — 'metric' or 'imperial'
 * @returns {number} Converted temperature
 */
function convertTemperature(temp, targetUnit) {
  if (targetUnit === 'imperial') {
    return celsiusToFahrenheit(temp);
  }
  return temp;
}

/**
 * Converts wind speed from metric (m/s) to target unit (mph for imperial).
 * @param {number} speed — Wind speed in m/s
 * @param {string} targetUnit — 'metric' or 'imperial'
 * @returns {number} Converted wind speed
 */
function convertWindSpeed(speed, targetUnit) {
  if (targetUnit === 'imperial') {
    return speed * 2.23694;
  }
  return speed;
}


/* ----------------------------------------------------------
   processForecastData(list)
   ----------------------------------------------------------
   Groups forecast entries (every 3 hours) by day, then:
   1. Finds the overall max/min temperature for each day.
   2. Selects the forecast closest to 12:00 PM (noon) to represent
      the weather condition description and icon for that day.
   3. Returns an array of exactly 5 unique future days.
   ---------------------------------------------------------- */
function processForecastData(list) {
  const grouped = {};
  const todayStr = new Date().toDateString();

  // Group 3-hourly forecast items by date string
  list.forEach((item) => {
    const dateStr = new Date(item.dt * 1000).toDateString();

    // Skip today's data so we always show the next 5 future days
    if (dateStr === todayStr) return;

    if (!grouped[dateStr]) {
      grouped[dateStr] = [];
    }
    grouped[dateStr].push(item);
  });

  const result = [];
  const days = Object.keys(grouped).slice(0, 5); // Pick exactly the next 5 days

  days.forEach((dayStr) => {
    const dayItems = grouped[dayStr];

    // Find the absolute High and Low temperatures for the entire day
    let minTemp = Infinity;
    let maxTemp = -Infinity;
    dayItems.forEach((item) => {
      if (item.main.temp_min < minTemp) minTemp = item.main.temp_min;
      if (item.main.temp_max > maxTemp) maxTemp = item.main.temp_max;
    });

    // Find the forecast closest to 12:00 PM (noon) to represent the day's conditions
    let representativeItem = dayItems[0];
    let minDiff = Infinity;
    dayItems.forEach((item) => {
      const hour = new Date(item.dt * 1000).getHours();
      const diff = Math.abs(hour - 12);
      if (diff < minDiff) {
        minDiff = diff;
        representativeItem = item;
      }
    });

    // Extract day name (e.g. "Mon")
    const dayName = new Date(representativeItem.dt * 1000).toLocaleDateString('en-US', {
      weekday: 'short',
    });

    result.push({
      dayName,
      icon: representativeItem.weather[0].icon,
      description: representativeItem.weather[0].description,
      tempMax: maxTemp,
      tempMin: minTemp,
    });
  });

  return result;
}


/* ----------------------------------------------------------
   Phase 10: Air Quality Index Mapping & Health Advice
   ---------------------------------------------------------- */

const AQI_STATUS_MAP = {
  1: {
    status: 'GOOD',
    summary: 'Air quality is excellent. Perfect for outdoor activities.',
    advice: [
      'Outdoor exercise is safe',
      'Windows can remain open',
      'No precautions required'
    ],
    adviceIcon: '✓',
    color: '#22C55E',
    indicator: '🟢'
  },
  2: {
    status: 'FAIR',
    summary: 'Air quality is acceptable.',
    advice: [
      'Sensitive individuals may notice minor effects.'
    ],
    adviceIcon: '•',
    color: '#84CC16',
    indicator: '🟢'
  },
  3: {
    status: 'MODERATE',
    summary: 'Air pollution is noticeable.',
    advice: [
      'Sensitive groups should reduce prolonged outdoor activities.'
    ],
    adviceIcon: '•',
    color: '#EAB308',
    indicator: '🟡'
  },
  4: {
    status: 'POOR',
    summary: 'Air quality is unhealthy.',
    advice: [
      'Reduce outdoor exercise.',
      'Wear a mask if staying outside for long periods.'
    ],
    adviceIcon: '•',
    color: '#F97316',
    indicator: '🟠'
  },
  5: {
    status: 'VERY POOR',
    summary: 'Air pollution is hazardous.',
    advice: [
      'Avoid outdoor activities.',
      'Keep windows closed.',
      'Wear protective masks if going outside.'
    ],
    adviceIcon: '•',
    color: '#EF4444',
    indicator: '🔴'
  }
};

/**
 * Returns the status text, advice list, and indicator attributes for a given AQI index.
 * @param {number} aqi — AQI index (1–5)
 * @returns {Object} Full descriptive AQI object
 */
function getAQIDescription(aqi) {
  return AQI_STATUS_MAP[aqi] || {
    status: 'UNKNOWN',
    summary: 'Air quality data unavailable.',
    advice: ['No recommendations available.'],
    adviceIcon: '•',
    color: '#94A3B8',
    indicator: '⚪'
  };
}


/* ----------------------------------------------------------
   Phase 11: Today's Recommendations Generator
   ---------------------------------------------------------- */

/**
 * Processes weather, forecast, and AQI data to generate up to 4 personalized recommendations.
 * @param {Object} weatherData — Current weather API response
 * @param {Object} forecastData — Forecast API response (raw list)
 * @param {Object} aqiData — AQI API response
 * @returns {Object[]} Array of recommendation card objects
 */
function generateAlerts(weatherData, forecastData, aqiData) {
  const recommendations = [];

  // Check variables
  const temp = weatherData && weatherData.main ? weatherData.main.temp : null;
  const windSpeed = weatherData && weatherData.wind ? weatherData.wind.speed : null;
  const aqi = aqiData && aqiData.list && aqiData.list[0] && aqiData.list[0].main ? aqiData.list[0].main.aqi : null;
  const visibility = weatherData && weatherData.visibility !== undefined ? weatherData.visibility : null;
  const mainDesc = weatherData && weatherData.weather && weatherData.weather[0] ? weatherData.weather[0].main : '';
  const iconCode = weatherData && weatherData.weather && weatherData.weather[0] ? weatherData.weather[0].icon : '';
  const isDaytime = iconCode.endsWith('d');

  // Forecast POP
  const todayItems = forecastData && forecastData.list ? forecastData.list.slice(0, 8) : [];
  const maxPop = todayItems.length > 0 ? Math.max(...todayItems.map(item => item.pop !== undefined ? item.pop : 0)) : 0;

  // 1. Thunderstorm (Priority 1)
  if (mainDesc === 'Thunderstorm') {
    recommendations.push({
      priority: 1,
      icon: '⚡',
      title: 'Thunderstorm',
      desc: 'Thunderstorms are expected. Stay indoors whenever possible.',
      accent: 'purple'
    });
  }

  // 2. Carry an Umbrella (Priority 2)
  const isRainy = mainDesc === 'Rain' || mainDesc === 'Drizzle' || maxPop >= 0.3;
  if (isRainy) {
    recommendations.push({
      priority: 2,
      icon: '☔',
      title: 'Carry an Umbrella',
      desc: 'Rain is expected today. Carry an umbrella before heading outside.',
      accent: 'blue'
    });
  }

  // 3. Wear a Mask (Priority 3)
  if (aqi !== null && aqi >= 4) {
    recommendations.push({
      priority: 3,
      icon: '😷',
      title: 'Wear a Mask',
      desc: 'Air quality is poor today. Consider wearing a mask outdoors.',
      accent: 'red'
    });
  }

  // 4. Strong Wind (Priority 4)
  if (windSpeed !== null && windSpeed >= 10) {
    recommendations.push({
      priority: 4,
      icon: '🌬',
      title: 'Strong Wind',
      desc: 'Expect strong winds today. Be careful while travelling.',
      accent: 'gray'
    });
  }

  // 5. Stay Hydrated (Priority 5)
  if (temp !== null && temp >= 32) {
    recommendations.push({
      priority: 5,
      icon: '🥤',
      title: 'Stay Hydrated',
      desc: 'Drink plenty of water throughout the day.',
      accent: 'orange'
    });
  }

  // 6. Carry a Jacket (Priority 6)
  if (temp !== null && temp <= 15) {
    recommendations.push({
      priority: 6,
      icon: '🧥',
      title: 'Carry a Jacket',
      desc: 'It may feel chilly outside. Carry a jacket.',
      accent: 'blue'
    });
  }

  // 7. Low Visibility (Priority 7)
  if (visibility !== null && visibility < 3000) {
    recommendations.push({
      priority: 7,
      icon: '🌫',
      title: 'Low Visibility',
      desc: 'Drive carefully. Visibility is reduced.',
      accent: 'gray'
    });
  }

  // 8. Wear a Cap (Priority 8)
  if (temp !== null && temp >= 30 && mainDesc === 'Clear') {
    recommendations.push({
      priority: 8,
      icon: '🧢',
      title: 'Wear a Cap',
      desc: 'The sun will be strong today. Wearing a cap will help protect you.',
      accent: 'orange'
    });
  }

  // 9. Apply Sunscreen (Priority 9)
  const isClearOrFewClouds = iconCode.startsWith('01') || iconCode.startsWith('02');
  if (temp !== null && temp >= 28 && isDaytime && isClearOrFewClouds) {
    recommendations.push({
      priority: 9,
      icon: '🧴',
      title: 'Apply Sunscreen',
      desc: 'UV exposure may be high. Apply sunscreen before going outdoors.',
      accent: 'orange'
    });
  }

  // 10. Fallback: Enjoy the Weather (Priority 10)
  if (recommendations.length === 0) {
    recommendations.push({
      priority: 10,
      icon: '🌤',
      title: 'Enjoy the Weather',
      desc: 'The weather looks pleasant today. Great day for outdoor activities.',
      accent: 'green'
    });
  }

  // Sort by priority (ascending order)
  recommendations.sort((a, b) => a.priority - b.priority);

  // Return maximum of 4 recommendation cards
  return recommendations.slice(0, 4);
}


