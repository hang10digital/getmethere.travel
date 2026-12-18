/**
 * Where a route's cities are, and roughly how long it takes between them, for route maps and the route builder.
 * Coordinates come from the free geocoder (geocode.ts, cached), else the city's airport from the built-in table.
 * Drives come from OpenStreetMap roads (/api/route via roads.ts), else a straight-line guess; flights are a
 * guess from the distance (about 800 km/h plus 40 minutes for take-off and landing). Never Google.
 */
import { airportCoords } from './airport-coords';
import { fillCountries, nearestTo, resolveAlong } from './city-pick';
import { cityHits, geocodeCity, metresBetween, type LatLng } from './geocode';
import { placeOf } from './geo';
import { roadTable } from './roads';
import type { RouteMode } from './route-facts';
import './geo-now';
import { supabase } from './supabase';

export async function cityPoint(name: string, country?: string): Promise<LatLng | null> {
  const hit = await geocodeCity(name, country);
  if (hit) return hit;
  // Only the same country's city (Florence, Italy is not Florence, South Carolina).
  const p = placeOf(country ? `${name}, ${country}` : name) ?? placeOf(name);
  if (!p || (p.kind !== 'city' && p.kind !== 'airport') || (country && p.country && p.country !== country)) return null;
  const code = p.keys.find((k) => k.startsWith('a:'))?.slice(2);
  const a = airportCoords(code);
  return a ? { lat: a[0], lng: a[1] } : null;
}

export type RouteStopRef = { name: string; country?: string };

/** Points the nightly map check stored per route (route-points.sql), by route key. */
async function storedPoints(routeKey: string, stops: RouteStopRef[]): Promise<(LatLng | null)[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('route_points_for', { p_keys: [routeKey] });
  const row = !error && Array.isArray(data) ? (data[0] as { names?: string[]; points?: ([number, number] | null)[] } | undefined) : undefined;
  if (!row?.points || !row.names || row.points.length !== stops.length) return null;
  // Stored in the direction most travellers took; a page may show it the other way round.
  const want = stops.map((s) => s.name.trim().toLowerCase()).join('>');
  const got = row.names.map((n) => n.trim().toLowerCase());
  const pts = got.join('>') === want ? row.points : [...got].reverse().join('>') === want ? [...row.points].reverse() : null;
  return pts ? pts.map((p) => (p ? { lat: p[0], lng: p[1] } : null)) : null;
}

const resolving = new Map<string, Promise<(LatLng | null)[]>>();

/**
 * Where each stop of a route is, picked together so an ambiguous name lands between its neighbours ("Carmel"
 * on a San Francisco → Big Sur drive is Carmel-by-the-Sea, not Carmel, Indiana). A known route uses the points
 * the nightly map check stored (and an admin may have fixed); otherwise the free geocoder, then Wikidata for a
 * stop that's still a wild detour, then no pin for that stop rather than one in the wrong state (city-pick.ts).
 * The map, the hop times and the quick look all call this, so they always agree.
 */
export function routePoints(stops: RouteStopRef[], routeKey?: string, modes: string[] = []): Promise<(LatLng | null)[]> {
  const sig = `${routeKey ?? ''}#${modes.join(',')}#${stops.map((s) => `${s.name}|${s.country ?? ''}`).join('>')}`;
  const live = resolving.get(sig);
  if (live) return live;
  const run = (async () => {
    if (routeKey) {
      const stored = await storedPoints(routeKey, stops).catch(() => null);
      if (stored) return stored;
    }
    const countries = fillCountries(stops.map((s) => s.country));
    const cands = await Promise.all(
      stops.map(async (s, i) => {
        let hits = await cityHits(s.name, countries[i]).catch(() => []);
        // A neighbour's country was only a guess: any country when nothing matches there.
        // The country is a neighbour's guess: Wikidata there ("Patras" is Greek: GeoNames calls it Pátra), else anywhere.
        if (!hits.length && !s.country && countries[i]) hits = await cityHits(s.name, countries[i], true).catch(() => []);
        if (!hits.length && !s.country && countries[i]) hits = await cityHits(s.name).catch(() => []);
        if (hits.length) return hits;
        // Nothing by that name: the city's airport from the built-in table, as before.
        const at = await cityPoint(s.name, s.country).catch(() => null);
        return at ? [at] : [];
      }),
    );
    const { points } = await resolveAlong(cands, (i) => cityHits(stops[i].name, countries[i], true).catch(() => []), modes);
    return points.map((p) => (p ? { lat: p.lat, lng: p.lng } : null));
  })();
  resolving.set(sig, run);
  run.catch(() => resolving.delete(sig));
  return run;
}

/** A suggested stop near a route: the town by that name nearest the route's stops when the name is ambiguous. */
export async function pointNear(stop: RouteStopRef, anchors: LatLng[]): Promise<LatLng | null> {
  const hits = await cityHits(stop.name, stop.country).catch(() => []);
  const hit = nearestTo(hits, anchors);
  return hit ? { lat: hit.lat, lng: hit.lng } : cityPoint(stop.name, stop.country).catch(() => null);
}

export type LegTimes = {
  km: number;
  /** Driving minutes (roads, else a guess), when it's a drive people would make (under ~1,200 km). */
  driveMin: number | null;
  /** Rough flying minutes (shown for flights, and as the guess past ~300 km with no road). */
  flyMin: number | null;
  /** Whether driveMin came from real roads. */
  roads: boolean;
};

/** Travel times between each pair of stops in order (null where a stop couldn't be placed). */
export async function legTimes(points: (LatLng | null)[]): Promise<(LegTimes | null)[]> {
  const placed = points.map((p, i) => ({ p, i })).filter((x): x is { p: LatLng; i: number } => !!x.p);
  const table = placed.length >= 2 && placed.length <= 12 ? await roadTable(placed.map((x) => x.p)).catch(() => null) : null;
  const at = (i: number) => placed.findIndex((x) => x.i === i);
  return points.slice(1).map((b, n) => {
    const a = points[n];
    if (!a || !b) return null;
    const km = metresBetween(a, b) / 1000;
    const road = table?.seconds[at(n)]?.[at(n + 1)] ?? null;
    const driveMin = km > 1200 ? null : road != null ? Math.round(road / 60) : Math.round(((km * 1.3) / 75) * 60);
    const flyMin = Math.round(40 + (km / 800) * 60);
    return { km: Math.round(km), driveMin, flyMin, roads: road != null };
  });
}

/** "3h 10m", "45m". */
export function minutesLabel(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (!h) return `${m}m`;
  return m && h < 10 ? `${h}h ${String(m).padStart(2, '0')}m` : `${h}h`;
}

/**
 * The hop's time in the way travellers went: "~1h 20m flight", "3h 10m drive", "~3h by train", "~3h 40m by bus".
 * Train and bus are rough guesses from the road time (bus a bit slower); a ferry shows only the distance.
 */
export function legTimeLine(t: LegTimes | null, mode: RouteMode): string {
  if (!t) return '';
  const road = t.driveMin;
  const time =
    mode === 'flight' || (road == null && t.flyMin != null && t.km >= 300)
      ? t.flyMin != null
        ? `~${minutesLabel(t.flyMin)} flight`
        : ''
      : road == null
        ? ''
        : mode === 'train'
          ? `~${minutesLabel(road)} by train`
          : mode === 'bus'
            ? `~${minutesLabel(Math.round((road * 1.15) / 5) * 5)} by bus`
            : mode === 'ferry'
              ? ''
              : `${t.roads ? '' : '~'}${minutesLabel(road)} ${mode === 'car' ? 'drive' : 'by road'}`;
  return [time, `${t.km.toLocaleString('en-US')} km`].filter(Boolean).join(' · ');
}
