/**
 * The Explore search index: what the database keeps about each trip so Explore can search it there,
 * a page at a time, instead of downloading every public trip (explore_index.sql).
 *
 * The facts are worked out by the same code Explore always used (tripFacts and buildCities), from
 * one trip at a time, whenever a planner saves the trip. Bump FACTS_VERSION when that code changes
 * what it works out, and admins rebuild every trip from Admin → Explore index.
 */
import { buildCities, citySlug, dayStyles, type City, type SampleDay } from './discover';
import { norm, tripFacts, type TripFacts } from './explore';
import { placeOf } from './geo';
import { tripRoute, type RouteFact } from './route-facts';
import type { ItineraryItem, Trip } from './types';

// 2: everyday stops (barbers, gyms, friends' houses) left out of a trip's things (travel-place.ts).
// 3: nine more trip styles (Wildlife, Festivals, Wine, City break, Backpacking, Friends, Solo, Cruise, Train journey).
// 4: each city's place keys (for Discover → Lists) and its sample days (Discover → Sample days).
// 5: the trip's route (cities in order, nights, how it got between them) for Explore → Routes (route-facts.ts).
export const FACTS_VERSION = 5;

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
  /** Every place the city sits in ("c:US:san diego", "n:US", "k:North America"), as the To box's keys. */
  placeKeys: string[];
  /** The days this trip planned here, for Discover → Sample days. */
  days: IndexDay[];
};

/** A sample day as explore_days stores it: enough to draw its card without loading the trip's plans. */
export type IndexDay = {
  id: string;
  day: string;
  title: string;
  styles: string[];
  words: string;
  items: IndexDayItem[];
};
/** One stop of an indexed day: only what the day card reads (no notes, prices or bookings). */
export type IndexDayItem = { i: string; s: string; t: string; tm?: string; l?: string; p?: string; pn?: string };

/** Up to this many days per trip and city, and stops per day, so no row gets big. */
const MAX_DAYS = 40;
const MAX_STOPS = 12;

const indexDay = (d: SampleDay, cityName: string, keysText: string): IndexDay => ({
  id: d.id,
  day: d.day,
  title: d.title,
  styles: dayStyles(d.items),
  words: norm([cityName, keysText, d.title, ...d.items.map((i) => i.title)].join(' ')).slice(0, 2000),
  items: d.items.slice(0, MAX_STOPS).map((i) => ({
    i: i.id,
    s: i.subtype,
    t: i.title,
    ...(i.time ? { tm: i.time.slice(0, 5) } : {}),
    ...(i.details.location ? { l: i.details.location } : {}),
    ...(i.details.photoUrl?.startsWith('https://') ? { p: i.details.photoUrl } : {}),
    ...(i.details.placeName ? { pn: i.details.placeName } : {}),
  })),
});

/** An indexed day back as a SampleDay, so the usual day card can draw it. */
export function fromIndexDay(d: IndexDay, cityKey: string, trip: Trip): SampleDay {
  const items: ItineraryItem[] = d.items.map((x) => ({
    id: x.i,
    tripId: trip.id,
    category: 'activity',
    subtype: x.s,
    title: x.t,
    day: d.day,
    time: x.tm ?? null,
    details: { location: x.l, photoUrl: x.p, placeName: x.pn },
    createdBy: trip.ownerId,
  }));
  return { id: d.id, cityKey, title: d.title, trip, day: d.day, items, photoUrl: items.find((i) => i.details.photoUrl)?.details.photoUrl };
}

export type ExploreRows = { facts: TripFacts & { fromNames: string[]; route?: RouteFact }; cities: TripCityRow[] };

export function exploreRows(trip: Trip, items: ItineraryItem[]): ExploreRows {
  const f = tripFacts(trip, items);
  const fromNames = [...new Set([f.from, f.fromCountry, f.fromContinent].filter((v): v is string => !!v).map(norm))];
  const route = tripRoute(trip, items);
  const facts = { ...f, text: norm(f.text), fromNames, ...(route ? { route } : {}) };
  const cities = buildCities([trip], items, { keepEmpty: true }).map((c: City): TripCityRow => {
    const month = c.monthCounts.findIndex((n) => n > 0);
    // The city as the To box knows it, from a full location typed on one of its plans ("San Diego, CA").
    const where = items.map((i) => i.details.location?.trim()).find((l) => l && l.split(',')[0].trim().toLowerCase() === c.key);
    const place = placeOf(where ?? c.name) ?? placeOf(c.name);
    const placeKeys = place?.keys ?? [];
    const keysText = [c.country, c.continent].filter(Boolean).join(' ');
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
      placeKeys,
      days: c.days.slice(0, MAX_DAYS).map((d) => indexDay(d, c.name, keysText)),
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
