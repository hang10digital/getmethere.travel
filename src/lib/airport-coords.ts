import { AIRPORT_COORDS } from './airport-coords-data';

/**
 * Airport coordinates and great-circle distances, from a built-in table. Pure (no React Native), so the
 * API functions can use it: travel-stats.ts pulls in the app's preferences and storage, which crash there.
 */

let coords: Map<string, [number, number]> | null = null;

export function airportCoords(code: string | undefined): [number, number] | null {
  if (!code) return null;
  if (!coords) {
    coords = new Map();
    for (const line of AIRPORT_COORDS.split('\n')) {
      const [c, lat, lng] = line.split(' ');
      coords.set(c, [Number(lat), Number(lng)]);
    }
  }
  return coords.get(code.toUpperCase()) ?? null;
}

const toRad = (d: number) => (d * Math.PI) / 180;
/** Great-circle kilometres between two airports, or null when either is unknown. */
export function kmBetweenAirports(a: string | undefined, b: string | undefined): number | null {
  const p = airportCoords(a);
  const q = airportCoords(b);
  if (!p || !q) return null;
  const h = Math.sin(toRad(q[0] - p[0]) / 2) ** 2 + Math.cos(toRad(p[0])) * Math.cos(toRad(q[0])) * Math.sin(toRad(q[1] - p[1]) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
