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
import { airportWhere } from './geo';
import type { NewItem } from './store';
import type { FlightLeg } from './types';
import { supabase } from './supabase';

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
  /** When we asked for these prices; a reused answer keeps its own time. */
  checkedAt?: string;
  error?: string;
  /** On error 'slow-down': the account's live-search limits. */
  limit?: { perHour: number; perDay: number };
  /** How this live search was paid for: the plan's monthly allowance, Travel credits, or neither left (error 'allowance-used'). */
  use?: { ok: boolean; via: 'free' | 'credits' | 'admin' | 'none' | 'unchecked'; freeLeft?: number; creditsLeft?: number; allowance: number; credits: number };
};

/** A short line about this month's live searches: running low, paid with credits, or used up (then the prices are older). */
export function searchUseNote(a?: SearchAnswer): string | null {
  const use = a?.use;
  if (!use) return null;
  const credits = use.credits.toLocaleString('en-US');
  if (a?.error === 'allowance-used')
    return `You’ve used this month’s ${use.allowance.toLocaleString('en-US')} live flight searches and don’t have enough Travel credits for another, so these are the latest prices we have. Live searches start again on the 1st.`;
  if (use.via === 'credits') return `Used ${credits} Travel credits for live prices (this month’s ${use.allowance.toLocaleString('en-US')} free searches are used).`;
  if (use.via === 'free' && use.freeLeft !== undefined && use.freeLeft <= 3)
    return use.freeLeft === 0
      ? `That was your last free live search this month. More use ${credits} Travel credits each.`
      : `${use.freeLeft} free live ${use.freeLeft === 1 ? 'search' : 'searches'} left this month.`;
  return null;
}

export type RouteSearch = { from: string; to: string; depart: string; ret?: string; adults?: number; cabin?: Cabin };

const memo = new Map<string, Promise<SearchAnswer>>();

async function load(s: RouteSearch): Promise<SearchAnswer> {
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  const q = new URLSearchParams({ from: s.from, to: s.to, depart: s.depart });
  if (s.ret) q.set('return', s.ret);
  if (s.adults && s.adults > 1) q.set('adults', String(s.adults));
  if (s.cabin && s.cabin !== 'economy') q.set('cabin', s.cabin);
  const key = q.toString();
  let p = memo.get(key);
  if (!p) {
    p = fetch(`${apiBase()}/api/flight-search?${key}`, { headers: session ? { authorization: `Bearer ${session.access_token}` } : {} })
      .then(async (r) => (await r.json().catch(() => ({ error: `status ${r.status}` }))) as SearchAnswer)
      .catch((e) => ({ source: 'recent', from: s.from, to: s.to, depart: s.depart, flights: [], error: (e as Error).message }) as SearchAnswer);
    memo.set(key, p);
    p.then((a) => a.error && !a.flights?.length && memo.delete(key));
  }
  return p;
}

/** Flights for a search, or null before one is asked for. */
export function useFlightSearch(s: RouteSearch | null, who = ''): { loading: boolean; answer?: SearchAnswer } {
  const key = s ? `${s.from}-${s.to}-${s.depart}-${s.ret ?? ''}-${s.adults ?? 1}-${s.cabin ?? 'economy'}-${who}` : '';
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

/** What changed when a search found nothing and a nearby date or airport was shown instead (null when nothing changed). */
export function adjustedNote(asked: RouteSearch, a?: SearchAnswer): string | null {
  if (!a?.flights?.length) return null;
  if (a.to !== asked.to) return `No flights into ${asked.to} on those dates, so this is ${a.to}, the same city’s other airport.`;
  if (a.from !== asked.from) return `No flights out of ${asked.from} on those dates, so this is ${a.from}, the same city’s other airport.`;
  if (a.depart !== asked.depart) {
    return `No flights on ${formatDay(asked.depart)}${asked.ret ? ` to ${formatDay(asked.ret)}` : ''}, so these are ${formatDay(a.depart)}${a.return ? ` to ${formatDay(a.return)}` : ''}, the closest dates with flights.`;
  }
  return null;
}

/** "Checked just now", "Checked 3 h ago": the older of when we asked and when the fares were seen. */
export function checkedLabel(a?: SearchAnswer, now = Date.now()): string | null {
  const times = [a?.checkedAt, a?.observedAt].map((t) => (t ? Date.parse(t) : NaN)).filter((t) => !Number.isNaN(t));
  if (!times.length) return null;
  const mins = Math.max(0, Math.round((now - Math.min(...times)) / 60000));
  if (mins < 2) return 'Checked just now';
  if (mins < 60) return `Checked ${mins} min ago`;
  const h = Math.round(mins / 60);
  return `Checked ${h} h ago`;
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
    const session = supabase ? (await supabase.auth.getSession()).data.session : null;
    const r = await fetch(`${apiBase()}/api/flight-search?book=${encodeURIComponent(bookId)}`, { headers: session ? { authorization: `Bearer ${session.access_token}` } : {} });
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

// ---------- Searched flights as trip plans (Flights → Search and Ask AI) ----------

export const cityOf = (code: string) => airportWhere(code)?.city ?? code;

/** A searched flight as one itinerary item: first take-off to last landing, with each connection as a leg. */
export function legItem(leg: SearchLeg, airline: string): NewItem {
  const stops = [leg.from, ...leg.via, leg.to];
  const legs: FlightLeg[] | undefined =
    leg.flights.length > 1
      ? leg.flights.map((flightNumber, i) => ({
          fromCode: stops[i],
          toCode: stops[i + 1],
          airline,
          flightNumber,
          ...(i === 0 ? { day: leg.depart.slice(0, 10), time: leg.depart.slice(11, 16) } : {}),
          ...(i === leg.flights.length - 1 && leg.arrive ? { endDay: leg.arrive.slice(0, 10), endTime: leg.arrive.slice(11, 16) } : {}),
        }))
      : undefined;
  return {
    category: 'travel',
    subtype: 'flight',
    title: `Fly ${cityOf(leg.from)} to ${cityOf(leg.to)}`,
    day: leg.depart.slice(0, 10),
    time: leg.depart.slice(11, 16),
    details: {
      from: cityOf(leg.from),
      to: cityOf(leg.to),
      fromCode: leg.from,
      toCode: leg.to,
      airline: airline || undefined,
      flightNumber: leg.flights.join(', ') || undefined,
      ...(leg.arrive ? { endDay: leg.arrive.slice(0, 10), endTime: leg.arrive.slice(11, 16) } : {}),
      ...(legs ? { legs } : {}),
    },
  };
}

export function tripDates(f: SearchFlight, oneLeg?: boolean) {
  const last = !oneLeg && f.back ? f.back : f.out;
  return { start: f.out.depart.slice(0, 10), end: (last.arrive ?? last.depart).slice(0, 10) };
}

/** "Atlanta, Jan 4–11", "Atlanta, Jan 30–Feb 6" or, one way, "Atlanta, Jan 4". */
export function tripTitle(f: SearchFlight, oneLeg?: boolean) {
  const { start, end } = tripDates(f, oneLeg);
  const md = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  const when = !oneLeg && f.back && end !== start ? (start.slice(0, 7) === end.slice(0, 7) ? `${md(start)}–${Number(end.slice(8))}` : `${md(start)}–${md(end)}`) : md(start);
  return `${cityOf(f.out.to)}, ${when}`;
}
