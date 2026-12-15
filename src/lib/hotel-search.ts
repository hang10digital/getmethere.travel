/**
 * Hotels in a place with live prices, from our /api/hotel-search (Stay22's Direct Travel API, when the
 * server has STAY22_API_KEY). We never take bookings: each hotel opens the booking site through Stay22
 * with our ID, so Stay22 and the site are the merchant and we earn a commission.
 */
import { useEffect, useMemo, useRef, useState } from 'react';

import { apiBase } from './affiliate';
import { upcomingTrips } from './home';
import { samePlace } from './trip-check';
import { tripStops } from './trip-route';
import { selectCurrentUser, selectMyTrips, useStore } from './store';
import type { ItineraryItem, Trip } from './types';

export type HotelOffer = { supplier: string; total: number; link: string };
export type HotelResult = {
  id: string;
  name: string;
  url: string;
  photo?: string;
  address?: string;
  lat?: number;
  lng?: number;
  stars?: number;
  rating?: number;
  reviews?: number;
  freeCancellation?: boolean;
  total?: number;
  nightly?: number;
  offers: HotelOffer[];
};
export type HotelAnswer = {
  /** False until the server has a Stay22 API key: then the page shows Stay22's price map instead. */
  configured: boolean;
  where: string;
  checkin?: string;
  checkout?: string;
  nights?: number;
  currency: string;
  hotels: HotelResult[];
  total?: number;
  error?: string;
};
export type StaySearch = { where: string; checkin: string; checkout: string; adults: number };

const memo = new Map<string, Promise<HotelAnswer>>();

function load(s: StaySearch): Promise<HotelAnswer> {
  const q = new URLSearchParams({ where: s.where, checkin: s.checkin, checkout: s.checkout, adults: String(s.adults) });
  const key = q.toString();
  let p = memo.get(key);
  if (!p) {
    p = fetch(`${apiBase()}/api/hotel-search?${key}`)
      .then(async (r) => (await r.json().catch(() => ({ configured: false, error: `status ${r.status}` }))) as HotelAnswer)
      .then((a) => ({ ...a, hotels: a.hotels ?? [], currency: a.currency ?? 'USD', where: a.where ?? s.where }))
      .catch((e) => ({ configured: false, where: s.where, currency: 'USD', hotels: [], error: (e as Error).message }) as HotelAnswer);
    memo.set(key, p);
    p.then((a) => a.error && !a.hotels.length && memo.delete(key));
  }
  return p;
}

/** Hotels for a search, or nothing before one is asked for. */
export function useHotelSearch(s: StaySearch | null): { loading: boolean; answer?: HotelAnswer } {
  const key = s ? `${s.where}|${s.checkin}|${s.checkout}|${s.adults}` : '';
  const [got, setGot] = useState<{ key: string; answer: HotelAnswer } | null>(null);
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

/** "San Diego (SAN)" → "San Diego": a hotel search is about the town, not the airport code. */
export const placeText = (v: string) => v.replace(/\s*\([A-Za-z]{3}\)\s*$/, '').trim();

/** The traveller's home city from their profile ("San Diego, California"), or empty. Never a place to suggest hotels. */
export function useHomeCity(): string {
  const user = useStore(selectCurrentUser);
  return user?.homeCity?.trim() ?? '';
}

/**
 * Where the next upcoming trip needs a hotel: the first town on the soonest trip that isn't home, preferring one
 * with no stay booked yet. Falls back to the trip's destination. Empty when there's no such trip.
 */
export function nextTripInfo(trips: Trip[], items: ItineraryItem[], home: string, today = new Date().toISOString().slice(0, 10)): { city: string; start: string | null } | null {
  const away = (name?: string) => !!name?.trim() && !(home && samePlace(placeText(name), townOf(home)));
  for (const trip of upcomingTrips(trips, today)) {
    const mine = items.filter((i) => i.tripId === trip.id);
    const stops = tripStops(mine).filter((s) => away(placeText(s.name)));
    const hasStay = (name: string) => mine.some((i) => i.category === 'stay' && samePlace(i.details.location ?? i.title, name));
    const stop = stops.find((s) => !hasStay(s.name)) ?? stops[0];
    if (stop) return { city: placeText(stop.name), start: trip.startDate };
    if (away(trip.destination)) return { city: placeText(trip.destination!), start: trip.startDate };
  }
  return null;
}

export const nextTripCity = (...a: Parameters<typeof nextTripInfo>) => nextTripInfo(...a)?.city ?? '';

/** The town of the next trip that needs a hotel (see nextTripCity), or empty. */
export function useNextTrip() {
  const home = useHomeCity();
  const trips = useStore(selectMyTrips);
  const items = useStore((s) => s.items);
  return useMemo(() => nextTripInfo(trips, items, home), [trips, items, home]);
}

export const useNextTripCity = (): string => useNextTrip()?.city ?? '';

/** Just the town of the home city: "San Diego". */
export const townOf = (city: string) => city.split(',')[0].trim();

/**
 * A Where field that starts on the link's ?where=, else the next trip's city (never home). Trips can load
 * a moment after the page, so it fills in then, unless they've already typed or cleared the field.
 */
export function useWhereField(param?: string): [string, (v: string) => void] {
  const home = useNextTripCity();
  const [where, setWhere] = useState(param ?? home);
  const touched = useRef(param !== undefined || !!home);
  useEffect(() => {
    if (!touched.current && home) {
      touched.current = true;
      setWhere(home);
    }
  }, [home]);
  const set = (v: string) => {
    touched.current = true;
    setWhere(v);
  };
  return [where, set];
}
