import { useEffect, useState } from 'react';

import { countryByName, flag } from './countries';
import { findAirport } from './flight-times';
import { placeOf } from './geo';
import { airportLatLng, geocode, type LatLng } from './geocode';
import { itemTime, tripPlaces } from './item-types';
import { placeInfo } from './places';
import { tripStops } from './trip-route';
import type { ItineraryItem } from './types';

/**
 * The places a trip is really about: where you stay and what you do, in trip order. Home and
 * connections (Los Angeles, a New York layover) only appear as travel ends, so they drop out.
 */
export function tripDestinations(items: ItineraryItem[]): string[] {
  const ordered = items
    .filter((i) => i.category === 'stay' || i.category === 'activity')
    .sort((a, b) => `${a.day ?? '9999'}${itemTime(a)}`.localeCompare(`${b.day ?? '9999'}${itemTime(b)}`));
  const out: string[] = [];
  for (const i of ordered) {
    const p = i.details.location?.trim();
    if (p && !out.some((o) => o.toLowerCase() === p.toLowerCase())) out.push(p);
  }
  return out.length ? out : tripPlaces(items);
}

/** The ISO code of the country a typed place is in, if we know it. */
export function countryCodeOf(place: string): string | undefined {
  const name = placeOf(place)?.country ?? placeInfo(place).country;
  return name ? countryByName(name)?.code : undefined;
}

/** The countries those places are in, as ISO codes, in trip order. */
export function tripCountries(places: string[]): string[] {
  const codes: string[] = [];
  for (const p of places) {
    const code = countryCodeOf(p);
    if (code && !codes.includes(code)) codes.push(code);
  }
  return codes;
}

/** A stop on the trip's route: home at either end, destinations in between with their nights. */
export type RouteStop = { name: string; code?: string; day?: string; nights: number; home?: boolean };

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * The trip as a short route: where it starts, each destination once in the order you first reach it
 * (with the nights you stay there), and where it ends. Layovers and day-trip returns drop out.
 */
export function tripRoute(items: ItineraryItem[]): RouteStop[] {
  const dated = items
    .filter((i) => i.day)
    .sort((a, b) => `${a.day}${itemTime(a)}`.localeCompare(`${b.day}${itemTime(b)}`));
  const stops: RouteStop[] = [];
  const travel = dated.filter((i) => i.category === 'travel');
  const start = travel[0]?.details.from?.trim();
  const end = travel[travel.length - 1]?.details.to?.trim();
  if (start) stops.push({ name: start, code: countryCodeOf(start), day: travel[0].day!, nights: 0, home: true });
  for (const i of dated) {
    if (i.category !== 'stay' && i.category !== 'activity') continue;
    const name = i.details.location?.trim();
    if (!name) continue;
    let stop = stops.find((s) => !s.home && sameName(s.name, name));
    if (!stop) {
      stop = { name, code: countryCodeOf(name), day: i.day!, nights: 0 };
      stops.push(stop);
    }
    if (i.category === 'stay' && i.details.endDay && i.day) {
      stop.nights += Math.max(0, Math.round((Date.parse(i.details.endDay) - Date.parse(i.day)) / 86400000));
    }
  }
  if (end && stops.length > 1 && !stops.slice(1).some((s) => !s.home && sameName(s.name, end))) {
    stops.push({ name: end, code: countryCodeOf(end), day: travel[travel.length - 1].details.endDay ?? travel[travel.length - 1].day!, nights: 0, home: true });
  }
  return stops;
}

export const flagsOf = (codes: string[]) => codes.map(flag).join(' ');

const toRad = (d: number) => (d * Math.PI) / 180;
function km(a: LatLng, b: LatLng): number {
  const h = Math.sin(toRad(b.lat - a.lat) / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(toRad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** A place's coordinates: a known airport first (no network), then the free geocoder. */
async function where(name: string): Promise<LatLng | null> {
  return airportLatLng(findAirport(name)?.code) ?? geocode(name);
}

/** Straight-line kilometres along the trip's route, stop to stop. Null until worked out, or if it can't be. */
export function useTripDistance(items: ItineraryItem[]): number | null {
  const stops = tripStops(items).map((s) => s.name);
  const sig = stops.join('|');
  const [result, setResult] = useState<{ sig: string; km: number | null } | null>(null);
  useEffect(() => {
    if (stops.length < 2) return;
    let live = true;
    void Promise.all(stops.map((s) => where(s).catch(() => null))).then((points) => {
      let total = 0;
      let legs = 0;
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1];
        const b = points[i];
        if (a && b) {
          total += km(a, b);
          legs++;
        }
      }
      if (live) setResult({ sig, km: legs ? total : null });
    });
    return () => {
      live = false;
    };
    // sig captures the stops.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);
  return result?.sig === sig ? result.km : null;
}

/** Miles where people think in miles (US, UK), otherwise kilometres. */
export function formatDistance(kmTotal: number): { value: string; unit: string } {
  const lang = typeof navigator !== 'undefined' && navigator.language ? navigator.language : 'en-US';
  const miles = /-(US|GB|LR|MM)$/i.test(lang) || lang === 'en';
  const n = miles ? kmTotal * 0.621371 : kmTotal;
  const rounded = n >= 1000 ? Math.round(n / 100) * 100 : Math.round(n / 10) * 10;
  return { value: rounded.toLocaleString('en-US'), unit: miles ? 'miles' : 'km' };
}
