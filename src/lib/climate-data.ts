/**
 * Month-by-month climate for cities, for city guides' weather chart and Resources → Tools → Weather by month
 * (/resources/tools/weather). A batch of cities is added in the weekly slot (project memory travel-howtos.md). Long-term
 * averages ("normals"), not forecasts. Temperatures are stored in °F as published and converted for
 * people who use °C.
 *
 * Add a city by copying its official normals: for US cities, NOAA's 1991–2020 U.S. Climate Normals
 * (monthly file for the city's main weather station, MLY-TMAX/TMIN-NORMAL and
 * MLY-PRCP-AVGNDS-GE001HI); elsewhere, the national weather service's published normals.
 */
export type CityClimate = {
  /** Average daily high, °F, January to December. */
  highF: number[];
  /** Average daily low, °F. */
  lowF: number[];
  /** Average days with at least 0.01 in (0.25 mm) of rain. */
  rainDays: number[];
  /** Latitude of the city, for hours of daylight (worked out from the sun's position, not measured). */
  lat: number;
  /** Months the guide recommends, 1 = January. Highlighted on the chart. */
  best: number[];
  /** Where the numbers come from, shown under the chart. */
  source: string;
  sourceUrl?: string;
};

export const CLIMATE: Record<string, CityClimate> = {
  // NOAA 1991–2020 normals, San Diego Lindbergh Field (USW00023188), checked December 2026.
  'san diego': {
    highF: [66.4, 66.2, 67.0, 68.8, 69.5, 71.7, 75.3, 77.3, 77.2, 74.6, 70.7, 66.0],
    lowF: [50.3, 51.8, 54.5, 57.1, 60.0, 62.6, 66.1, 67.5, 66.2, 61.5, 54.8, 49.8],
    rainDays: [6.5, 7.1, 6.2, 3.8, 2.2, 0.7, 0.7, 0.3, 0.9, 2.4, 3.7, 5.8],
    lat: 32.73,
    best: [9, 10],
    source: 'NOAA 1991–2020 climate normals, San Diego airport',
    sourceUrl: 'https://www.ncei.noaa.gov/products/land-based-station/us-climate-normals',
  },
  // NOAA 1991–2020 normals, Central Park, checked December 2026.
  'new york': {
    highF: [39.5, 42.2, 49.9, 61.8, 71.4, 79.7, 84.9, 83.3, 76.2, 64.5, 54.0, 44.3],
    lowF: [27.9, 29.5, 35.8, 45.5, 55.0, 64.4, 70.1, 68.9, 62.3, 51.4, 42.0, 33.8],
    rainDays: [10.8, 10.0, 11.1, 11.4, 11.5, 11.2, 10.5, 10.0, 8.8, 9.5, 9.2, 11.4],
    lat: 40.78,
    best: [5, 6, 9, 10],
    source: 'NOAA 1991–2020 climate normals, Central Park',
    sourceUrl: 'https://www.ncei.noaa.gov/products/land-based-station/us-climate-normals',
  },
  // NOAA 1991–2020 normals, Los Angeles International Airport (LAX), checked December 2026.
  'los angeles': {
    highF: [66.3, 65.6, 66.1, 68.1, 69.5, 72.0, 75.1, 76.7, 76.5, 74.4, 70.9, 66.1],
    lowF: [49.4, 50.1, 52.2, 54.2, 57.6, 60.9, 64.0, 64.8, 63.7, 59.8, 53.7, 49.1],
    rainDays: [6.1, 6.3, 5.6, 2.6, 1.7, 0.5, 0.5, 0.1, 0.5, 2.0, 3.2, 5.4],
    lat: 33.94,
    best: [4, 5, 9, 10],
    source: 'NOAA 1991–2020 climate normals, LAX airport',
    sourceUrl: 'https://www.ncei.noaa.gov/products/land-based-station/us-climate-normals',
  },
  // NOAA 1991–2020 normals, O'Hare International Airport, checked December 2026.
  'chicago': {
    highF: [31.6, 35.7, 47.0, 59.0, 70.5, 80.4, 84.5, 82.5, 75.5, 62.7, 48.4, 36.6],
    lowF: [18.8, 21.8, 31.0, 40.3, 50.6, 60.8, 66.4, 65.1, 57.1, 45.4, 34.1, 24.4],
    rainDays: [11.0, 9.4, 10.8, 12.3, 12.5, 11.1, 9.7, 9.4, 8.5, 10.5, 10.0, 10.6],
    lat: 41.98,
    best: [5, 6, 9],
    source: 'NOAA 1991–2020 climate normals, O’Hare airport',
    sourceUrl: 'https://www.ncei.noaa.gov/products/land-based-station/us-climate-normals',
  },
  // NOAA 1991–2020 normals, Miami International Airport, checked December 2026.
  'miami': {
    highF: [76.2, 78.2, 80.6, 83.6, 86.7, 89.3, 90.6, 90.7, 89.0, 85.9, 81.3, 78.2],
    lowF: [61.0, 63.2, 65.6, 69.8, 73.4, 76.3, 77.5, 77.7, 76.9, 74.2, 68.3, 64.3],
    rainDays: [7.7, 6.5, 6.3, 6.9, 10.8, 17.6, 17.3, 19.4, 18.1, 13.8, 8.6, 8.0],
    lat: 25.79,
    best: [1, 2, 3, 4, 12],
    source: 'NOAA 1991–2020 climate normals, Miami airport',
    sourceUrl: 'https://www.ncei.noaa.gov/products/land-based-station/us-climate-normals',
  },
  // NOAA 1991–2020 normals, Harry Reid International Airport, checked December 2026.
  'las vegas': {
    highF: [58.5, 62.9, 71.1, 78.5, 88.5, 99.4, 104.5, 102.8, 94.9, 81.2, 67.1, 56.9],
    lowF: [40.5, 44.1, 50.5, 56.9, 66.1, 75.8, 82.0, 80.6, 72.4, 59.6, 47.3, 39.6],
    rainDays: [3.1, 4.1, 2.8, 1.6, 1.1, 0.4, 2.5, 2.2, 1.8, 1.7, 1.5, 3.0],
    lat: 36.08,
    best: [3, 4, 10, 11],
    source: 'NOAA 1991–2020 climate normals, Las Vegas airport',
    sourceUrl: 'https://www.ncei.noaa.gov/products/land-based-station/us-climate-normals',
  },
};

export const climateFor = (cityKey: string): CityClimate | undefined => CLIMATE[cityKey];

/** Every city we have normals for, by key. */
export const CLIMATE_KEYS = Object.keys(CLIMATE);

/**
 * Hours of daylight on the 15th of each month at a latitude: sunrise to sunset, from the sun's
 * declination (the standard approximation, good to within a few minutes).
 */
export function daylightHours(lat: number): number[] {
  const rad = Math.PI / 180;
  return [15, 46, 74, 105, 135, 166, 196, 227, 258, 288, 319, 349].map((day) => {
    const decl = 23.44 * Math.sin(rad * (360 / 365) * (day - 81));
    // -0.833° allows for the sun's size and the atmosphere bending its light at the horizon.
    const cos = (Math.sin(-0.833 * rad) - Math.sin(lat * rad) * Math.sin(decl * rad)) / (Math.cos(lat * rad) * Math.cos(decl * rad));
    return cos <= -1 ? 24 : cos >= 1 ? 0 : (2 * Math.acos(cos)) / rad / 15;
  });
}

/** A temperature in the person's unit, rounded: 66.4 → "66°" (°F) or "19°" (°C). */
export const toUnit = (f: number, celsius: boolean) => Math.round(celsius ? ((f - 32) * 5) / 9 : f);

/** "new york" → "New York", for lists of climate cities. */
export const climateName = (key: string) => key.replace(/\b\p{L}/gu, (c) => c.toUpperCase());
