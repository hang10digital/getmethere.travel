import type { Slide } from '@/components/home-feed';
import { adminCover, curatedCover } from '@/lib/city-photos';
import { cityKeyOf } from '@/lib/discover';
import type { NewsPost } from '@/lib/news-data';

/**
 * Refresh rules shared by every HomeSlider (Explore, Flights, Hotels, Rewards, Resources; Home has its own
 * per-visit pick). Mark (2026-12-17): sliders must keep themselves fresh with no hand work.
 *
 * 1. Daily turn: each kind of slide has a pool (popular cities, hotels we like, comparisons...). `turn`
 *    takes the next few from the pool each day, round robin, so every item gets its turn before any
 *    repeats. The day flips at the visitor's own midnight; everyone sees the same slides that day.
 * 2. Time rules drop stale slides on their own: news only while it's recent (`freshNews`), events only
 *    when they start soon, offers and bonuses only until they end (their data files already know).
 * 3. Photos stay sharp: a slide that borrows a city's photo only uses cities with a hand-picked (or
 *    admin-set) cover (`hasPickedPhoto`), and event slides need the event's own photo.
 * 4. `mixSlides` interleaves the kinds (first of each, then seconds), with the lead kind turning daily,
 *    and keeps one slide per city and per photo (one photo, one place).
 *
 * New content joins a pool automatically when it lands in its data file or table.
 */

const DAY_MS = 86_400_000;

/** Days since 1970 in the visitor's own time zone. */
export function dayIndex(now = new Date()): number {
  return Math.floor((now.getTime() - now.getTimezoneOffset() * 60_000) / DAY_MS);
}

/**
 * The next `n` items of `list` for today, moving on by `n` each day and wrapping round (round robin).
 * `salt` staggers pools that would otherwise move in step.
 */
export function turn<T>(list: readonly T[], n: number, salt = 0, now = new Date()): T[] {
  const len = list.length;
  const k = Math.min(n, len);
  if (!k) return [];
  const start = (((dayIndex(now) + salt) * k) % len + len) % len;
  return Array.from({ length: k }, (_, i) => list[(start + i) % len]);
}

/** The city has a hand-picked or admin-set cover, so a full-width slide of it looks sharp. */
export function hasPickedPhoto(city: string | undefined): boolean {
  const key = cityKeyOf(city?.split(',')[0]);
  return !!key && !!(curatedCover(key) ?? adminCover(key));
}

/** Items with a sharp city photo first; the rest only if there aren't `n` of those. */
export function sharpFirst<T>(list: readonly T[], cityOf: (x: T) => string | undefined, n: number): T[] {
  const sharp = list.filter((x) => hasPickedPhoto(cityOf(x)));
  return sharp.length >= n ? sharp : [...sharp, ...list.filter((x) => !sharp.includes(x))];
}

/** News still worth a slide: dated in the last `days` days, newest first. */
export function freshNews(list: readonly NewsPost[], days = 30, now = new Date()): NewsPost[] {
  return list.filter((n) => now.getTime() - Date.parse(n.date) <= days * DAY_MS).sort((a, b) => b.date.localeCompare(a.date));
}

/** The photo a slide shows, as a key: its own photo, else the city it borrows a cover from. */
function photoKey(s: Slide): string {
  if (s.photo) return s.photo;
  return s.city ? `city:${cityKeyOf(s.city.split(',')[0]) ?? s.city.toLowerCase()}` : `slide:${s.key}`;
}

/**
 * One slider from groups of slides (one group per kind, best first): the first of each kind, then the
 * seconds, and so on, with the lead kind turning daily. A slide whose city or photo already showed is
 * skipped, and the slider stops at `max`.
 */
export function mixSlides(groups: Slide[][], max = 6, now = new Date()): Slide[] {
  const order = turn(groups.map((_, i) => i), groups.length, 0, now);
  const rounds = Math.max(0, ...groups.map((g) => g.length));
  const seenPhoto = new Set<string>();
  const seenCity = new Set<string>();
  const out: Slide[] = [];
  for (let r = 0; r < rounds && out.length < max; r++) {
    for (const gi of order) {
      const s = groups[gi][r];
      if (!s || out.length >= max) continue;
      const city = s.city ? (cityKeyOf(s.city.split(',')[0]) ?? s.city.toLowerCase()) : null;
      const photo = photoKey(s);
      if (seenPhoto.has(photo) || (city && seenCity.has(city))) continue;
      seenPhoto.add(photo);
      if (city) seenCity.add(city);
      out.push(s);
    }
  }
  return out;
}
