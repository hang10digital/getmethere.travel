/**
 * Explore → Routes: the city routes travellers take ("Rome → Florence → Venice"), from routes.sql
 * (list_routes, route_by_slug, route_trip_ids, route_ideas, route_countries). Until that SQL is run (and in demo
 * mode) the same numbers are worked out here from the public trips already loaded.
 */
import { routeName } from '@/lib/route-name';
import { loadPeople, loadPublicTrips, loadTripsById } from './api';
import * as store from './store';
import { supabase } from './supabase';
import { MODE_ICON, MODE_LABEL, ROUTE_MODES, routeKey, tripRoute, type RouteFact, type RouteMode } from './route-facts';
import type { Trip } from './types';
import './geo-now';

export type RouteSort = 'popular' | 'longest' | 'shortest' | 'stops' | 'az';
export type RouteLength = 'short' | 'mid' | 'long';
export const ROUTE_LENGTHS: { value: RouteLength; label: string }[] = [
  { value: 'short', label: 'Up to a week' },
  { value: 'mid', label: '1 to 2 weeks' },
  { value: 'long', label: '2 weeks or more' },
];
/**
 * Explore lists routes of 3 or more stops: the value is seeing how people string places together. A single A to B
 * leg is a "getting there" fact, shown under "How people get here" on city pages instead (Mark, 2026-12-18).
 * Leg pages (/routes/a--b) still open from there.
 */
export const ROUTE_STOP_COUNTS: { value: string; label: string }[] = [
  { value: '3-4', label: '3–4 stops' },
  { value: '5-6', label: '5–6 stops' },
  { value: '7+', label: '7+ stops' },
];
/** Exact stop counts per Stops choice (Mark, 2026-12-18). Trip routes have at most MAX_ROUTE_STOPS (10); 20 leaves room. */
const STOP_BUCKETS: Record<string, number[]> = { '3-4': [3, 4], '5-6': [5, 6], '7+': [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20] };

/** The exact stop counts a search asks for: legs only, else the picked buckets, else every route of 3+ stops. */
function stopCounts(s: RouteSearch): number[] {
  if (s.legs) return [2];
  const picked = (s.stops ?? []).flatMap((b) => STOP_BUCKETS[b] ?? []);
  return picked.length ? picked : Object.values(STOP_BUCKETS).flat();
}

/** The Travel filter: Fly, Train, Drive... */
export const ROUTE_MODE_OPTIONS: { value: RouteMode; label: string }[] = ROUTE_MODES.filter((m) => m !== 'other').map((m) => ({ value: m, label: `${MODE_ICON[m]} ${MODE_LABEL[m]}` }));

/** One route, in the direction most travellers took. */
export type Route = {
  key: string;
  stops: string[];
  slugs: string[];
  names: string[];
  countries: string[];
  trips: number;
  travellers: number;
  /** Trips whose whole route this is. */
  wholeTrips: number;
  /** Typical nights at each stop (0 when no trip said). */
  nights: number[];
  days: number;
  /** Most common way between each pair of stops ('' when unknown). */
  modes: RouteMode[];
  /** Every way people went, per leg. */
  modeCounts: Record<string, number>[];
  monthCounts: number[];
  slug: string;
};

export type RouteSearch = {
  words?: string;
  country?: string;
  city?: string;
  stops?: string[];
  lengths?: RouteLength[];
  months?: number[];
  /** How travellers went: routes with any hop mostly by one of these. */
  modes?: RouteMode[];
  /** The first / last stop's city, country or continent (start of the name), as most travellers went. */
  from?: string;
  to?: string;
  sort?: RouteSort;
  /** Single A to B legs (2 stops) only, for "How people get here". Otherwise only routes of 3+ stops. */
  legs?: boolean;
};

type RouteRow = {
  route_key: string;
  stops: string[];
  slugs: string[];
  names: string[];
  countries: string[];
  trips: number;
  travellers: number;
  whole_trips: number;
  nights: number[];
  days: number;
  modes: string[];
  mode_counts: Record<string, number>[];
  month_counts: number[];
  slug: string;
  total?: number;
  reversed?: boolean;
};

const missing = (e: { message: string } | null) => !!e && /function|schema cache|does not exist/i.test(e.message);

const fromRow = (r: RouteRow): Route => ({
  key: r.route_key,
  stops: r.stops,
  slugs: r.slugs,
  names: r.names,
  countries: r.countries,
  trips: Number(r.trips),
  travellers: Number(r.travellers),
  wholeTrips: Number(r.whole_trips),
  nights: r.nights.map(Number),
  days: Number(r.days),
  modes: r.modes as RouteMode[],
  modeCounts: r.mode_counts ?? [],
  monthCounts: (r.month_counts ?? []).map(Number),
  slug: r.slug,
});

// ---------------------------------------------------------------------------------------------------------------
// Worked out here, before the SQL (and in demo mode): the same rules as route_rows() and explore_routes_build().

type TripRouteRow = {
  trip: Trip;
  key: string;
  stops: string[];
  slugs: string[];
  names: string[];
  countries: string[];
  nights: number[];
  modes: RouteMode[];
  fwd: boolean;
  whole: boolean;
};

/** The rows a trip's route gives: the whole route, and each 2- and 3-stop stretch. */
export function routeRowsOf(trip: Trip, r: RouteFact): TripRouteRow[] {
  const n = r.s.length;
  const out: TripRouteRow[] = [];
  for (let len = 2; len <= n; len++) {
    if (len > 3 && len < n) continue;
    for (let a = 0; a + len <= n; a++) {
      const s = r.s.slice(a, a + len);
      const m = r.m.slice(a, a + len - 1);
      const keys = s.map((x) => x.k);
      const key = routeKey(keys);
      const fwd = key === keys.join('>');
      const o = fwd ? s : [...s].reverse();
      out.push({
        trip,
        key,
        stops: o.map((x) => x.k),
        slugs: o.map((x) => x.g),
        names: o.map((x) => x.n),
        countries: o.map((x) => x.c ?? ''),
        nights: o.map((x) => x.ni),
        modes: fwd ? m : [...m].reverse(),
        fwd,
        whole: len === n,
      });
    }
  }
  return out;
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.floor((s.length - 1) / 2)] : 0;
};
const score = (t: Trip) => (t.likes ?? 0) + 3 * (t.copies ?? 0);

let localCache: { at: number; routes: Route[]; rows: Map<string, TripRouteRow[]> } | null = null;

function localRoutes(): { routes: Route[]; rows: Map<string, TripRouteRow[]> } {
  const state = store.getState();
  const trips = store.selectPublicTrips(state);
  if (localCache && localCache.at === trips.length + state.items.length) return localCache;
  const byTrip = new Map<string, typeof state.items>();
  for (const i of state.items) (byTrip.get(i.tripId) ?? byTrip.set(i.tripId, []).get(i.tripId)!).push(i);
  const rows = new Map<string, TripRouteRow[]>();
  for (const t of trips) {
    const r = tripRoute(t, byTrip.get(t.id) ?? []);
    if (!r) continue;
    for (const row of routeRowsOf(t, r)) (rows.get(row.key) ?? rows.set(row.key, []).get(row.key)!).push(row);
  }
  const routes: Route[] = [];
  for (const [key, list] of rows) {
    list.sort((a, b) => Number(b.whole) - Number(a.whole) || score(b.trip) - score(a.trip) || a.trip.id.localeCompare(b.trip.id));
    const best = [...list].sort((a, b) => score(b.trip) - score(a.trip) || a.trip.id.localeCompare(b.trip.id))[0];
    const n = best.stops.length;
    const nights = Array.from({ length: n }, (_, i) => median(list.map((r) => r.nights[i]).filter((x) => x > 0)));
    const modeCounts = Array.from({ length: n - 1 }, (_, i) => {
      const c: Record<string, number> = {};
      for (const r of list) if (r.modes[i]) c[r.modes[i]] = (c[r.modes[i]] ?? 0) + 1;
      return c;
    });
    const modes = modeCounts.map((c) => (Object.entries(c).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? '') as RouteMode);
    const monthCounts = Array.from({ length: 12 }, () => 0);
    for (const r of list) if (r.trip.startDate) monthCounts[Number(r.trip.startDate.slice(5, 7)) - 1] += 1;
    const flip = list.filter((r) => r.fwd).length * 2 < list.length;
    const rev = <T,>(a: T[]) => (flip ? [...a].reverse() : a);
    const slugs = rev(best.slugs);
    routes.push({
      key,
      stops: rev(best.stops),
      slugs,
      names: rev(best.names),
      countries: rev(best.countries),
      trips: new Set(list.map((r) => r.trip.id)).size,
      travellers: new Set(list.map((r) => r.trip.ownerId)).size,
      wholeTrips: list.filter((r) => r.whole).length,
      nights: rev(nights),
      days: nights.reduce((a, b) => a + b, 0),
      modes: rev(modes),
      modeCounts: rev(modeCounts),
      monthCounts,
      slug: slugs.join('--'),
    });
  }
  localCache = { at: trips.length + state.items.length, routes, rows };
  return localCache;
}

function localSearch(s: RouteSearch): Route[] {
  const words = (s.words ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/\s+/).filter(Boolean);
  const text = (r: Route) => [...r.names, ...r.countries].join(' ').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  let out = localRoutes().routes.filter(
    (r) =>
      (!words.length || words.every((w) => text(r).includes(w))) &&
      (!s.country || r.countries.includes(s.country)) &&
      (!s.city || r.stops.includes(s.city.toLowerCase())) &&
      stopCounts(s).includes(r.stops.length) &&
      (!s.lengths?.length || s.lengths.some((l) => (l === 'short' ? r.days <= 7 : l === 'mid' ? r.days >= 8 && r.days <= 14 : r.days >= 15))) &&
      (!s.months?.length || s.months.some((m) => r.monthCounts[m] > 0)) &&
      (!s.modes?.length || r.modes.some((m) => !!m && s.modes!.includes(m))) &&
      (!s.from?.trim() || [r.names[0], r.countries[0]].some((w) => !!w && plain(w).startsWith(plain(s.from!)))) &&
      (!s.to?.trim() || [r.names[r.names.length - 1], r.countries[r.names.length - 1]].some((w) => !!w && plain(w).startsWith(plain(s.to!)))),
  );
  const sort = s.sort ?? 'popular';
  out = out.sort(
    (a, b) =>
      (sort === 'az' ? a.names[0].localeCompare(b.names[0]) : 0) ||
      (sort === 'longest' ? b.days - a.days : 0) ||
      (sort === 'shortest' ? a.days - b.days : 0) ||
      (sort === 'stops' ? b.stops.length - a.stops.length : 0) ||
      b.trips - a.trips ||
      b.travellers - a.travellers ||
      b.stops.length - a.stops.length ||
      a.key.localeCompare(b.key),
  );
  return out;
}

const plain = (t: string) => t.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

async function localReady() {
  if (supabase) await loadPublicTrips();
}

// ---------------------------------------------------------------------------------------------------------------

export async function searchRoutes(s: RouteSearch, offset: number, limit: number): Promise<{ routes: Route[]; total: number }> {
  if (supabase) {
    const { data, error } = await supabase.rpc('list_routes', {
      p_words: s.words?.trim() ? s.words.trim().split(/\s+/) : null,
      p_country: s.country || null,
      p_city: s.city || null,
      // Exact counts once route-stop-buckets.sql is run (before it, a 4 in the list reads as "4 or more").
      p_stops: stopCounts(s),
      p_lengths: s.lengths?.length ? s.lengths : null,
      p_months: s.months?.length ? s.months : null,
      // Only sent when picked, so the tab still loads before route-modes-filter.sql is run.
      ...(s.modes?.length ? { p_modes: s.modes } : {}),
      ...(s.from?.trim() ? { p_from: s.from.trim() } : {}),
      ...(s.to?.trim() ? { p_to: s.to.trim() } : {}),
      p_sort: s.sort ?? 'popular',
      p_limit: limit,
      p_offset: offset,
    });
    if (!missing(error)) {
      if (error) throw new Error(error.message);
      const rows = (data ?? []) as RouteRow[];
      return { routes: rows.map(fromRow), total: Number(rows[0]?.total ?? offset) };
    }
  }
  await localReady();
  const all = localSearch(s);
  return { routes: all.slice(offset, offset + limit), total: all.length };
}

/** A route by its link, either way round. `reversed` when the link is the other way to how most people went. */
export async function loadRoute(slug: string): Promise<{ route: Route; reversed: boolean } | null> {
  const want = slug.toLowerCase();
  if (supabase) {
    const { data, error } = await supabase.rpc('route_by_slug', { p_slug: want });
    if (!missing(error)) {
      if (error) throw new Error(error.message);
      const row = ((data ?? []) as RouteRow[])[0];
      return row ? { route: fromRow(row), reversed: !!row.reversed } : null;
    }
  }
  await localReady();
  const r = localRoutes().routes.find((x) => x.slug === want || [...x.slugs].reverse().join('--') === want);
  return r ? { route: r, reversed: r.slug !== want } : null;
}

/** The trips that took a route, whole-route trips first. */
export async function routeTrips(key: string, limit = 30): Promise<{ trip: Trip; whole: boolean }[]> {
  let ids: { id: string; whole: boolean }[] | null = null;
  if (supabase) {
    const { data, error } = await supabase.rpc('route_trip_ids', { p_key: key, p_limit: limit });
    if (!missing(error)) {
      if (error) throw new Error(error.message);
      ids = ((data ?? []) as { trip_id: string; whole: boolean }[]).map((r) => ({ id: r.trip_id, whole: r.whole }));
    }
  }
  if (!ids) {
    await localReady();
    ids = (localRoutes().rows.get(key) ?? []).slice(0, limit).map((r) => ({ id: r.trip.id, whole: r.whole }));
  }
  const trips = new Map((await loadTripsById(ids.map((i) => i.id))).map((t) => [t.id, t]));
  void loadPeople([...new Set([...trips.values()].map((t) => t.ownerId))]).catch(() => undefined);
  return ids.filter((i) => trips.has(i.id)).map((i) => ({ trip: trips.get(i.id)!, whole: i.whole }));
}

/** A route builder idea: a city to add, and where. at = the stop it goes after (0 = before the first). */
export type RouteIdea = { kind: 'via' | 'next' | 'start'; at: number; key: string; slug: string; name: string; country?: string; trips: number };

export async function routeIdeas(stops: string[], limit = 5): Promise<RouteIdea[]> {
  const keys = stops.map((s) => s.toLowerCase());
  if (!keys.length) return [];
  if (supabase) {
    const { data, error } = await supabase.rpc('route_ideas', { p_stops: keys, p_limit: limit });
    if (!missing(error)) {
      if (error) throw new Error(error.message);
      return ((data ?? []) as { kind: RouteIdea['kind']; at: number; city_key: string; slug: string; name: string; country: string | null; trips: number }[]).map((r) => ({
        kind: r.kind,
        at: r.at,
        key: r.city_key,
        slug: r.slug,
        name: r.name,
        country: r.country ?? undefined,
        trips: Number(r.trips),
      }));
    }
  }
  await localReady();
  const all = localRoutes().routes;
  const out: RouteIdea[] = [];
  const other = (r: Route, k: string) => (r.stops[0] === k ? 1 : 0);
  for (let i = 0; i + 1 < keys.length; i++) {
    all
      .filter((r) => r.stops.length === 3 && r.stops.includes(keys[i]) && r.stops.includes(keys[i + 1]) && !keys.includes(r.stops[1]))
      .sort((a, b) => b.trips - a.trips)
      .slice(0, limit)
      .forEach((r) => out.push({ kind: 'via', at: i + 1, key: r.stops[1], slug: r.slugs[1], name: r.names[1], country: r.countries[1] || undefined, trips: r.trips }));
  }
  const near = (k: string, kind: 'next' | 'start', at: number, n: number) =>
    all
      .filter((r) => r.stops.length === 2 && r.stops.includes(k))
      .map((r) => ({ r, j: other(r, k) }))
      .filter(({ r, j }) => !keys.includes(r.stops[j]))
      .sort((a, b) => b.r.trips - a.r.trips)
      .slice(0, n)
      .forEach(({ r, j }) => out.push({ kind, at, key: r.stops[j], slug: r.slugs[j], name: r.names[j], country: r.countries[j] || undefined, trips: r.trips }));
  near(keys[keys.length - 1], 'next', keys.length, limit);
  if (keys.length > 1) near(keys[0], 'start', 0, Math.min(limit, 3));
  return out;
}

export async function routeCountries(): Promise<{ country: string; routes: number }[]> {
  if (supabase) {
    const { data, error } = await supabase.rpc('route_countries');
    if (!missing(error)) {
      if (error) throw new Error(error.message);
      return (data ?? []) as { country: string; routes: number }[];
    }
  }
  await localReady();
  const counts = new Map<string, number>();
  for (const r of localRoutes().routes) for (const c of new Set(r.countries.filter(Boolean))) counts.set(c, (counts.get(c) ?? 0) + 1);
  return [...counts.entries()].map(([country, routes]) => ({ country, routes })).sort((a, b) => b.routes - a.routes || a.country.localeCompare(b.country));
}

// ---------------------------------------------------------------------------------------------------------------
// Words

export { routeName };

export const routeTitle = (r: Pick<Route, 'names'>) => routeName(r.names);

/** Every stop in order, for descriptions and search ("Rome → Florence → Venice → Milan"). */
export const routeStopsLine = (r: Pick<Route, 'names'>) => r.names.join(' → ');

/** "3 + 2 + 2 nights" style line: "8 nights · 3 cities". */
export function routeLengthLine(r: Pick<Route, 'days' | 'stops'>): string {
  const parts = [`${r.stops.length} cities`];
  if (r.days > 0) parts.unshift(`${r.days} ${r.days === 1 ? 'night' : 'nights'}`);
  return parts.join(' · ');
}

/** "Mostly by train", "Train and fly", or null when no trip said. */
export function routeModesLine(r: Pick<Route, 'modes'>): string | null {
  const known = [...new Set(r.modes.filter(Boolean))] as Exclude<RouteMode, ''>[];
  if (!known.length) return null;
  if (known.length === 1) return known[0] === 'flight' ? 'Flying between stops' : known[0] === 'car' ? 'Driving between stops' : `By ${MODE_LABEL[known[0]].toLowerCase()}`;
  return known.map((m, i) => (i ? MODE_LABEL[m].toLowerCase() : MODE_LABEL[m])).join(' and ');
}

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** The busiest months ("May, Sep, Oct"), or null with too few trips to say. */
export function routeBestMonths(r: Pick<Route, 'monthCounts' | 'trips'>, n = 3): string | null {
  const total = r.monthCounts.reduce((a, b) => a + b, 0);
  if (total < 2) return null;
  const top = r.monthCounts
    .map((c, i) => ({ c, i }))
    .filter((x) => x.c > 0)
    .sort((a, b) => b.c - a.c || a.i - b.i)
    .slice(0, n)
    .sort((a, b) => a.i - b.i);
  return top.map((x) => MONTHS_SHORT[x.i]).join(', ');
}
