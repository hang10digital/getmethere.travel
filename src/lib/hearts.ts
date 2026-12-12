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
  /** Up and down votes (votes.sql). Score = ups - downs. */
  ups: number;
  downs: number;
};

/** A card's vote badge: "▲ 12 · 92%", or '' with no votes. */
export function voteBadge(s: Pick<ThingStats, 'ups' | 'downs'> | undefined): string {
  const total = (s?.ups ?? 0) + (s?.downs ?? 0);
  if (!s || !total) return '';
  return `▲ ${s.ups - s.downs} · ${Math.round((s.ups / total) * 100)}%`;
}

/** Top rated order: highest score first, then the higher share, then more votes. */
export function byVotes(a: Pick<ThingStats, 'ups' | 'downs'> | undefined, b: Pick<ThingStats, 'ups' | 'downs'> | undefined): number {
  const score = (s?: Pick<ThingStats, 'ups' | 'downs'>) => (s ? s.ups - s.downs : 0);
  const share = (s?: Pick<ThingStats, 'ups' | 'downs'>) => (s && s.ups + s.downs ? s.ups / (s.ups + s.downs) : 0);
  return score(b) - score(a) || share(b) - share(a) || (b?.ups ?? 0) - (a?.ups ?? 0);
}

export const thingId = (kind: HeartKind, key: string) => `${kind}:${key}`;

/** "♥ 12 · In 8 trips", leaving out what's zero. (Star ratings are Google's now, shown on the page itself.) */
export function statsLine(s: ThingStats | undefined, opts: { hearts?: boolean; trips?: boolean } = {}) {
  if (!s) return '';
  const { hearts = true, trips = true } = opts;
  return [voteBadge(s), hearts && s.hearts ? `♥ ${s.hearts}` : '', trips && s.trips ? `In ${s.trips} ${s.trips === 1 ? 'trip' : 'trips'}` : '']
    .filter(Boolean)
    .join(' · ');
}
