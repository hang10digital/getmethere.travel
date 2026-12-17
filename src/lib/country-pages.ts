/**
 * Country pages (/countries/<slug>): links, and the cities travellers go to in each country, from the same
 * city index as Discover → World → Cities.
 *
 * Every country in countries.ts is listed; the cities and trip counts are worked out in the browser from the city index (two pages of list_cities, once a
 * visit). That is cheap at today's ~800 cities; when the index passes a few thousand, move it into a
 * list_countries() SQL function.
 */
import { useState } from 'react';

import { useLoad } from '@/hooks/use-load';

import { findCities, type CityHit } from './api';
import { COUNTRIES, countryByCode, countryByName } from './countries';

export { countryFromParam, countryGuideHref, countryGuideKey, countryHref, countrySlug } from './country-links';

/** One country in the World → Countries list: its cities from the index, most travelled first. */
export type CountryEntry = {
  code: string;
  name: string;
  continent: string;
  /** The name as the city index spells it (for filters and search). */
  indexName: string;
  cities: CityHit[];
  trips: number;
  monthCounts: number[];
};

let cache: Promise<CountryEntry[]> | null = null;

async function loadAll(): Promise<CountryEntry[]> {
  // The index hands out at most 500 cities a call.
  const first = await findCities({ sort: 'popular' }, 0, 500);
  const pages = await Promise.all(Array.from({ length: Math.ceil(Math.min(first.total, 5000) / 500) - 1 }, (_, i) => findCities({ sort: 'popular' }, (i + 1) * 500, 500)));
  const by = new Map<string, CountryEntry>();
  // Pages can overlap where cities tie in the sort; each city counts once.
  const seen = new Set<string>();
  for (const c of [first, ...pages].flatMap((p) => p.cities)) {
    if (seen.has(c.key)) continue;
    seen.add(c.key);
    const country = c.country ? countryByName(c.country) : undefined;
    if (!country) continue;
    let e = by.get(country.code);
    if (!e) {
      e = { code: country.code, name: country.name, continent: country.continent, indexName: c.country!, cities: [], trips: 0, monthCounts: Array(12).fill(0) };
      by.set(country.code, e);
    }
    e.cities.push(c);
    e.trips += c.tripCount;
    c.monthCounts.forEach((n, i) => (e!.monthCounts[i] += n));
  }
  // Every country is listed (Mark, 2026-12-17: a full index), with or without cities in the index yet.
  for (const c of COUNTRIES) if (!by.has(c.code)) by.set(c.code, { code: c.code, name: c.name, continent: c.continent, indexName: c.name, cities: [], trips: 0, monthCounts: Array(12).fill(0) });
  return [...by.values()].sort((a, b) => b.trips - a.trips || b.cities.length - a.cities.length || a.name.localeCompare(b.name));
}

/** Every country (all of countries.ts), most travelled first, then A to Z (loaded once a visit). */
export function useCountries() {
  const [list, setList] = useState<CountryEntry[] | null>(null);
  const { error } = useLoad(async () => {
    if (!cache) cache = loadAll().catch((e) => ((cache = null), Promise.reject(e)));
    setList(await cache);
  }, 'countries');
  return { countries: list ?? [], loading: !list && !error, error };
}

/** One country's entry (its cities and trip counts), or an empty one if travellers haven't been yet. */
export function useCountry(code: string | undefined) {
  const { countries, loading, error } = useCountries();
  const c = code ? countryByCode(code) : undefined;
  const found = countries.find((x) => x.code === code);
  const entry: CountryEntry | null = found ?? (c ? { code: c.code, name: c.name, continent: c.continent, indexName: c.name, cities: [], trips: 0, monthCounts: Array(12).fill(0) } : null);
  return { entry, loading, error };
}
