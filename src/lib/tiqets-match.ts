/**
 * The rules the daily ticket matcher (api/tiqets-match.ts) uses to pair our things to do with Tiqets venue pages.
 * Plain functions, no network, so they can be checked on their own.
 *
 * Tiqets publishes every venue ("location") page in its sitemap, e.g.
 *   https://www.tiqets.com/en/uss-midway-museum-tickets-l146278/
 * A venue page lists that place's tickets plus the city passes that include it, so it's a page you can buy
 * from even when one ticket is off sale. Only "-tickets-l…" pages count: the others are free landmarks
 * ("balboa-park-l169274") or kinds of tour ("san-diego-food-tours-l205549"), with nothing of the place's own.
 *
 * A name match alone isn't enough ("Museum of Illusions" is in many cities): the venue page must also list
 * tickets in the place's own city (or a neighbour in the same ticket catalog group).
 */
import { slug as slugOf } from './slug';

export type Venue = { path: string; base: string };

/** "https://www.tiqets.com/en/uss-midway-museum-tickets-l146278/" → { path, base: "uss-midway-museum" }. */
export function venueOf(url: string): Venue | null {
  const m = url.match(/^https:\/\/www\.tiqets\.com\/en\/([a-z0-9-]+-tickets-l\d{3,10})\/?$/);
  if (!m) return null;
  const base = m[1].replace(/-tickets-l\d+$/, '');
  // "evening-cruises-in-san-diego", "day-trips-in-san-diego": a kind of tour in a city, not a venue.
  if (/-in-|day-trips|^(things-to-do|tours|cruises|attractions)\b/.test(base)) return null;
  return { path: m[1], base };
}

/** Every venue page in Tiqets' location sitemap, by the name part of its address (a name can have several). */
export function venueIndex(sitemapXml: string): Map<string, Venue[]> {
  const index = new Map<string, Venue[]>();
  for (const m of sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const v = venueOf(m[1].trim());
    if (!v) continue;
    const list = index.get(v.base) ?? [];
    if (!list.some((x) => x.path === v.path)) list.push(v);
    index.set(v.base, list);
  }
  return index;
}

/** Words that make a name too general to match on its own ("Museum", "Old Town", "Aquarium"). */
const TOO_GENERAL = /^(museum|aquarium|zoo|old-town|cathedral|castle|palace|park|tower|harbour|harbor|market|beach|downtown|city-hall|botanical-garden|science-museum|art-museum|national-museum|history-museum)$/;

/**
 * The venue page names a place could go by: its own name, with or without its city ("museum-of-illusions",
 * "museum-of-illusions-san-diego"). `name` is the place's name, `city` its city key.
 */
export function namesFor(name: string, city: string): string[] {
  const s = slugOf(name.replace(/^(the|a|an)\s+/i, ''));
  if (!s || s.length < 4) return [];
  const c = slugOf(city);
  // Names with the city first: a chain ("Museum of Illusions", "Hard Rock Cafe") has a page per city.
  const out = new Set<string>();
  let own = s;
  if (c) {
    // "Birch Aquarium in La Jolla": trips often add where it is.
    own = s.replace(new RegExp(`-(in|at)-${c}$`), '').replace(new RegExp(`-${c}$`), '') || s;
    if (own.length < 4) own = s;
    out.add(`${own}-${c}`);
    out.add(`${c}-${own}`);
  }
  if (!TOO_GENERAL.test(own)) {
    out.add(own);
    out.add(s);
    // Tiqets keeps a leading "The" ("the-getty-center") and sometimes says "Museum" ("louvre-museum").
    out.add(`the-${own}`);
    if (!/museum/.test(own)) out.add(`${own}-museum`);
  }
  return [...out];
}

/** "/en/san-diego-attractions-c81920/tickets-for-…-p975083/" → "san-diego"; "things-to-do-in-paris-c66746" → "paris". */
export function productCity(href: string): string | null {
  const m = href.match(/\/en\/([a-z0-9-]+)-c\d+\/[^/]*-p\d+\/?/);
  if (!m) return null;
  return m[1].replace(/^things-to-do-in-/, '').replace(/-attractions$/, '');
}

export type VenuePage = { title?: string; cities: string[]; products: number };

/** What a venue page shows: its name, the cities its tickets are in, and how many ticket options it lists. */
export function readVenuePage(html: string): VenuePage {
  const hrefs = new Set([...html.matchAll(/href="([^"]*-p\d+\/)"/g)].map((m) => m[1]).filter((h) => !/\/None-p\d+/.test(h)));
  const cities = [...new Set([...hrefs].map(productCity).filter((c): c is string => !!c))];
  const raw = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
  const title = raw
    .replace(/&amp;/g, '&')
    .replace(/&#39;|&#x27;/g, "'")
    .split('|')[0]
    .replace(/^Tickets for\s+/i, '')
    .trim();
  return { title: title || undefined, cities, products: hrefs.size };
}

/** A venue page is the place's when it lists tickets in one of the place's cities. */
export const inCity = (page: VenuePage, citySlugs: string[]) => page.products > 0 && page.cities.some((c) => citySlugs.includes(c));
