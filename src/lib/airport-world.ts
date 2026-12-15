/**
 * The extra facts every airport page shows (airport-world-data.ts, built by scripts/build-airport-world.py):
 * full name, exact location, elevation, ICAO code, official website, airlines based there and the airport's
 * own photo. The file is big (~4,000 airports), so it is loaded only when an airport page opens.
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

let table: Map<string, AirportWorld> | null = null;
let loading: Promise<Map<string, AirportWorld>> | null = null;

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

/** Loads the table once (its own chunk on the web). */
export function loadAirportWorld(): Promise<Map<string, AirportWorld>> {
  if (table) return Promise.resolve(table);
  loading ??= import('./airport-world-data').then((m) => (table = parse(m.AIRPORT_WORLD)));
  return loading;
}

/** The extra facts for one airport: undefined while loading, null when we have none. */
export function useAirportWorld(code: string): AirportWorld | null | undefined {
  const [got, setGot] = useState<{ code: string; world: AirportWorld | null } | null>(() => (table ? { code, world: table.get(code) ?? null } : null));
  useEffect(() => {
    let live = true;
    loadAirportWorld().then(
      (t) => live && setGot({ code, world: t.get(code) ?? null }),
      () => live && setGot({ code, world: null }),
    );
    return () => {
      live = false;
    };
  }, [code]);
  return got?.code === code ? got.world : undefined;
}
