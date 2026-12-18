/**
 * Where a route's cities are, and roughly how long it takes between them, for route maps and the route builder.
 * Coordinates come from the free geocoder (geocode.ts, cached), else the city's airport from the built-in table.
 * Drives come from OpenStreetMap roads (/api/route via roads.ts), else a straight-line guess; flights are a
 * guess from the distance (about 800 km/h plus 40 minutes for take-off and landing). Never Google.
 */
import { airportCoords } from './airport-coords';
import { geocodeCity, metresBetween, type LatLng } from './geocode';
import { placeOf } from './geo';
import { roadTable } from './roads';
import type { RouteMode } from './route-facts';
import './geo-now';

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
