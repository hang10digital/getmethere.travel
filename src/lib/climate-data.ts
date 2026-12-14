/**
 * Month-by-month climate for cities with a written guide, for the guide's weather chart. Long-term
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
};

export const climateFor = (cityKey: string): CityClimate | undefined => CLIMATE[cityKey];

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
