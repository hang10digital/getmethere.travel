/**
 * Hearts on places, hotels and lounges (trips have their own, in trip_likes). A heart keeps the thing on
 * your Saved page without putting it in a trip. Who hearted what is private; the totals are public.
 */
import type { Category } from './types';

export type HeartKind = 'place' | 'lounge';

/** Something you've hearted, with enough to list it on the Saved page. */
export type Heart = {
  kind: HeartKind;
  /** Place: "<city key>/<slug>" (placeKeyOf). Lounge: its id. */
  key: string;
  name: string;
  /** Places only: 'stay' is a hotel, 'activity' a thing to do. */
  category?: Category;
  subtype?: string;
  location?: string;
  photoUrl?: string;
  createdAt: string;
};

/** What a heart button needs to know about its thing (the rest is filled in when it's hearted). */
export type Heartable = Omit<Heart, 'createdAt'>;

/** The numbers shown on a place or lounge. */
export type ThingStats = {
  hearts: number;
  /** Trips that include it, private ones counted (never named). */
  trips: number;
  /** Average traveller rating, 1 to 5, when anyone has rated it. */
  rating?: number;
  ratings: number;
};

export const thingId = (kind: HeartKind, key: string) => `${kind}:${key}`;

/** "♥ 12 · In 8 trips · ★ 4.6 (5)", leaving out what's zero. */
export function statsLine(s: ThingStats | undefined, opts: { hearts?: boolean; trips?: boolean; rating?: boolean } = {}) {
  if (!s) return '';
  const { hearts = true, trips = true, rating = true } = opts;
  return [
    rating && s.rating && s.ratings ? `★ ${s.rating.toFixed(1)} (${s.ratings})` : '',
    hearts && s.hearts ? `♥ ${s.hearts}` : '',
    trips && s.trips ? `In ${s.trips} ${s.trips === 1 ? 'trip' : 'trips'}` : '',
  ]
    .filter(Boolean)
    .join(' · ');
}
