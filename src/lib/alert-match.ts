/**
 * Which fares a cash fare alert should hear about. Pure, so the server matcher (api/alerts-check.ts) and tests
 * share it. Points alerts can't be matched yet: there's no live award seat feed (the Points tab is sample data).
 *
 * Rules for a cash fare alert:
 *  - From must be an airport or a city (the fare feed searches from one airport). A state, country or
 *    "anywhere" falls back to the traveller's home airport when it's inside that place.
 *  - To can be anything geo.ts understands (airport, city, state, country, continent) or empty for anywhere.
 *  - Our fares are economy, so an alert that only wants Premium economy, Business or First can't match.
 *  - Under a max price; with no max price, only real deals (10%+ below the route's usual fare).
 *  - Nonstop and months as picked. Price is per person, so seats don't change anything.
 */
import { resolvePlace, sameCityAirports } from './geo';

// Same names as the alert sheet's month chips (MONTH_ORDER in explore.ts), kept here so the server bundle stays small.
const MONTH_ORDER = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export type MatchAlert = {
  kind: 'points' | 'cash';
  from: string;
  to: string;
  cabins: string[];
  maxPrice: number | null;
  nonstop: boolean;
  months: string[];
};

export type MatchFare = {
  to: string;
  toCity: string;
  country: string;
  airline: string;
  stops: number;
  price: number;
  usual?: number;
  depart: string;
  return: string;
  link: string;
};

/** Where the fare search starts from, or why it can't. */
export function alertOrigin(a: Pick<MatchAlert, 'from'>, homeAirport?: string | null): { origin: string } | { note: string } {
  const place = a.from.trim() ? resolvePlace(a.from) : undefined;
  if (place && (place.kind === 'airport' || place.kind === 'city')) {
    const codes = place.keys.filter((k) => k.startsWith('a:')).map((k) => k.slice(2));
    const code = place.kind === 'airport' ? codes[0] : (sameCityAirports(codes[0] ?? '')[0] ?? codes[0]);
    if (code) return { origin: code };
  }
  const home = homeAirport && /^[A-Z]{3}$/.test(homeAirport) ? homeAirport : undefined;
  if (home && (!place || (resolvePlace(home)?.keys ?? []).includes(place.key))) return { origin: home };
  if (a.from.trim() && !place) return { note: `We don't know "${a.from.trim()}". Pick a city or airport to leave from.` };
  return { note: 'Pick a city or airport to leave from (or set a home airport in your profile).' };
}

/** The airport or city to ask the fare feed about directly, when the alert names one (gets every date). */
export function alertDestinationCode(a: Pick<MatchAlert, 'to'>): string | undefined {
  const place = a.to.trim() ? resolvePlace(a.to) : undefined;
  if (!place || (place.kind !== 'airport' && place.kind !== 'city')) return;
  const codes = place.keys.filter((k) => k.startsWith('a:')).map((k) => k.slice(2));
  // Aviasales takes a city code or an airport code; the main airport of the city works for both.
  return place.kind === 'airport' ? codes[0] : (sameCityAirports(codes[0] ?? '')[0] ?? codes[0]);
}

/** Why this alert can't be checked against cash fares, if it can't. */
export function cashBlocker(a: MatchAlert): string | undefined {
  if (a.kind !== 'cash') return 'Points seats: waiting for live award seat data.';
  if (a.cabins.length && !a.cabins.includes('Economy')) return 'The fares we track are economy. Add Economy to get matches.';
  if (a.to.trim() && !resolvePlace(a.to)) return `We don't know "${a.to.trim()}". Pick a city, country or region.`;
}

const monthOf = (iso: string) => MONTH_ORDER[Number(iso.slice(5, 7)) - 1];

/** The fares that fit the alert, cheapest first. */
export function matchFares(a: MatchAlert, fares: MatchFare[]): MatchFare[] {
  const dest = a.to.trim() ? resolvePlace(a.to) : undefined;
  const today = new Date().toISOString().slice(0, 10);
  return fares
    .filter((f) => {
      if (!f.return || f.depart < today) return false;
      if (a.nonstop && f.stops > 0) return false;
      if (a.months.length && !a.months.includes(monthOf(f.depart))) return false;
      if (a.maxPrice ? f.price > a.maxPrice : !f.usual) return false;
      if (dest && !(resolvePlace(f.to)?.keys ?? []).includes(dest.key)) return false;
      return true;
    })
    .sort((x, y) => x.price - y.price);
}

/** "LIS-2027-03-04-2027-03-14": the same trip on the same dates. */
export const fareKey = (f: Pick<MatchFare, 'to' | 'depart' | 'return'>) => `${f.to}-${f.depart}-${f.return}`.slice(0, 80);

/** "Mar 4–14" / "Mar 28–Apr 6". */
export function fareDates(f: Pick<MatchFare, 'depart' | 'return'>): string {
  const m = (iso: string) => MONTH_ORDER[Number(iso.slice(5, 7)) - 1].slice(0, 3);
  const d = (iso: string) => Number(iso.slice(8, 10));
  if (!f.return) return `${m(f.depart)} ${d(f.depart)}`;
  return m(f.depart) === m(f.return) ? `${m(f.depart)} ${d(f.depart)}–${d(f.return)}` : `${m(f.depart)} ${d(f.depart)}–${m(f.return)} ${d(f.return)}`;
}

/** "europe" → "Europe", "san jose del cabo" → "San Jose Del Cabo": places people typed all in lower case. Left alone otherwise ("SAN", "McAllen"). */
export function placeCase(s: string): string {
  return s && s === s.toLowerCase() ? s.replace(/(^|[\s\-/(])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase()) : s;
}
