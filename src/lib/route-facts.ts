/**
 * A trip's route: the cities it sleeps in, in order, with nights in each and how it got between them
 * ("Rome 3 → Florence 2 → Venice 2", by train). Worked out from one trip's plans by the Explore index job
 * (explore-index.ts puts it in the trip's facts) and rolled up into Explore → Routes by routes.sql.
 *
 * Kept free of app imports (no react-native, no supabase) so the server job (api/explore-index.ts) can use it.
 *
 * Normalising, so routes group sensibly:
 *  - the home city the trip leaves from (and comes back to) is left out;
 *  - airports ("LAX", "Heathrow Airport") are left out;
 *  - a city the trip comes back to ("Rome → Florence → Rome" to fly home) counts once, where it came first,
 *    with all its nights;
 *  - places the trip only passes through or visits on a day out (no night there) are left out, unless the trip
 *    has no stays at all, when the cities of each day's plans are used instead.
 */
import { cityKeyOf } from './discover';
import { daysBetween } from './day-math';
import { countryByCode } from './countries';
import { placeOf } from './geo';
import { itemTime } from './item-types';
import { placeInfo } from './places';
import { slug } from './slug';
import type { ItineraryItem, Trip } from './types';

/** How a trip got from one stop to the next. '' when the trip has no travel plan for that hop. */
export type RouteMode = 'flight' | 'train' | 'bus' | 'car' | 'ferry' | 'other' | '';
export const ROUTE_MODES: Exclude<RouteMode, ''>[] = ['flight', 'train', 'bus', 'car', 'ferry', 'other'];

/** One stop as the index stores it (short names keep the facts row small). */
export type RouteStopFact = {
  /** City key, as explore_trip_cities uses it ("rome"). */
  k: string;
  /** Link slug ("rome", "san-diego"). */
  g: string;
  /** Name as travellers write it ("Rome"). */
  n: string;
  /** Country name ("Italy"). */
  c?: string;
  /** Continent. */
  ct?: string;
  /** Nights there. */
  ni: number;
};
export type RouteFact = { s: RouteStopFact[]; m: RouteMode[] };

/** Most stops a route keeps. Longer trips keep their first ten. */
export const MAX_ROUTE_STOPS = 10;

const AIRPORTISH = /\b(airport|aeropuerto|aeroporto|flughafen|a[ée]roport|terminal|intl)\b/i;
const CODE = /^[A-Z]{3}$/;

/** The city a place sits in, as a key: "Rome, Italy" → "rome", "FCO" → "rome". Null for blanks and airports we can't place. */
export function routeCityKey(text: string | undefined): string | null {
  const first = text?.split(',')[0].trim();
  if (!first) return null;
  if (CODE.test(first) || AIRPORTISH.test(first)) {
    const p = placeOf(first);
    const c = p?.keys.find((k) => k.startsWith('c:'));
    return c ? c.split(':').slice(2).join(':') : null;
  }
  return cityKeyOf(text);
}

const isStopName = (text: string | undefined) => {
  const first = text?.split(',')[0].trim();
  return !!first && !CODE.test(first) && !AIRPORTISH.test(first);
};

const modeOf = (i: ItineraryItem): RouteMode => {
  if (i.category === 'other' && i.subtype === 'car-rental') return 'car';
  return (ROUTE_MODES as string[]).includes(i.subtype) ? (i.subtype as RouteMode) : 'other';
};

type Run = { key: string; names: string[]; where: string[]; nights: number; first: string; last: string };

/** The trip's route, or null when it has fewer than two stops once normalised. */
export function tripRoute(trip: Pick<Trip, 'id'>, items: ItineraryItem[]): RouteFact | null {
  void trip;
  const sorted = [...items].sort((a, b) => `${a.day ?? '9999'}${itemTime(a)}`.localeCompare(`${b.day ?? '9999'}${itemTime(b)}`));
  const travel = sorted.filter((i) => i.category === 'travel' && i.day);
  // Home: where the first journey leaves from, and where the last one goes back to when it is the trip's last plan.
  const home = new Set<string>();
  const firstFrom = routeCityKey(travel[0]?.details.from);
  if (firstFrom) home.add(firstFrom);
  const lastTravel = travel[travel.length - 1];
  const lastDay = sorted.filter((i) => i.day).map((i) => i.details.endDay ?? i.day!).sort().pop();
  if (lastTravel && lastTravel !== travel[0] && lastTravel.day === lastDay) {
    const back = routeCityKey(lastTravel.details.to);
    if (back && back === firstFrom) home.add(back);
  }

  // Where the trip sleeps each night.
  const night = new Map<string, { key: string; name: string; where: string }>();
  for (const s of sorted) {
    if (s.category !== 'stay' || !s.day || !isStopName(s.details.location)) continue;
    const key = routeCityKey(s.details.location);
    if (!key) continue;
    const nights = daysBetween(s.day, s.details.endDay ?? s.day).slice(0, -1);
    for (const d of nights.length ? nights : [s.day]) {
      if (!night.has(d)) night.set(d, { key, name: s.details.location!.split(',')[0].trim(), where: s.details.location!.trim() });
    }
  }
  const hasStays = night.size > 0;
  // Otherwise, where each day's plans are (the most plans that day wins).
  const daytime = new Map<string, { key: string; name: string; where: string }>();
  if (!hasStays) {
    const byDay = new Map<string, Map<string, { n: number; name: string; where: string }>>();
    for (const i of sorted) {
      if (i.category === 'travel' || !i.day || !isStopName(i.details.location)) continue;
      const key = routeCityKey(i.details.location);
      if (!key) continue;
      const m = byDay.get(i.day) ?? byDay.set(i.day, new Map()).get(i.day)!;
      const e = m.get(key) ?? { n: 0, name: i.details.location!.split(',')[0].trim(), where: i.details.location!.trim() };
      e.n += 1;
      m.set(key, e);
    }
    for (const [d, m] of byDay) {
      const [key, e] = [...m.entries()].sort((a, b) => b[1].n - a[1].n)[0];
      daytime.set(d, { key, name: e.name, where: e.where });
    }
  }
  const source = hasStays ? night : daytime;
  const days = [...source.keys()].sort();

  // Runs of the same city, day by day.
  let runs: Run[] = [];
  for (const d of days) {
    const at = source.get(d)!;
    if (home.has(at.key)) continue;
    const last = runs[runs.length - 1];
    if (last && last.key === at.key) {
      last.nights += hasStays ? 1 : 0;
      last.last = d;
      last.names.push(at.name);
      last.where.push(at.where);
    } else {
      runs.push({ key: at.key, names: [at.name], where: [at.where], nights: hasStays ? 1 : 0, first: d, last: d });
    }
  }
  // A city the trip comes back to counts once, where it came first.
  const merged: Run[] = [];
  for (const r of runs) {
    const seen = merged.find((m) => m.key === r.key);
    if (seen) {
      seen.nights += r.nights;
      seen.names.push(...r.names);
    } else merged.push({ ...r, names: [...r.names], where: [...r.where] });
  }
  runs = merged.slice(0, MAX_ROUTE_STOPS);
  if (runs.length < 2) return null;

  const stops: RouteStopFact[] = runs.map((r) => {
    const name = mostCommon(r.names);
    const where = r.where.find((w) => w.includes(',')) ?? name;
    let info = placeInfo(where);
    if (!info.country) {
      // Towns the short list doesn't know: the airport gazetteer ("Guadalajara" → Mexico).
      const code = placeOf(where)?.country ?? placeOf(name)?.country;
      const c = code ? countryByCode(code) : undefined;
      if (c) info = { country: c.name, continent: c.continent };
    }
    return {
      k: r.key,
      g: slug(r.key) || encodeURIComponent(r.key),
      n: name,
      ...(info.country ? { c: info.country } : {}),
      ...(info.continent ? { ct: info.continent } : {}),
      ni: r.nights,
    };
  });

  // How the trip got from each stop to the next: a travel plan between leaving one and arriving at the next,
  // the one that goes to the next stop first.
  const modes: RouteMode[] = runs.slice(1).map((to, n) => {
    const from = runs[n];
    const window = travel.filter((i) => i.day! >= from.last && i.day! <= to.first);
    const there = window.find((i) => routeCityKey(i.details.to) === to.key) ?? window.find((i) => routeCityKey(i.details.from) === from.key);
    const pick = there ?? (window.length === 1 ? window[0] : undefined);
    return pick ? modeOf(pick) : '';
  });
  return { s: stops, m: modes };
}

function mostCommon(names: string[]): string {
  const counts = new Map<string, number>();
  for (const n of names) counts.set(n, (counts.get(n) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
}

/** A route's id: its city keys in the order that sorts first, so "Rome → Venice" and "Venice → Rome" are one route. */
export function routeKey(keys: string[]): string {
  const fwd = keys.join('>');
  const rev = [...keys].reverse().join('>');
  return fwd <= rev ? fwd : rev;
}

/** A route's link: "/routes/rome--florence--venice". */
export const routeSlug = (slugs: string[]) => slugs.join('--');
export const routeHref = (slugs: string[]) => `/routes/${routeSlug(slugs)}`;

export const MODE_LABEL: Record<Exclude<RouteMode, ''>, string> = { flight: 'Fly', train: 'Train', bus: 'Bus', car: 'Drive', ferry: 'Ferry', other: 'Other' };
export const MODE_ICON: Record<Exclude<RouteMode, ''>, string> = { flight: '✈️', train: '🚆', bus: '🚌', car: '🚗', ferry: '⛴️', other: '🧭' };
