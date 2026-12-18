import { commonsName, commonsThumb } from './commons';
import type { CityCover } from './city-photos';
import { CITY_COVERS } from './city-covers-data';
import { countryByName } from './countries';
import { COUNTRY_COVERS } from './country-covers-data';

/** A country's own cover photo (country-covers-data.ts), or null: never a city's photo. */
export function countryCover(code: string): CityCover | null {
  const c = COUNTRY_COVERS[code.toUpperCase()];
  if (!c) return null;
  return {
    url: commonsThumb(c.file, c.path),
    credit: `${c.artist ? `${c.artist}, ` : ''}${c.license} via Wikimedia Commons`,
    link: `https://commons.wikimedia.org/wiki/File:${commonsName(c.file)}`,
    source: 'curated',
  };
}

/**
 * Regions people dream of that aren't a country or a city in our lists, pointed at the country whose
 * hand-picked cover shows that very region (Argentina's cover is Monte Fitz Roy, in Patagonia).
 */
const REGION_COUNTRY: Record<string, string> = {
  patagonia: 'AR',
  tuscany: 'IT',
  'val d’orcia': 'IT',
  "val d'orcia": 'IT',
  'scottish highlands': 'GB',
  'isle of skye': 'GB',
  'northern lights': 'IS',
  'the northern lights': 'IS',
  'norwegian fjords': 'NO',
  fjords: 'NO',
  'milford sound': 'NZ',
  'fiordland': 'NZ',
  'outback': 'AU',
  'the outback': 'AU',
  uluru: 'AU',
  kilimanjaro: 'TZ',
  'mount kilimanjaro': 'TZ',
  'phi phi islands': 'TH',
  'mont saint-michel': 'FR',
  'mont st michel': 'FR',
  meteora: 'GR',
  'plitvice lakes': 'HR',
  'banff': 'CA',
  'canadian rockies': 'CA',
  'rainbow mountain': 'PE',
};

/** Continents by the country cover that stands for them best. */
const CONTINENT_COUNTRY: Record<string, string> = {
  europe: 'FR',
  asia: 'JP',
  africa: 'TZ',
  'north america': 'CA',
  'south america': 'PE',
  oceania: 'NZ',
  antarctica: 'AQ',
};

/**
 * A dream destination's hand-picked photo, when we have one: a country's cover ("Iceland"), the cover of
 * the country a well-known region sits in ("Patagonia"), a continent's stand-in, or a city's own cover
 * ("Kyoto"). Null for anything else, which then gets a looked-up photo.
 */
export function dreamCover(place: string): CityCover | null {
  const head = place.split(',')[0].trim().toLowerCase();
  const code = countryByName(place)?.code ?? countryByName(head)?.code ?? REGION_COUNTRY[head] ?? CONTINENT_COUNTRY[head];
  const country = code ? countryCover(code) : null;
  if (country) return country;
  const city = CITY_COVERS[head];
  if (!city) return null;
  return {
    url: commonsThumb(city.file, city.path),
    credit: `${city.artist ? `${city.artist}, ` : ''}${city.license} via Wikimedia Commons`,
    link: `https://commons.wikimedia.org/wiki/File:${commonsName(city.file)}`,
    source: 'curated',
  };
}
