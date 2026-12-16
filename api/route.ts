/**
 * GET /api/route?kind=table&pts=lat,lng;lat,lng;…   (2 to 12 points)
 *   → { seconds: number[][], metres: number[][] }: driving time and road distance between every pair.
 * GET /api/route?kind=line&pts=lat,lng;lat,lng       (from, to)
 *   → { seconds, metres, points: [lat, lng][] }: one drive, with a point about every 10 km along the road
 *     (for finding stops along the way).
 *
 * Roads come from OpenStreetMap through the free OSRM servers run by FOSSGIS (routing.openstreetmap.de):
 * no key, no per-call cost, and nothing from Google. Answers are cached on Vercel's CDN for 30 days (roads
 * barely change, and coordinates are rounded so the same places share one answer), so each pair of places
 * is asked about once. The public server is fair-use only: before launch, point OSRM_BASE at our own OSRM
 * (or a paid OSRM-compatible host) and nothing else changes. When it fails, the app falls back to
 * straight-line estimates, so nothing breaks.
 */
import { json } from './_travelpayouts';

const BASE = process.env.OSRM_BASE || 'https://routing.openstreetmap.de/routed-car';
const DAY = 24 * 3600;

type Pt = [number, number];

function parsePoints(raw: string | null, min: number, max: number): Pt[] | null {
  if (!raw) return null;
  const pts = raw.split(';').map((p) => p.split(',').map(Number) as Pt);
  if (pts.length < min || pts.length > max) return null;
  for (const [lat, lng] of pts) if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  // ~10 m is plenty, and lets nearby asks share a cached answer.
  return pts.map(([lat, lng]) => [Math.round(lat * 1e4) / 1e4, Math.round(lng * 1e4) / 1e4]);
}

const coords = (pts: Pt[]) => pts.map(([lat, lng]) => `${lng},${lat}`).join(';');

async function osrm(path: string): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetch(`${BASE}/${path}`, {
      headers: { 'user-agent': 'getmethere.travel trip planner (route and day order)' },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const body = (await res.json()) as Record<string, unknown>;
    return body.code === 'Ok' ? body : null;
  } catch {
    return null;
  }
}

/** Metres between two points as the crow flies. */
function metres(a: Pt, b: Pt): number {
  const rad = Math.PI / 180;
  const dLat = (b[0] - a[0]) * rad;
  const dLng = (b[1] - a[1]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

/** A point about every `step` metres along a line (its first and last always kept). */
function sample(line: Pt[], step = 10000): Pt[] {
  if (line.length < 2) return line;
  const out: Pt[] = [line[0]];
  let since = 0;
  for (let i = 1; i < line.length; i++) {
    since += metres(line[i - 1], line[i]);
    if (since >= step) {
      out.push(line[i]);
      since = 0;
    }
  }
  const last = line[line.length - 1];
  if (out[out.length - 1] !== last) out.push(last);
  // Keep answers small on very long drives.
  const every = Math.ceil(out.length / 200);
  return out
    .filter((_, i) => i % every === 0 || i === out.length - 1)
    .map(([lat, lng]) => [Math.round(lat * 1e4) / 1e4, Math.round(lng * 1e4) / 1e4]);
}

/** Driving seconds and road metres from a to b (for Ask AI's drive_time), or null when OSRM can't route it. */
export async function driveBetween(a: Pt, b: Pt): Promise<{ seconds: number; metres: number } | null> {
  const body = await osrm(`route/v1/driving/${coords([a, b])}?overview=false`);
  const route = (body?.routes as { duration: number; distance: number }[] | undefined)?.[0];
  return route ? { seconds: Math.round(route.duration), metres: Math.round(route.distance) } : null;
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const kind = url.searchParams.get('kind');
  if (kind === 'table') {
    const pts = parsePoints(url.searchParams.get('pts'), 2, 12);
    if (!pts) return json({ error: 'bad points' }, 0, 400);
    const body = await osrm(`table/v1/driving/${coords(pts)}?annotations=duration,distance`);
    if (!body) return json({ error: 'unavailable' }, 120, 502);
    const round = (m: unknown) => ((m as (number | null)[][]) ?? []).map((row) => row.map((x) => (x == null ? null : Math.round(x))));
    return json({ seconds: round(body.durations), metres: round(body.distances) }, 30 * DAY);
  }
  if (kind === 'line') {
    const pts = parsePoints(url.searchParams.get('pts'), 2, 2);
    if (!pts) return json({ error: 'bad points' }, 0, 400);
    const body = await osrm(`route/v1/driving/${coords(pts)}?overview=full&geometries=geojson`);
    const route = (body?.routes as { duration: number; distance: number; geometry: { coordinates: [number, number][] } }[] | undefined)?.[0];
    if (!route) return json({ error: 'unavailable' }, 120, 502);
    const line: Pt[] = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
    return json({ seconds: Math.round(route.duration), metres: Math.round(route.distance), points: sample(line) }, 30 * DAY);
  }
  return json({ error: 'kind must be table or line' }, 0, 400);
}
