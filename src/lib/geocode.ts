import { Platform } from 'react-native';

import { openMeteoHits, wikidataHits, type CityHit } from './city-pick';

/**
 * Turns place names from itinerary items ("Tokyo", "LAX", "Shibuya, Tokyo") into map coordinates.
 *
 * Airport codes come from a small built-in table. Everything else goes to Open-Meteo's free geocoding
 * API (no key). Results are cached in the browser. When the app gets a Google Maps key, swap
 * `lookup` for the Places API and nothing else needs to change.
 */
export type LatLng = { lat: number; lng: number };

// Busy airports by IATA code. Approximate coordinates are plenty for a trip map.
const AIRPORTS: Record<string, LatLng> = {
  AKL: { lat: -37.008, lng: 174.785 }, AMS: { lat: 52.31, lng: 4.768 }, ATL: { lat: 33.64, lng: -84.427 },
  BCN: { lat: 41.297, lng: 2.078 }, BKK: { lat: 13.69, lng: 100.75 }, BNE: { lat: -27.384, lng: 153.117 },
  BOS: { lat: 42.366, lng: -71.01 }, CDG: { lat: 49.01, lng: 2.548 }, CPH: { lat: 55.618, lng: 12.656 },
  DEN: { lat: 39.856, lng: -104.674 }, DFW: { lat: 32.9, lng: -97.04 }, DOH: { lat: 25.273, lng: 51.608 },
  DUB: { lat: 53.421, lng: -6.27 }, DXB: { lat: 25.253, lng: 55.365 }, EWR: { lat: 40.69, lng: -74.174 },
  FCO: { lat: 41.8, lng: 12.239 }, FRA: { lat: 50.038, lng: 8.562 }, GRU: { lat: -23.435, lng: -46.473 },
  HKG: { lat: 22.308, lng: 113.918 }, HND: { lat: 35.549, lng: 139.78 }, HNL: { lat: 21.318, lng: -157.922 },
  IAD: { lat: 38.953, lng: -77.456 }, ICN: { lat: 37.46, lng: 126.44 }, IST: { lat: 41.275, lng: 28.752 },
  JFK: { lat: 40.641, lng: -73.778 }, KEF: { lat: 63.985, lng: -22.606 }, KIX: { lat: 34.434, lng: 135.244 },
  LAS: { lat: 36.084, lng: -115.154 }, LAX: { lat: 33.942, lng: -118.408 }, LGW: { lat: 51.153, lng: -0.182 },
  LHR: { lat: 51.47, lng: -0.454 }, LIS: { lat: 38.774, lng: -9.134 }, MAD: { lat: 40.494, lng: -3.567 },
  MEL: { lat: -37.67, lng: 144.843 }, MEX: { lat: 19.436, lng: -99.072 }, MIA: { lat: 25.796, lng: -80.287 },
  MUC: { lat: 48.354, lng: 11.786 }, MXP: { lat: 45.63, lng: 8.723 }, NRT: { lat: 35.772, lng: 140.393 },
  OPO: { lat: 41.248, lng: -8.681 }, ORD: { lat: 41.978, lng: -87.905 }, PDX: { lat: 45.589, lng: -122.597 },
  PEK: { lat: 40.08, lng: 116.584 }, PVG: { lat: 31.144, lng: 121.808 }, SAN: { lat: 32.734, lng: -117.19 },
  SEA: { lat: 47.45, lng: -122.309 }, SFO: { lat: 37.621, lng: -122.379 }, SIN: { lat: 1.364, lng: 103.991 },
  SJC: { lat: 37.363, lng: -121.929 }, SYD: { lat: -33.94, lng: 151.175 }, TPE: { lat: 25.078, lng: 121.233 },
  YVR: { lat: 49.194, lng: -123.184 }, YYZ: { lat: 43.678, lng: -79.625 }, ZRH: { lat: 47.458, lng: 8.556 },
};

const KEY = 'getmethere-geocode-v1';
const cache: Record<string, LatLng | null> = (() => {
  if (Platform.OS !== 'web' || typeof localStorage === 'undefined') return {};
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
})();

function remember(name: string, value: LatLng | null) {
  cache[name] = value;
  if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(KEY, JSON.stringify(cache));
    } catch {
      // storage full: keep it in memory
    }
  }
}

async function lookup(query: string): Promise<LatLng | null> {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Geocoding failed (${res.status})`);
  const data = (await res.json()) as { results?: { latitude: number; longitude: number }[] };
  const hit = data.results?.[0];
  return hit ? { lat: hit.latitude, lng: hit.longitude } : null;
}

const GENERIC = /\s+(bay|island|islands|national park|old town|valley|province|region|coast|beach)$/i;

/**
 * Coordinates for a city (route maps, the route builder): the best match by that name in that country, never
 * a country's middle (geocode("Ha Long Bay, Vietnam") would fall back to "Vietnam"). "Ha Long Bay" also tries
 * "Ha Long". Null when nothing matches.
 */
export async function geocodeCity(name: string, country?: string): Promise<LatLng | null> {
  const key = `city:${name.trim()}|${country ?? ''}`;
  if (!name.trim()) return null;
  if (key in cache) return cache[key];
  const want = country?.trim().toLowerCase();
  const names = [...new Set([name.trim(), name.trim().replace(GENERIC, '')])].filter(Boolean);
  try {
    for (const q of names) {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=10&language=en&format=json`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Geocoding failed (${res.status})`);
      const data = (await res.json()) as { results?: { latitude: number; longitude: number; country?: string }[] };
      const list = data.results ?? [];
      const hit = want ? list.find((r) => r.country?.toLowerCase() === want) : list[0];
      if (hit) {
        const at = { lat: hit.latitude, lng: hit.longitude };
        remember(key, at);
        return at;
      }
    }
    remember(key, null);
  } catch {
    // network trouble: don't cache, try again next time
  }
  return null;
}

const HITS_KEY = 'getmethere-city-hits-v1';
const hitsCache: Record<string, CityHit[]> = (() => {
  if (Platform.OS !== 'web' || typeof localStorage === 'undefined') return {};
  try {
    return JSON.parse(localStorage.getItem(HITS_KEY) ?? '{}');
  } catch {
    return {};
  }
})();
const hitsLive = new Map<string, Promise<CityHit[]>>();

/**
 * Every town by that name (in that country, when given), best known first, for picking the one that fits a route
 * (city-pick.ts). Open-Meteo, or with `wiki` Wikidata's search, which knows short names ("Carmel"). Cached in
 * the browser; network trouble isn't cached.
 */
export function cityHits(name: string, country?: string, wiki = false): Promise<CityHit[]> {
  const n = name.trim();
  if (!n) return Promise.resolve([]);
  const key = `${wiki ? 'wd' : 'om'}:${n.toLowerCase()}|${(country ?? '').trim().toLowerCase()}`;
  if (key in hitsCache) return Promise.resolve(hitsCache[key]);
  const live = hitsLive.get(key);
  if (live) return live;
  const run = (async () => {
    const names = wiki ? [n] : [...new Set([n, n.replace(GENERIC, '')])].filter(Boolean);
    let out: CityHit[] = [];
    for (const q of names) {
      out = wiki ? await wikidataHits(q, country) : await openMeteoHits(q, country);
      if (out.length) break;
    }
    hitsCache[key] = out.map(({ lat, lng, country, population, label }) => ({ lat, lng, country, population, label }));
    if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(HITS_KEY, JSON.stringify(hitsCache));
      } catch {
        // storage full: keep it in memory
      }
    }
    return hitsCache[key];
  })().finally(() => hitsLive.delete(key));
  hitsLive.set(key, run);
  return run;
}

/** Coordinates for a place name, or null if it can't be found. */
export async function geocode(name: string): Promise<LatLng | null> {
  const key = name.trim();
  if (!key) return null;
  const code = key.toUpperCase();
  if (/^[A-Z]{3}$/.test(key) && AIRPORTS[code]) return AIRPORTS[code];
  if (key in cache) return cache[key];
  // "Shibuya, Tokyo" → try it whole, then each part, most specific first (the free geocoder only knows place names).
  const parts = key.split(',').map((p) => p.trim()).filter(Boolean);
  const tries = [...new Set([key, ...parts])];
  try {
    for (const q of tries) {
      const hit = await lookup(q);
      if (hit) {
        remember(key, hit);
        return hit;
      }
    }
    remember(key, null);
  } catch {
    // network trouble: don't cache, try again next time
  }
  return null;
}

/** Built-in coordinates for a busy airport, without any network call. */
export const airportLatLng = (code: string | undefined): LatLng | null => (code ? (AIRPORTS[code.toUpperCase()] ?? null) : null);

/** Straight-line distance between two points, in metres. */
export function metresBetween(a: LatLng, b: LatLng): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}
