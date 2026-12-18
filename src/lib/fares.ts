/**
 * Real fares from our /api/fares (Aviasales Data API through Travelpayouts). Prices are the lowest
 * found in travellers' searches over the last few days, so they are recent but not live: the card says
 * "found recently" and the link opens a fresh search on Aviasales.
 */
import { useEffect, useState } from 'react';

import { apiBase } from './affiliate';
import type { FlightDeal } from './deals';
import { resolvePlace, sameCityAirports } from './geo';
import './geo-now';

type Fare = Omit<FlightDeal, 'cabin' | 'live'> & { countryCode: string; airlineCode: string; link: string };
type Answer = { origin?: string; originCity?: string; fares?: Fare[]; error?: string };

export type LiveFares = {
  /** Still loading. */
  loading: boolean;
  /** False when the server has no Travelpayouts token yet, so the app shows sample deals instead. */
  available: boolean;
  /** The airport or city code the fares leave from. */
  origin?: string;
  originCity?: string;
  deals: FlightDeal[];
};

const memo = new Map<string, Promise<Answer>>();

function load(origin: string): Promise<Answer> {
  let p = memo.get(origin);
  if (!p) {
    p = fetch(`${apiBase()}/api/fares${origin ? `?origin=${origin}` : ''}`)
      .then(async (r) => ((await r.json().catch(() => ({ error: `status ${r.status}` }))) as Answer))
      .catch((e) => ({ error: (e as Error).message }));
    memo.set(origin, p);
    p.then((a) => a.error && memo.delete(origin));
  }
  return p;
}

/** The airport code to search from, for an airport or a city; undefined for a state, country or nothing. */
export function originCode(text?: string): string | undefined {
  const place = text?.trim() ? resolvePlace(text) : undefined;
  if (!place || (place.kind !== 'airport' && place.kind !== 'city')) return;
  // A city with several airports searches its biggest one (London → LHR, New York → JFK).
  const codes = place.keys.filter((k) => k.startsWith('a:')).map((k) => k.slice(2));
  return place.kind === 'airport' ? codes[0] : sameCityAirports(codes[0] ?? '')[0] ?? codes[0];
}

/** Fares from `origin` (an IATA code), or from the visitor's nearest airport when it's empty. */
export function useLiveFares(origin = ''): LiveFares {
  const [got, setGot] = useState<{ for: string; fares: LiveFares } | null>(null);
  useEffect(() => {
    let live = true;
    load(origin).then((a) => {
      if (!live) return;
      const deals: FlightDeal[] = (a.fares ?? []).map((f) => ({ ...f, cabin: 'Economy', live: true }));
      setGot({ for: origin, fares: { loading: false, available: !a.error || a.error === 'no-origin', origin: a.origin, originCity: a.originCity, deals } });
    });
    return () => {
      live = false;
    };
  }, [origin]);
  if (got?.for === origin) return got.fares;
  // While a new origin loads, keep showing the last answer's availability so the page doesn't flash samples.
  return { loading: true, available: got?.fares.available ?? true, deals: [] };
}

/** Fares from several airports at once (each answer is cached), for pages that mix origins. */
export async function loadFareDeals(origins: string[]): Promise<{ available: boolean; deals: FlightDeal[] }> {
  const answers = await Promise.all(origins.map((o) => load(o)));
  const deals = answers.flatMap((a) => (a.fares ?? []).map((f): FlightDeal => ({ ...f, cabin: 'Economy', live: true })));
  return { available: answers.some((a) => !a.error || a.error === 'no-origin'), deals };
}
