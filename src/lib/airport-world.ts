/**
 * The extra facts every airport page shows (airport-world-*.ts, built by scripts/build-airport-world.py):
 * full name, exact location, elevation, ICAO code, official website, airlines based there and the airport's
 * own photo. The data is big (~4,000 airports, ~200 KB gzip), so it is split by the code's first letter and an
 * airport page loads only its own slice (~25 KB).
 */
import { useEffect, useState } from 'react';

import type { AirportPhoto } from './airport-details-data';

export type AirportWorld = {
  code: string;
  /** "San Diego International Airport". */
  fullName: string;
  lat: number;
  lng: number;
  elevationFt?: number;
  icao?: string;
  site?: string;
  wikidata?: string;
  /** Airlines Wikidata lists as based here, as IATA codes (only airlines we know by name). */
  hubs: string[];
  photo?: AirportPhoto;
};

/** Keep in step with the groups in scripts/build-airport-world.py. Each import() is its own chunk on the web. */
const WORLD_PARTS: [string, () => Promise<{ AIRPORT_WORLD: string }>][] = [
  ['AB', () => import('./airport-world-ab')],
  ['CD', () => import('./airport-world-cd')],
  ['EFG', () => import('./airport-world-efg')],
  ['HIJ', () => import('./airport-world-hij')],
  ['KL', () => import('./airport-world-kl')],
  ['MNO', () => import('./airport-world-mno')],
  ['PQR', () => import('./airport-world-pqr')],
  ['ST', () => import('./airport-world-st')],
  ['UVWXYZ', () => import('./airport-world-uvwxyz')],
];

const tables = new Map<string, Map<string, AirportWorld>>();
const loading = new Map<string, Promise<Map<string, AirportWorld>>>();

function partOf(code: string): string | undefined {
  const c = code.charAt(0).toUpperCase();
  if (!c) return undefined;
  return WORLD_PARTS.find(([letters]) => letters.includes(c))?.[0];
}

function parse(text: string): Map<string, AirportWorld> {
  const out = new Map<string, AirportWorld>();
  for (const line of text.split('\n')) {
    const [code, fullName, lat, lng, elev, icao, site, wikidata, hubs, file, path, credit] = line.split('|');
    if (!code) continue;
    out.set(code, {
      code,
      fullName,
      lat: Number(lat),
      lng: Number(lng),
      elevationFt: elev ? Number(elev) : undefined,
      icao: icao || undefined,
      site: site || undefined,
      wikidata: wikidata || undefined,
      hubs: hubs ? hubs.split(' ') : [],
      photo: file && path ? { file, path, credit: credit || 'Wikimedia Commons' } : undefined,
    });
  }
  return out;
}

/** Loads the slice that holds this code once (empty when the code isn't an airport code). */
export function loadAirportWorld(code: string): Promise<Map<string, AirportWorld>> {
  const part = partOf(code);
  if (!part) return Promise.resolve(new Map());
  const have = tables.get(part);
  if (have) return Promise.resolve(have);
  let p = loading.get(part);
  if (!p) {
    const load = WORLD_PARTS.find(([letters]) => letters === part)![1];
    p = load().then((m) => {
      const t = parse(m.AIRPORT_WORLD);
      tables.set(part, t);
      return t;
    });
    p.catch(() => loading.delete(part));
    loading.set(part, p);
  }
  return p;
}

function cached(code: string): Map<string, AirportWorld> | undefined {
  const part = partOf(code);
  return part ? tables.get(part) : undefined;
}

/** The extra facts for one airport: undefined while loading, null when we have none. */
export function useAirportWorld(code: string): AirportWorld | null | undefined {
  const [got, setGot] = useState<{ code: string; world: AirportWorld | null } | null>(() => {
    const t = cached(code);
    return t ? { code, world: t.get(code) ?? null } : null;
  });
  useEffect(() => {
    let live = true;
    loadAirportWorld(code).then(
      (t) => live && setGot({ code, world: t.get(code) ?? null }),
      () => live && setGot({ code, world: null }),
    );
    return () => {
      live = false;
    };
  }, [code]);
  return got?.code === code ? got.world : undefined;
}
