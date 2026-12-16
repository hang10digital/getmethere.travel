import { countryByCode, countryByName } from './countries';
import { placeOf } from './geo';
import { tripFacts } from './explore';
import type { Continent } from './places';
import type { ItineraryItem, ProfileVisibility, Trip, User } from './types';

/** The travel styles people can pick for their profile. */
export const TRAVEL_STYLES = [
  'Adventure',
  'Outdoors',
  'Beach',
  'Food',
  'Culture',
  'City breaks',
  'Nightlife',
  'Road trips',
  'Camping',
  'Backpacking',
  'Slow travel',
  'Luxury',
  'Budget',
  'Wellness',
  'Family',
  'Solo',
] as const;

export const BIO_MAX = 200;
export const MAX_STYLES = 6;
export const MAX_DREAMS = 20;

export function normalizeAirport(code: string): string | undefined {
  const c = code.trim().toUpperCase();
  return /^[A-Z]{3}$/.test(c) ? c : undefined;
}

/**
 * First and last name. Before profile-extras.sql (or for older accounts) only the full name exists, so it
 * splits at the first space: "Mary Ann Lee" → Mary / Ann Lee, which the person can then fix.
 */
export function nameParts(user: Pick<User, 'name' | 'firstName' | 'lastName'>): { first: string; last: string } {
  if (user.firstName !== undefined && (user.firstName || user.lastName)) return { first: user.firstName, last: user.lastName ?? '' };
  const [first = '', ...rest] = user.name.trim().split(/\s+/);
  return { first, last: rest.join(' ') };
}

/**
 * "Jess M.": first name and last initial, for naming people on a trip, where two Jesses are common.
 * Just the first name when there's no last name.
 */
export function shortName(user: Pick<User, 'name' | 'firstName' | 'lastName'>): string {
  const { first, last } = nameParts(user);
  const initial = last.trim().charAt(0).toUpperCase();
  if (!first) return user.name.trim() || 'Someone';
  return initial ? `${first} ${initial}.` : first;
}

/** The full name shown everywhere: "Mark" + "Ramirez" → "Mark Ramirez". */
export const joinName = (first: string, last: string) => [first.trim(), last.trim()].filter(Boolean).join(' ');

/** "@Mark.Travels " or "instagram.com/mark.travels/" → "mark.travels". */
export function cleanInstagram(text: string): string {
  return text
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '')
    .replace(/^@+/, '')
    .replace(/[/?#].*$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9._]/g, '')
    .slice(0, 30);
}

/** "Sam Carter" → "SC" */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '?') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/**
 * Countries the person's own trips went to, as ISO codes. Used to suggest "countries visited"
 * (only trips that have already ended count).
 */
export function countriesFromTrips(trips: Trip[], items: ItineraryItem[], today = new Date().toISOString().slice(0, 10)) {
  const codes = new Set<string>();
  for (const trip of trips) {
    if (!trip.endDate || trip.endDate >= today) continue;
    const facts = tripFacts(trip, items.filter((i) => i.tripId === trip.id));
    for (const name of facts.countries) {
      const c = countryByName(name);
      if (c) codes.add(c.code);
    }
  }
  return [...codes];
}

/** How much of the world someone has seen: countries and continents. */
export function travelStats(user: Pick<User, 'countriesVisited'>) {
  const countries = (user.countriesVisited ?? []).map(countryByCode).filter((c) => !!c);
  const continents = new Set<Continent>(countries.map((c) => c!.continent));
  return { countries: countries.length, continents: continents.size };
}

const words = (s: string) =>
  s
    .toLowerCase()
    .replace(/\(.*?\)/g, ' ')
    .split(/[^\p{L}]+/u)
    .filter((w) => w.length > 3 && !['with', 'kids', 'winter', 'summer', 'spring', 'autumn', 'island', 'islands', 'coast', 'south', 'north', 'road', 'ring', 'trip'].includes(w));

/** Dream destinations two people share, by name ("Patagonia" ~ "patagonia"; "Kyoto in spring" ~ "Kyoto"). */
export function sharedDreams(mine: string[] = [], theirs: string[] = []): string[] {
  const my = new Set(mine.flatMap(words));
  return theirs.filter((d) => words(d).some((w) => my.has(w)));
}

/** Travel styles two people share. */
export function sharedStyles(mine: string[] = [], theirs: string[] = []): string[] {
  return theirs.filter((s) => mine.includes(s));
}

/** Matches a person against a search: name, home, styles and dream destinations. */
export function personMatches(p: User, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  // "@mark" finds the username (partial is fine); the @ is optional.
  const text = [p.name, p.username, p.homeCity, p.homeAirport, ...(p.travelStyles ?? []), ...(p.dreamDestinations ?? [])]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return q.split(/\s+/).every((w) => text.includes(w.replace(/^@/, '')));
}

// ---------- Public profiles: handles, who can see what, trips by time ----------

/** Handles that would clash with pages or look official. Same list as public-profiles.sql. */
export const RESERVED_HANDLES = new Set([
  'admin', 'administrator', 'settings', 'account', 'api', 'support', 'help', 'getmethere', 'getmethere_travel', 'travel',
  'people', 'trips', 'lists', 'places', 'me', 'new', 'edit', 'profile', 'official', 'staff', 'team', 'null', 'undefined',
]);
export const HANDLE_MIN = 3;
export const HANDLE_MAX = 24;

/** "@Mark.Smith " → "marksmith"; keeps lowercase letters, digits and underscores. */
export function cleanHandle(text: string): string {
  return text
    .trim()
    .replace(/^@+/, '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, HANDLE_MAX);
}

/** Why a handle can't be used, or null when it can. */
export function handleProblem(handle: string): string | null {
  if (handle.length < HANDLE_MIN) return `Use at least ${HANDLE_MIN} letters or numbers.`;
  if (!/^[a-z0-9]/.test(handle)) return 'Start with a letter or number.';
  if (!/^[a-z0-9][a-z0-9_]{2,23}$/.test(handle)) return 'Use only letters, numbers and underscores.';
  if (RESERVED_HANDLES.has(handle)) return 'That one is reserved. Try another.';
  return null;
}

/** A first guess at a handle from a name: "Mark Ramirez" → "markramirez". */
export function suggestHandle(name: string): string {
  const h = cleanHandle(name.replace(/\s+/g, ''));
  return h.length >= HANDLE_MIN && !RESERVED_HANDLES.has(h) ? h : `${h || 'traveller'}_${Math.floor(100 + Math.random() * 900)}`;
}

/** The nicest link to someone's profile: /u/<handle> when they have one, else /people/<id>. */
export const profilePath = (user: Pick<User, 'id' | 'username'>) =>
  (user.username ? `/u/${user.username}` : `/people/${user.id}`) as `/u/${string}` | `/people/${string}`;

export const VISIBILITY_CHOICES: { value: ProfileVisibility; label: string; hint: string }[] = [
  {
    value: 'public',
    label: 'Public',
    hint: 'Anyone with your link can see it, signed in or not. Links show a preview card on Instagram, iMessage, WhatsApp and more.',
  },
  { value: 'travellers', label: 'Travellers only', hint: 'Only people signed in to getmethere.travel can see it.' },
  { value: 'private', label: 'Travel friends', hint: 'Only your travel friends see your trips, lists and stats. Others see just your name and picture.' },
];

/**
 * Who sees the whole profile. Before public-profiles.sql has run nobody has a setting, and profiles stay
 * as open as they always were.
 */
export function canSeeProfile(user: Pick<User, 'id' | 'profileVisibility'>, viewerId: string | null, isTravelFriend: boolean): boolean {
  if (viewerId === user.id) return true;
  const v = user.profileVisibility;
  if (!v || v === 'public') return true;
  if (v === 'travellers') return !!viewerId;
  return isTravelFriend;
}

export type TripsByTime = { now: Trip[]; upcoming: Trip[]; past: Trip[]; undated: Trip[] };

/** Trips happening now, coming up (soonest first), done (latest first) and not dated yet. */
export function tripsByTime(trips: Trip[], today = new Date().toISOString().slice(0, 10)): TripsByTime {
  const out: TripsByTime = { now: [], upcoming: [], past: [], undated: [] };
  for (const t of trips) {
    if (!t.startDate) out.undated.push(t);
    else if (t.startDate > today) out.upcoming.push(t);
    else if ((t.endDate ?? t.startDate) < today) out.past.push(t);
    else out.now.push(t);
  }
  out.upcoming.sort((a, b) => a.startDate!.localeCompare(b.startDate!));
  out.past.sort((a, b) => (b.endDate ?? b.startDate!).localeCompare(a.endDate ?? a.startDate!));
  return out;
}

/** Cities someone has been to on trips that have started (from where each trip's plans are). */
export function citiesFromTrips(trips: Trip[], items: ItineraryItem[], today = new Date().toISOString().slice(0, 10)): string[] {
  const been = new Set(trips.filter((t) => t.startDate && t.startDate <= today).map((t) => t.id));
  const cities = new Map<string, string>();
  for (const trip of trips) {
    if (!been.has(trip.id)) continue;
    const facts = tripFacts(trip, items.filter((i) => i.tripId === trip.id));
    for (const p of facts.places) {
      const place = placeOf(p);
      if (place?.kind === 'city' && !cities.has(place.key)) cities.set(place.key, place.name);
    }
  }
  return [...cities.values()];
}

/** "in 23 days", "tomorrow", "in 3 months". */
export function countdown(days: number): string {
  if (days <= 0) return 'today';
  if (days === 1) return 'tomorrow';
  if (days < 45) return `in ${days} days`;
  const months = Math.round(days / 30.4);
  return months < 12 ? `in ${months} months` : `in ${Math.round(days / 365)} ${Math.round(days / 365) === 1 ? 'year' : 'years'}`;
}
