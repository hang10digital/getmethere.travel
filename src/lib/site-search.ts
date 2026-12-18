/**
 * Site search (the 🔍 in the header): one box over everything Discover has. The written catalogs (countries,
 * airports, airlines, hotel groups and brands, rewards programs, how-tos, tools) are matched in the browser
 * as you type; cities and places come from the database (list_cities, search_places), a moment later.
 */
import type { Href } from 'expo-router';

import { airlineHref, airlineInfo, airlineListCodes } from './airline-guide';
import { airportHref, airportInfo, guideCodes } from './airport-guide';
import { findCities, searchCatalog, siteSearchNames } from './api';
import { COUNTRIES, flag } from './countries';
import { countryHref } from './country-links';
import { citySlug } from './discover';
import { norm } from './geo';
import { hotelBrandHref, hotelBrands, subBrandHref, subBrandsOf } from './hotel-brands';
import { rewardsHref, rewardsPrograms } from './rewards';
import { AIRPORTS, LOUNGES } from './lounges';
import { LEARN } from './rewards-learn';
import { TRAVEL_HOWTOS, howtoPath } from './travel-howtos';
import { ALL_TOOLS } from './travel-tools';

export type SearchKind = 'city' | 'country' | 'place' | 'airport' | 'lounge' | 'airline' | 'hotel' | 'rewards' | 'article' | 'tool' | 'shortcut';
export type SearchHit = { kind: SearchKind; title: string; note?: string; href: Href; icon?: string; score: number };
export type SearchGroup = { kind: SearchKind; title: string; hits: SearchHit[] };

const GROUP_TITLES: Record<SearchKind, string> = {
  shortcut: 'Trips and lists',
  city: 'Cities',
  country: 'Countries',
  place: 'Places',
  airport: 'Airports',
  lounge: 'Lounges',
  airline: 'Airlines',
  hotel: 'Hotel groups and brands',
  rewards: 'Rewards programs',
  article: 'Guides and how-tos',
  tool: 'Tools',
};
/** Group order on screen. */
export const GROUP_ORDER: SearchKind[] = ['city', 'country', 'place', 'shortcut', 'airport', 'lounge', 'airline', 'hotel', 'rewards', 'article', 'tool'];
const CAPS: Record<SearchKind, number> = { city: 5, country: 3, place: 6, shortcut: 3, airport: 4, lounge: 4, airline: 3, hotel: 4, rewards: 3, article: 5, tool: 3 };

/**
 * How well `text` fits the typed words: every word has to appear. 4 for the whole text, 3 when the text
 * starts with the query as whole words ("Rome Fiumicino"), 2.5 when every word is a whole word in it
 * ("Catacombs of Rome"), 2 when each word only starts a word ("Römerberg"), 1 when they are inside words
 * (long words only), 0 for no match.
 */
export function matchScore(query: string, ...texts: (string | undefined)[]): number {
  const q = norm(query).trim();
  if (!q) return 0;
  const words = q.split(' ');
  let best = 0;
  for (const raw of texts) {
    if (!raw) continue;
    const t = norm(raw);
    if (!words.every((w) => t.includes(w))) continue;
    const tWords = t.split(/[^a-z0-9]+/).filter(Boolean);
    const score =
      t === q
        ? 4
        : t.startsWith(q) && !/[a-z0-9]/.test(t[q.length] ?? ' ')
          ? 3
          : words.every((w) => tWords.includes(w))
            ? 2.5
            : words.every((w) => tWords.some((x) => x.startsWith(w)))
              ? 2
              : 1;
    // Only long words count inside a word: "rome" isn't "PROMEnade", "sfo" isn't "KingSFOrd".
    if (score === 1 && words.some((w) => w.length < 5)) continue;
    best = Math.max(best, score);
  }
  return best;
}

/** Typing slips (letters swapped, missing, extra or wrong) between two words, stopping early past `max`. */
function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], prev2[j - 2] + 1);
    }
    if (Math.min(...row) > max) return max + 1;
    prev2 = prev;
    prev = row;
  }
  return prev[b.length];
}

/**
 * A close typo of a long word: same first letter, one slip for 5–7 letters, two from 8. Also against the
 * start of a longer word. "tower" isn't "power".
 */
function closeTypo(w: string, x: string): boolean {
  if (w.length < 5 || w[0] !== x[0]) return false;
  const max = w.length >= 8 ? 2 : 1;
  return editDistance(w, x, max) <= max || (x.length > w.length && editDistance(w, x.slice(0, w.length), max) <= max);
}

/**
 * Like matchScore, but a close typo of a long word still counts, a little below a real match ("colloseum"
 * finds the Colosseum). The database's fuzzy search sends those along with plenty of weak look-alikes.
 */
export function fuzzyScore(query: string, text: string): number {
  const exact = matchScore(query, text);
  if (exact) return exact;
  const words = norm(query).trim().split(' ').filter(Boolean);
  const tWords = norm(text).split(/[^a-z0-9]+/).filter(Boolean);
  if (!words.length) return 0;
  const ok = words.every((w) => tWords.some((x) => x.startsWith(w) || closeTypo(w, x)));
  return ok ? 1.5 : 0;
}

let airportList: { code: string; name: string; city: string; country?: string }[] | null = null;
const airports = () =>
  (airportList ??= guideCodes()
    .map((c) => airportInfo(c))
    .filter((a) => !!a)
    .map((a) => ({ code: a.code, name: a.name, city: a.city, country: a.country })));

let airlineList: { code: string; name: string; country?: string; loyalty?: string }[] | null = null;
const airlines = () =>
  (airlineList ??= airlineListCodes()
    .map((c) => airlineInfo(c))
    .filter((a) => !!a)
    .map((a) => ({ code: a.code, name: a.name, country: a.country, loyalty: a.loyalty })));

/** Matches from the written catalogs: instant, no network. */
export function searchLocal(query: string): SearchHit[] {
  const q = query.trim();
  if (q.length < 2) return [];
  const hits: SearchHit[] = [];
  const add = (score: number, hit: Omit<SearchHit, 'score'>) => score > 0 && hits.push({ ...hit, score });
  const code = /^[a-z0-9]{2,3}$/i.test(q) ? q.toUpperCase() : null;

  for (const c of COUNTRIES) add(code === c.code ? 3 : matchScore(q, c.name), { kind: 'country', title: c.name, href: countryHref(c.code), icon: flag(c.code) });
  for (const a of airports()) {
    add(code === a.code ? 5 : matchScore(q, a.name, a.city), { kind: 'airport', title: `${a.code} · ${a.name}`, note: [a.city, a.country].filter(Boolean).join(', '), href: airportHref(a.code) });
  }
  // Lounges: "Centurion SFO", "Polaris Chicago", "Admirals Club DFW". Name plus airport code, city and terminal.
  for (const l of LOUNGES) {
    const ap = AIRPORTS.find((x) => x.code === l.airport);
    const text = [l.name, l.airport, ap?.city, ap?.name, l.terminal, 'lounge'].filter(Boolean).join(' ');
    add(matchScore(q, l.name, text), { kind: 'lounge', title: `${l.name} · ${l.airport}`, note: l.where ?? l.terminal, href: `/lounges/${l.id}` as Href });
  }
  for (const a of airlines()) {
    add(code === a.code ? 4 : matchScore(q, a.name, a.loyalty), { kind: 'airline', title: a.name, note: [a.code, a.country].filter(Boolean).join(' · '), href: airlineHref(a.code) });
  }
  for (const g of hotelBrands()) {
    add(matchScore(q, g.name, g.loyalty), { kind: 'hotel', title: g.name, note: g.loyalty ? `Hotel group · ${g.loyalty}` : 'Hotel group', href: hotelBrandHref(g.id) });
    for (const b of subBrandsOf(g)) {
      if (b.fallback) continue;
      add(matchScore(q, b.name) && Math.max(1, matchScore(q, b.name) - 1), { kind: 'hotel', title: b.name, note: `${g.name} brand`, href: subBrandHref(b) });
    }
  }
  for (const r of rewardsPrograms()) add(matchScore(q, r.name, r.by), { kind: 'rewards', title: r.name, note: r.by, href: rewardsHref(r.id) });
  for (const g of TRAVEL_HOWTOS) add(matchScore(q, g.title, ...g.keywords) && matchScore(q, g.title, ...g.keywords) + (matchScore(q, g.title) ? 1 : 0), { kind: 'article', title: g.title, note: 'How-to', href: howtoPath(g) as Href });
  for (const g of LEARN) add(matchScore(q, g.title), { kind: 'article', title: g.title, note: 'Points how-to', href: `/rewards/learn/${g.id}` as Href });
  for (const t of ALL_TOOLS) if (!t.soon) add(matchScore(q, t.title, t.note) && (matchScore(q, t.title) || 1), { kind: 'tool', title: t.title, note: t.note, href: t.href as Href });
  return hits;
}

/** Cities and places from the database. Never throws: no results instead. */
export async function searchRemote(query: string): Promise<SearchHit[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  // Name matches (site-search.sql). Before that SQL is run: the city search, which also finds cities by their
  // things to do ("rome" → Nice's Promenade des Anglais), with plenty asked for and only name matches kept.
  const quick = await siteSearchNames(q).catch(() => ({ cities: [], places: [] }));
  const [cities, places] = await Promise.all([
    quick ? { cities: quick.cities.map((c) => ({ ...c, hits: [] as string[] })) } : findCities({ query: q, sort: 'popular' }, 0, 60).catch(() => ({ cities: [] })),
    // When no place has a word starting with it, the loose search, for typos of longer words ("colloseum").
    quick?.places.length ? quick.places : quick && q.length < 5 ? [] : searchCatalog(q, { limit: 10 }).catch(() => []),
  ]);
  const hits: SearchHit[] = [];
  const named = cities.cities
    .map((c) => ({ c, score: c.hits.length ? 0 : matchScore(q, c.name) }))
    .filter((x) => x.score >= 2)
    // Best name match first, then the most trips (the order they came in).
    .sort((a, b) => b.score - a.score);
  for (const { c, score } of named) {
    hits.push({ kind: 'city', title: c.name, note: [c.country, c.tripCount ? `${c.tripCount} trip${c.tripCount === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · '), href: `/places/${citySlug(c.key)}` as Href, score: score + 1 });
    // Shortcuts for the best city: its trips and lists.
    if (hits.length === 1 && score >= 3) {
      hits.push({ kind: 'shortcut', title: `Trips to ${c.name}`, note: 'Real trips travellers shared', href: { pathname: '/world/trips', params: { to: c.name } } as Href, score: 3 });
      hits.push({ kind: 'shortcut', title: `Lists for ${c.name}`, note: 'Travellers’ favourite spots', href: { pathname: '/world/lists', params: { to: c.name } } as Href, score: 2 });
      hits.push({ kind: 'shortcut', title: `Routes through ${c.name}`, note: 'Where travellers go before and after', href: { pathname: '/world/routes', params: { city: c.key } } as Href, score: 2 });
    }
  }
  for (const p of places) {
    // The database matches loosely (look-alike words); keep real matches and close typos only.
    const score = fuzzyScore(q, p.name);
    if (!score) continue;
    const i = p.placeKey.indexOf('/');
    hits.push({
      kind: 'place',
      title: p.name,
      note: [p.subtype ?? (p.category === 'stay' ? 'Place to stay' : undefined), p.location].filter(Boolean).join(' · '),
      href: {
        pathname: '/places/[city]/[place]',
        params: { city: citySlug(p.placeKey.slice(0, i)), place: p.placeKey.slice(i + 1), name: p.name, cat: p.category, ...(p.subtype ? { sub: p.subtype } : {}), ...(p.location ? { where: p.location } : {}) },
      } as Href,
      score: score + (p.saves || p.trips ? 0.25 : 0),
    });
  }
  return hits;
}

/** Hits grouped in screen order, best first in each group, each group capped. */
export function groupHits(hits: SearchHit[]): SearchGroup[] {
  const groups = GROUP_ORDER.map((kind) => ({
    kind,
    title: GROUP_TITLES[kind],
    hits: hits
      .filter((h) => h.kind === kind)
      .sort((a, b) => b.score - a.score)
      .filter((h, i, all) => all.findIndex((x) => x.title === h.title) === i)
      .slice(0, CAPS[kind]),
  })).filter((g) => g.hits.length);
  // Best-matching group first ("SFO" → Airports, "Hyatt" → Hotel groups), with the city shortcuts kept right
  // under Cities. Ties keep the order above.
  const top = (g: SearchGroup) => (g.kind === 'shortcut' ? -1 : g.hits[0].score);
  const ranked = groups.filter((g) => g.kind !== 'shortcut').sort((a, b) => top(b) - top(a));
  const shortcuts = groups.find((g) => g.kind === 'shortcut');
  const at = ranked.findIndex((g) => g.kind === 'city');
  if (shortcuts && at >= 0) ranked.splice(at + 1, 0, shortcuts);
  return ranked;
}
