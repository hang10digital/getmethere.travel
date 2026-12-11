import { countryByCode, countryByName } from './countries';
import { tripFacts } from './explore';
import type { Continent } from './places';
import type { ItineraryItem, Trip, User } from './types';

/** The travel styles people can pick for their profile. */
export const TRAVEL_STYLES = [
  'Adventure',
  'Outdoors',
  'Beach',
  'Food',
  'Culture',
  'City breaks',
  'Nightlife',
  'Road trips',
  'Camping',
  'Backpacking',
  'Slow travel',
  'Luxury',
  'Budget',
  'Wellness',
  'Family',
  'Solo',
] as const;

export const BIO_MAX = 200;
export const MAX_STYLES = 6;
export const MAX_DREAMS = 20;

export function normalizeAirport(code: string): string | undefined {
  const c = code.trim().toUpperCase();
  return /^[A-Z]{3}$/.test(c) ? c : undefined;
}

/** "Sam Carter" → "SC" */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '?') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/**
 * Countries the person's own trips went to, as ISO codes. Used to suggest "countries visited"
 * (only trips that have already ended count).
 */
export function countriesFromTrips(trips: Trip[], items: ItineraryItem[], today = new Date().toISOString().slice(0, 10)) {
  const codes = new Set<string>();
  for (const trip of trips) {
    if (!trip.endDate || trip.endDate >= today) continue;
    const facts = tripFacts(trip, items.filter((i) => i.tripId === trip.id));
    for (const name of facts.countries) {
      const c = countryByName(name);
      if (c) codes.add(c.code);
    }
  }
  return [...codes];
}

/** How much of the world someone has seen: countries and continents. */
export function travelStats(user: Pick<User, 'countriesVisited'>) {
  const countries = (user.countriesVisited ?? []).map(countryByCode).filter((c) => !!c);
  const continents = new Set<Continent>(countries.map((c) => c!.continent));
  return { countries: countries.length, continents: continents.size };
}

const words = (s: string) =>
  s
    .toLowerCase()
    .replace(/\(.*?\)/g, ' ')
    .split(/[^\p{L}]+/u)
    .filter((w) => w.length > 3 && !['with', 'kids', 'winter', 'summer', 'spring', 'autumn', 'island', 'islands', 'coast', 'south', 'north', 'road', 'ring', 'trip'].includes(w));

/** Dream destinations two people share, by name ("Patagonia" ~ "patagonia"; "Kyoto in spring" ~ "Kyoto"). */
export function sharedDreams(mine: string[] = [], theirs: string[] = []): string[] {
  const my = new Set(mine.flatMap(words));
  return theirs.filter((d) => words(d).some((w) => my.has(w)));
}

/** Travel styles two people share. */
export function sharedStyles(mine: string[] = [], theirs: string[] = []): string[] {
  return theirs.filter((s) => mine.includes(s));
}

/** Matches a person against a search: name, home, styles and dream destinations. */
export function personMatches(p: User, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const text = [p.name, p.homeCity, p.homeAirport, ...(p.travelStyles ?? []), ...(p.dreamDestinations ?? [])]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return q.split(/\s+/).every((w) => text.includes(w));
}
