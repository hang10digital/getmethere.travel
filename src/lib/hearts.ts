/**
 * Hearts on places, hotels, lounges, cities, neighbourhoods, lists and sample days (trips have their
 * own, in trip_likes). A heart keeps the thing in My travel → Liked without putting it in a trip. Who
 * hearted what is private; the totals are public, and every heart feeds the site's popularity signal
 * (content_signals / popular_things() in hearts-everywhere.sql).
 */
import { countryHref } from './country-links';
import { citySlug, slug } from './discover';
import type { Category } from './types';

export type HeartKind = 'place' | 'lounge' | 'city' | 'area' | 'list' | 'day' | 'experience' | 'guide' | 'event' | 'country' | 'route';
export const HEART_KINDS: HeartKind[] = ['place', 'lounge', 'city', 'area', 'list', 'day', 'experience', 'guide', 'event', 'country', 'route'];

/** The keys of the newer kinds. Areas and days carry their city so a heart can link back. */
export const cityHeartKey = (cityKey: string) => cityKey;
export const areaHeartKey = (cityKey: string, areaKey: string) => `${cityKey}|${areaKey}`;
export const dayHeartKey = (cityKey: string, dayId: string) => `${cityKey}|${dayId}`;
/** An experience ("Whale watching" in San Diego): "<city key>|<group key>", the group key as experience-types.ts makes it. */
export const experienceHeartKey = (cityKey: string, groupKey: string) => `${cityKey}|${groupKey}`;
/** A city event: its id, "<city key>|<slug>" (city-events.ts). */
export const eventHeartKey = (cityKey: string, eventSlug: string) => `${cityKey}|${eventSlug}`;
/** One of our written guides: the guide's own key, "san diego" or "san diego|little-italy" (guideKey in guides.ts). */
export const guideHeartKey = (cityKey: string, areaKey?: string) => (areaKey ? `${cityKey}|${areaKey}` : cityKey);

/** Where a hearted city, area, list or day lives. Places and lounges have their own cards. */
export function heartHref(h: Pick<Heart, 'kind' | 'key'>): string {
  const [city, rest] = [h.key.slice(0, h.key.indexOf('|')), h.key.slice(h.key.indexOf('|') + 1)];
  switch (h.kind) {
    case 'city':
      return `/places/${citySlug(h.key)}`;
    case 'area':
      return `/places/${citySlug(city)}/areas/${rest}`;
    case 'day':
      return `/places/${citySlug(city)}/days/${encodeURIComponent(rest)}`;
    case 'experience':
      return `/places/${citySlug(city)}/experiences/${slug(rest)}`;
    case 'guide':
      return h.key.includes('|') ? `/places/${citySlug(city)}/areas/${rest}/guide` : `/places/${citySlug(h.key)}/guide`;
    case 'event':
      return `/places/${citySlug(city)}/events/${rest}`;
    case 'country':
      return countryHref(h.key);
    case 'list':
      return `/lists/${h.key}`;
    case 'lounge':
      return `/lounges/${h.key}`;
    case 'route':
      return `/routes/${h.key}`;
    default:
      return '/';
  }
}

/** Something you've hearted, with enough to list it on the Saved page. */
export type Heart = {
  kind: HeartKind;
  /** Place: "<city key>/<slug>" (placeKeyOf). Lounge or list: its id. City: its key. Area/day: "<city key>|<area slug or day id>". */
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

/** "12 saved · In 8 trips", leaving out what's zero. (Star ratings are Google's now, shown on the page itself.) */
export function statsLine(s: ThingStats | undefined, opts: { hearts?: boolean; trips?: boolean } = {}) {
  if (!s) return '';
  const { hearts = true, trips = true } = opts;
  return [voteBadge(s), hearts && s.hearts ? `${s.hearts} saved` : '', trips && s.trips ? `In ${s.trips} ${s.trips === 1 ? 'trip' : 'trips'}` : '']
    .filter(Boolean)
    .join(' · ');
}
