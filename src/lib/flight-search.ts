/**
 * Every flight on a route and date, from our /api/flight-search (live Ignav fares when the server has
 * a key, else fares found in recent Aviasales searches). We never sell tickets: Book opens Aviasales
 * with our marker, and Airline site opens the airline's own page for that flight.
 */
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';

import { apiBase } from './affiliate';
import { formatDay } from './dates';
import { sameCityAirports } from './geo';

export type SearchLeg = {
  from: string;
  to: string;
  depart: string;
  arrive?: string;
  minutes?: number;
  stops: number;
  via: string[];
  flights: string[];
  aircraft?: string;
};

export type SearchFlight = {
  id: string;
  price: number;
  currency: string;
  airline: string;
  airlineCode: string;
  out: SearchLeg;
  back?: SearchLeg;
  link: string;
  bookId?: string;
};

export type Cabin = 'economy' | 'premium_economy' | 'business' | 'first';
export const CABIN_LABELS: Record<Cabin, string> = { economy: 'Economy', premium_economy: 'Premium economy', business: 'Business', first: 'First' };

export type SearchAnswer = {
  source: 'live' | 'recent';
  /** The party and cabin the prices are for: recent fares are always one adult in economy. */
  adults?: number;
  cabin?: Cabin;
  from: string;
  to: string;
  depart: string;
  return?: string;
  flights: SearchFlight[];
  observedAt?: string;
  error?: string;
};

export type RouteSearch = { from: string; to: string; depart: string; ret?: string; adults?: number; cabin?: Cabin };

const memo = new Map<string, Promise<SearchAnswer>>();

function load(s: RouteSearch): Promise<SearchAnswer> {
  const q = new URLSearchParams({ from: s.from, to: s.to, depart: s.depart });
  if (s.ret) q.set('return', s.ret);
  if (s.adults && s.adults > 1) q.set('adults', String(s.adults));
  if (s.cabin && s.cabin !== 'economy') q.set('cabin', s.cabin);
  const key = q.toString();
  let p = memo.get(key);
  if (!p) {
    p = fetch(`${apiBase()}/api/flight-search?${key}`)
      .then(async (r) => (await r.json().catch(() => ({ error: `status ${r.status}` }))) as SearchAnswer)
      .catch((e) => ({ source: 'recent', from: s.from, to: s.to, depart: s.depart, flights: [], error: (e as Error).message }) as SearchAnswer);
    memo.set(key, p);
    p.then((a) => a.error && !a.flights?.length && memo.delete(key));
  }
  return p;
}

/** Flights for a search, or null before one is asked for. */
export function useFlightSearch(s: RouteSearch | null): { loading: boolean; answer?: SearchAnswer } {
  const key = s ? `${s.from}-${s.to}-${s.depart}-${s.ret ?? ''}-${s.adults ?? 1}-${s.cabin ?? 'economy'}` : '';
  const [got, setGot] = useState<{ key: string; answer: SearchAnswer } | null>(null);
  useEffect(() => {
    if (!s) return;
    let live = true;
    load(s).then((answer) => live && setGot({ key, answer }));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  if (!s) return { loading: false };
  return got?.key === key ? { loading: false, answer: got.answer } : { loading: true };
}

export type Adjusted = { search: RouteSearch; note: string };

const shiftDay = (iso: string, days: number) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

/** What to try when a route and date have no flights: the city's other airports, then dates a little either side. */
function alternatives(s: RouteSearch): Adjusted[] {
  const out: Adjusted[] = [];
  const todayIso = new Date().toISOString().slice(0, 10);
  for (const to of sameCityAirports(s.to).filter((c) => c !== s.to).slice(0, 2)) {
    out.push({ search: { ...s, to }, note: `No flights into ${s.to} on those dates, so this is ${to}, the same city’s other airport.` });
  }
  for (const from of sameCityAirports(s.from).filter((c) => c !== s.from).slice(0, 1)) {
    out.push({ search: { ...s, from }, note: `No flights out of ${s.from} on those dates, so this is ${from}, the same city’s other airport.` });
  }
  for (const d of [1, -1, 2, -2, 3, -3]) {
    const depart = shiftDay(s.depart, d);
    if (depart < todayIso) continue;
    const ret = s.ret ? shiftDay(s.ret, d) : undefined;
    out.push({
      search: { ...s, depart, ret },
      note: `No flights on ${formatDay(s.depart)}${s.ret ? ` to ${formatDay(s.ret)}` : ''}, so these are ${formatDay(depart)}${ret ? ` to ${formatDay(ret)}` : ''}, the closest dates with flights.`,
    });
  }
  return out;
}

/**
 * Like useFlightSearch, but when a search finds no flights it quietly tries the city's other airports
 * and nearby dates, and says what it changed in `adjusted` (whose `search` is the one that was shown).
 */
export function useFlightSearchWithFallback(s: RouteSearch | null): { loading: boolean; answer?: SearchAnswer; adjusted?: Adjusted } {
  const first = useFlightSearch(s);
  const key = s ? `${s.from}-${s.to}-${s.depart}-${s.ret ?? ''}-${s.adults ?? 1}-${s.cabin ?? 'economy'}` : '';
  const [fb, setFb] = useState<{ key: string; answer?: SearchAnswer; adjusted?: Adjusted } | null>(null);
  const needs = !!s && !first.loading && !!first.answer && !first.answer.flights?.length && !first.answer.error?.startsWith('bad');
  useEffect(() => {
    if (!s || !needs) return;
    let live = true;
    (async () => {
      for (const alt of alternatives(s)) {
        const a = await load(alt.search);
        if (!live) return;
        if (a.flights?.length) return setFb({ key, answer: a, adjusted: alt });
      }
      if (live) setFb({ key });
    })();
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, needs]);
  if (!needs) return first;
  if (fb?.key === key) return fb.adjusted ? { loading: false, answer: fb.answer, adjusted: fb.adjusted } : first;
  return { loading: true };
}

type BookingLink = { provider: string; airline: boolean; fare: string; price?: number; url: string };

/**
 * Opens the airline's own page for a flight. On the web a tab opens at once (so pop-up blockers allow
 * it) and is pointed at the airline once we know where; if there's no airline page, it opens `fallback`.
 */
export async function openAirlineSite(bookId: string, fallback: string) {
  const tab = Platform.OS === 'web' && typeof window !== 'undefined' ? window.open('', '_blank') : null;
  let url = fallback;
  try {
    const r = await fetch(`${apiBase()}/api/flight-search?book=${encodeURIComponent(bookId)}`);
    const body = (await r.json()) as { links?: BookingLink[] };
    const links = body.links ?? [];
    url = (links.find((l) => l.airline) ?? links[0])?.url ?? fallback;
  } catch {
    // Keep the fallback.
  }
  if (tab) tab.location.href = url;
  else if (Platform.OS === 'web' && typeof window !== 'undefined') window.open(url, '_blank', 'noopener');
  else WebBrowser.openBrowserAsync(url).catch(() => undefined);
}
