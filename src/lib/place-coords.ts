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

// v3: answers also keep opening hours (extratags). v4: searched inside a box around the town (v3 kept
// far-away wrong answers, so they're dropped).
const KEY = 'getmethere-place-coords-v4';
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
type Job = { query: string; name: string; town: string };
const queue: Job[] = [];
const asked = new Set<string>();
let running = false;

type Hit = { lat: string; lon: string; address?: Address; extratags?: Record<string, string> };
const located = (hit: Hit): Located => ({
  at: { lat: Number(hit.lat), lng: Number(hit.lon) },
  area: areaOf(hit.address),
  areas: areasOf(hit.address),
  ...(hit.extratags?.opening_hours ? { hours: hit.extratags.opening_hours } : {}),
});

async function search(params: string): Promise<Hit | null | undefined> {
  const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&addressdetails=1&extratags=1&${params}`);
  if (!res.ok) return undefined;
  return ((await res.json()) as Hit[])[0] ?? null;
}
const pause = () => new Promise((r) => setTimeout(r, 1100));

/**
 * The town's own middle, looked up once. A place is then only searched for inside a box around it, so a
 * name OpenStreetMap doesn't know can't land on a same-named street on another continent ("Al's #1,
 * Chicago" found a "Chicago" street in São Paulo, December 2026).
 */
async function townAt(town: string): Promise<LatLng | null | undefined> {
  const key = `town:${town}`;
  if (key in memory) return memory[key]?.at ?? null;
  const hit = await search(`q=${encodeURIComponent(town)}`);
  await pause();
  if (hit === undefined) return undefined;
  memory[key] = hit ? located(hit) : null;
  save();
  return memory[key]?.at ?? null;
}

/** Half the box around a town, in degrees of latitude (about 45 km): big metros and their suburbs fit. */
const BOX = 0.4;

async function find(job: Job): Promise<Hit | null | undefined> {
  if (!job.town) return search(`q=${encodeURIComponent(job.query)}`);
  const middle = await townAt(job.town);
  if (middle === undefined) return undefined;
  // Town unknown: nothing to keep the search near, so leave the place off the map rather than guess.
  if (!middle) return null;
  const dLng = BOX / Math.max(0.2, Math.cos((middle.lat * Math.PI) / 180));
  const box = [middle.lng - dLng, middle.lat + BOX, middle.lng + dLng, middle.lat - BOX].map((n) => n.toFixed(4)).join(',');
  // The name alone: with the town's name in the text, the box's own streets called "Chicago" would win.
  const name = job.name.toLowerCase() === job.town.toLowerCase() ? job.query : job.name;
  return search(`q=${encodeURIComponent(name)}&viewbox=${box}&bounded=1`);
}

async function run() {
  if (running) return;
  running = true;
  while (queue.length) {
    const job = queue.shift()!;
    try {
      const hit = await find(job);
      if (hit !== undefined) {
        memory[job.query] = hit ? located(hit) : null;
        save();
        listeners.forEach((l) => l());
      }
    } catch {
      // offline or blocked: try again next visit
    }
    await pause();
  }
  running = false;
}

/** The search text for a place: "Park Hyatt Tokyo, Tokyo". Also its key in the saved answers. */
export const coordsQuery = (name: string, town: string) => (!town || name.toLowerCase().includes(town.toLowerCase()) ? name : `${name}, ${town}`);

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
      queue.push({ query: q, name: p.name, town: p.town.trim() });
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
