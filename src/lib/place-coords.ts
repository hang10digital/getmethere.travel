import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import type { LatLng } from './geocode';

/**
 * Where places are, and which neighbourhood they're in, from OpenStreetMap's free search (Nominatim).
 * Used for the hotels map and to keep a typical day's stops near each other.
 *
 * Nominatim asks for at most one request a second, so lookups queue up and run one at a time. Answers
 * are kept in the browser, so each place is only looked up once per browser.
 */
/** `areas`: every named area the place is in, smallest first (neighbourhood, suburb, district…). */
export type Located = { at: LatLng; area?: string; areas?: string[]; /** OpenStreetMap opening_hours, when tagged. */ hours?: string };

// v3: answers also keep opening hours (extratags).
const KEY = 'getmethere-place-coords-v3';
const memory: Record<string, Located | null> = (() => {
  if (Platform.OS !== 'web' || typeof localStorage === 'undefined') return {};
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
})();

function save() {
  if (Platform.OS !== 'web' || typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(KEY, JSON.stringify(memory));
  } catch {
    // storage full: keep it in memory
  }
}

type Address = Record<string, string | undefined>;
/** The neighbourhood people would name, most specific first that's still a real area. */
const areaOf = (a: Address | undefined) => a?.suburb ?? a?.quarter ?? a?.neighbourhood ?? a?.city_district ?? a?.borough ?? a?.town;
const areasOf = (a: Address | undefined) =>
  [...new Set([a?.neighbourhood, a?.quarter, a?.suburb, a?.city_district, a?.borough, a?.town].filter((x): x is string => !!x))];

const listeners = new Set<() => void>();
const queue: string[] = [];
const asked = new Set<string>();
let running = false;

async function run() {
  if (running) return;
  running = true;
  while (queue.length) {
    const query = queue.shift()!;
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&addressdetails=1&extratags=1&q=${encodeURIComponent(query)}`);
      if (res.ok) {
        const hit = ((await res.json()) as { lat: string; lon: string; address?: Address; extratags?: Record<string, string> }[])[0];
        memory[query] = hit ? { at: { lat: Number(hit.lat), lng: Number(hit.lon) }, area: areaOf(hit.address), areas: areasOf(hit.address), ...(hit.extratags?.opening_hours ? { hours: hit.extratags.opening_hours } : {}) } : null;
        save();
        listeners.forEach((l) => l());
      }
    } catch {
      // offline or blocked: try again next visit
    }
    await new Promise((r) => setTimeout(r, 1100));
  }
  running = false;
}

/** The search text for a place: "Park Hyatt Tokyo, Tokyo". */
export const coordsQuery = (name: string, town: string) => (name.toLowerCase().includes(town.toLowerCase()) ? name : `${name}, ${town}`);

/**
 * Where each place is, by your own key, looked up in the order given (put the ones that matter first).
 * Missing until found; null when OpenStreetMap doesn't know it.
 */
export function usePlaceCoords(places: { key: string; name: string; town: string }[], enabled = true): Record<string, Located | null | undefined> {
  const [, bump] = useState(0);
  const sig = places.map((p) => p.key).join('|');
  useEffect(() => {
    if (!enabled || Platform.OS !== 'web') return;
    const listener = () => bump((n) => n + 1);
    listeners.add(listener);
    for (const p of places) {
      const q = coordsQuery(p.name, p.town);
      if (q in memory || asked.has(q)) continue;
      asked.add(q);
      queue.push(q);
    }
    void run();
    return () => {
      listeners.delete(listener);
    };
    // The signature covers the list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, enabled]);
  const out: Record<string, Located | null | undefined> = {};
  for (const p of places) out[p.key] = memory[coordsQuery(p.name, p.town)];
  return out;
}
