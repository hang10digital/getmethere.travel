/**
 * Road times from OpenStreetMap, through our cached /api/route (api/route.ts). Never Google.
 * Answers are kept for the visit; the CDN keeps them for everyone for 30 days.
 */
import { apiBase } from './affiliate';
import type { LatLng } from './geocode';

const pts = (list: LatLng[]) => list.map((p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`).join(';');
const memory = new Map<string, Promise<unknown>>();

function get<T>(path: string): Promise<T | null> {
  if (!memory.has(path)) {
    const p = fetch(`${apiBase()}${path}`)
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
    memory.set(path, p);
    // A failure isn't kept, so the next try asks again.
    void p.then((v) => {
      if (!v) memory.delete(path);
    });
  }
  return memory.get(path) as Promise<T | null>;
}

export type RoadTable = { seconds: (number | null)[][]; metres: (number | null)[][] };

/** Driving seconds and road metres between every pair of 2 to 12 points, or null when roads aren't available. */
export async function roadTable(points: LatLng[]): Promise<RoadTable | null> {
  if (points.length < 2 || points.length > 12) return null;
  const t = await get<RoadTable>(`/api/route?kind=table&pts=${pts(points)}`);
  return t?.seconds?.length === points.length ? t : null;
}

export type RoadLine = { seconds: number; metres: number; points: [number, number][] };

/** One drive from a to b: its time, length and a point about every 10 km along the road. */
export function roadLine(a: LatLng, b: LatLng): Promise<RoadLine | null> {
  return get<RoadLine>(`/api/route?kind=line&pts=${pts([a, b])}`);
}
