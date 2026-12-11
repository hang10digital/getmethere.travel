import { daysBetween } from './dates';
import { itemTime } from './item-types';
import { placeOf, resolvePlace, type Place } from './geo';
import type { Continent } from './places';
import type { ItineraryItem, Trip } from './types';

export type LengthBucket = 'weekend' | 'week' | 'long';
export const LENGTHS: { value: LengthBucket; label: string }[] = [
  { value: 'weekend', label: 'Weekend (1–4 days)' },
  { value: 'week', label: 'About a week' },
  { value: 'long', label: '10+ days' },
];

export const STYLES = ['Outdoors', 'Beach', 'Food', 'Culture', 'Nightlife', 'Road trip', 'Camping'] as const;
export type Style = (typeof STYLES)[number];

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Everything the explorer can filter a trip on, worked out from its itinerary. */
export type TripFacts = {
  from?: string;
  fromCountry?: string;
  fromContinent?: Continent;
  /** Keys of where the trip starts and everything that place is in (see geo.ts). */
  fromKeys: string[];
  places: string[];
  /** Keys of every place the trip goes to, minus its home country when it goes abroad. */
  placeKeys: string[];
  countries: string[];
  continents: Continent[];
  days?: number;
  length?: LengthBucket;
  month?: string;
  styles: Style[];
  text: string;
};

const ordered = (items: ItineraryItem[]) =>
  [...items].sort((a, b) => `${a.day ?? '9999'}${itemTime(a)}`.localeCompare(`${b.day ?? '9999'}${itemTime(b)}`));

export function tripFacts(trip: Trip, items: ItineraryItem[]): TripFacts {
  const sorted = ordered(items);
  const firstLeg = sorted.find((i) => i.category === 'travel' && i.details.from);
  const from = firstLeg?.details.from?.trim();
  const fromPlace = placeOf(from);
  const fromCountry = fromPlace?.country;

  // Where the trip goes: every destination and location, minus the home city it starts and ends in.
  const places: string[] = [];
  for (const i of sorted) {
    const p = (i.category === 'travel' ? i.details.to : i.details.location)?.trim();
    if (p && p !== from && !places.includes(p)) places.push(p);
  }
  const infos = places.map((p) => placeOf(p) ?? ({ keys: [] } as Partial<Place> & { keys: string[] }));
  // Leave out the home country, unless the whole trip is at home (e.g. Chicago to New York).
  const abroad = infos.some((i) => i.country && i.country !== fromCountry);
  const visited = abroad ? infos.filter((i) => i.country !== fromCountry) : infos;
  const countries = [...new Set(visited.map((i) => i.country).filter((c): c is string => !!c))];
  const continents = [...new Set(visited.map((i) => i.continent).filter((c): c is Continent => !!c))];
  const homeKeys = abroad && fromPlace ? new Set(fromPlace.keys.filter((k) => k.startsWith('n:') || k.startsWith('k:'))) : new Set<string>();
  const placeKeys = [...new Set(infos.flatMap((i) => i.keys))].filter((k) => !homeKeys.has(k) || continents.some((c) => k === `k:${c}`));

  const days = trip.startDate && trip.endDate ? daysBetween(trip.startDate, trip.endDate).length : undefined;
  const length: LengthBucket | undefined = days === undefined ? undefined : days <= 4 ? 'weekend' : days <= 9 ? 'week' : 'long';
  const month = trip.startDate ? MONTHS[Number(trip.startDate.slice(5, 7)) - 1] : undefined;

  const styles = new Set<Style>();
  for (const i of items) {
    if (i.category === 'activity') {
      if (i.subtype === 'hike') styles.add('Outdoors');
      if (i.subtype === 'beach') styles.add('Beach');
      if (i.subtype === 'food') styles.add('Food');
      if (i.subtype === 'museum' || i.subtype === 'tour') styles.add('Culture');
      if (i.subtype === 'nightlife') styles.add('Nightlife');
    }
    if (i.category === 'stay' && i.subtype === 'camping') styles.add('Camping');
    if ((i.category === 'travel' && i.subtype === 'car') || (i.category === 'other' && i.subtype === 'car-rental')) {
      styles.add('Road trip');
    }
  }

  const text = [trip.title, ...places, ...countries, ...continents, ...items.map((i) => i.title)]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  return { from, fromCountry, fromContinent: fromPlace?.continent, fromKeys: fromPlace?.keys ?? [], places, placeKeys, countries, continents, days, length, month, styles: [...styles], text };
}

export type Filters = {
  /** Where the trip goes: a city, country, continent, or anything in the trip ("food", "Bondi"). */
  to: string;
  /** Where the trip starts: a city, airport code, country or continent. */
  from: string;
  length?: LengthBucket;
  month?: string;
  style?: Style;
};

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/** Filters worked out once per search, so each trip is a cheap check. */
export type Query = { filters: Filters; from?: Place; fromText: string; to?: Place; toText: string; toWords: string[] };

export function compile(filters: Filters): Query {
  const fromText = norm(filters.from);
  const toText = norm(filters.to);
  return {
    filters,
    from: resolvePlace(filters.from),
    fromText,
    to: resolvePlace(filters.to),
    toText,
    toWords: toText.split(/[\s,]+/).filter(Boolean),
  };
}

/** "SAN", "San Diego", "California", "United States" or "North America" each match a trip leaving San Diego. */
export function matchesFrom(f: TripFacts, q: Pick<Query, 'from' | 'fromText'>): boolean {
  if (!q.fromText) return true;
  if (q.from) return f.fromKeys.includes(q.from.key);
  // Not a place we know: compare the words.
  return [f.from, f.fromCountry, f.fromContinent].some((v) => v && norm(v).startsWith(q.fromText.split(',')[0].trim()));
}

/** A place ("Bavaria", "MUC", "Asia") matches trips that go there; anything else ("food", "Bondi") searches the trip's words. */
function matchesTo(f: TripFacts, q: Query): boolean {
  if (!q.toText) return true;
  const text = norm(f.text);
  if (q.to) return f.placeKeys.includes(q.to.key) || text.includes(norm(q.to.name));
  return q.toWords.every((w) => text.includes(w));
}

export function matches(f: TripFacts, q: Query): boolean {
  const { filters } = q;
  if (!matchesTo(f, q)) return false;
  if (!matchesFrom(f, q)) return false;
  if (filters.length && f.length !== filters.length) return false;
  if (filters.month && f.month !== filters.month) return false;
  if (filters.style && !f.styles.includes(filters.style)) return false;
  return true;
}

/** The options that actually occur in a set of trips, most common first. */
export function optionsFrom(values: (string | undefined)[]): string[] {
  const counts = new Map<string, number>();
  for (const v of values) if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([v]) => v);
}

export const MONTH_ORDER = MONTHS;
