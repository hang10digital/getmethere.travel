/**
 * The Explore search index: what the database keeps about each trip so Explore can search it there,
 * a page at a time, instead of downloading every public trip (explore_index.sql).
 *
 * The facts are worked out by the same code Explore always used (tripFacts and buildCities), from
 * one trip at a time, whenever a planner saves the trip. Bump FACTS_VERSION when that code changes
 * what it works out, and admins rebuild every trip from Admin → Explore index.
 */
import { buildCities, citySlug, type City } from './discover';
import { norm, tripFacts, type TripFacts } from './explore';
import type { ItineraryItem, Trip } from './types';

// 2: everyday stops (barbers, gyms, friends' houses) left out of a trip's things (travel-place.ts).
// 3: nine more trip styles (Wildlife, Festivals, Wine, City break, Backpacking, Friends, Solo, Cruise, Train journey).
export const FACTS_VERSION = 3;

/** One city a trip stays or does things in, as explore_trip_cities stores it. */
export type TripCityRow = {
  key: string;
  slug: string;
  name: string;
  country?: string;
  continent?: string;
  photoUrl?: string;
  counted: boolean;
  hasPage: boolean;
  nights: number | null;
  month: number | null;
  styles: string[];
  things: { k: string; t: string; l: string }[];
};

export type ExploreRows = { facts: TripFacts & { fromNames: string[] }; cities: TripCityRow[] };

export function exploreRows(trip: Trip, items: ItineraryItem[]): ExploreRows {
  const f = tripFacts(trip, items);
  const fromNames = [...new Set([f.from, f.fromCountry, f.fromContinent].filter((v): v is string => !!v).map(norm))];
  const facts = { ...f, text: norm(f.text), fromNames };
  const cities = buildCities([trip], items, { keepEmpty: true }).map((c: City): TripCityRow => {
    const month = c.monthCounts.findIndex((n) => n > 0);
    return {
      key: c.key,
      slug: citySlug(c.key),
      name: c.name,
      country: c.country,
      continent: c.continent,
      photoUrl: c.photoUrl,
      counted: c.trips.length > 0,
      // buildCities gives a city a page when a trip does something there or sleeps there on a date.
      hasPage: c.places.length > 0 || c.trips.length > 0,
      nights: c.nights[0] ?? null,
      month: month >= 0 ? month : null,
      styles: c.styles,
      things: [...c.places, ...c.dayTrips].map((p) => ({ k: p.key, t: p.title, l: p.location })),
    };
  });
  return { facts, cities };
}

/** A city as Explore's lists show it: enough for a card, a filter and a sort, without its trips. */
export type CitySummary = {
  key: string;
  name: string;
  country?: string;
  continent?: string;
  photoUrl?: string;
  tripCount: number;
  thingCount: number;
  styles: string[];
  monthCounts: number[];
  nights: number[];
};

export const summarize = (c: City): CitySummary => ({
  key: c.key,
  name: c.name,
  country: c.country,
  continent: c.continent,
  photoUrl: c.photoUrl,
  tripCount: c.trips.length,
  thingCount: c.places.length + c.dayTrips.length,
  styles: c.styles,
  monthCounts: c.monthCounts,
  nights: c.nights,
});
