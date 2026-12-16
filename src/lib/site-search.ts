/**
 * Site search (the 🔍 in the header): one box over everything Discover has. The written catalogs (countries,
 * airports, airlines, hotel groups and brands, rewards programs, how-tos, tools) are matched in the browser
 * as you type; cities and places come from the database (list_cities, search_places), a moment later.
 */
import type { Href } from 'expo-router';

import { airlineGuideCodes, airlineHref, airlineInfo } from './airline-guide';
import { airportHref, airportInfo, guideCodes } from './airport-guide';
import { findCities, searchCatalog } from './api';
import { COUNTRIES, flag } from './countries';
import { countryHref } from './country-links';
import { citySlug } from './discover';
import { norm } from './geo';
import { hotelBrandHref, hotelBrands, subBrandHref, subBrandsOf } from './hotel-brands';
import { rewardsHref, rewardsPrograms } from './rewards';
import { LEARN } from './rewards-learn';
import { TRAVEL_HOWTOS, howtoPath } from './travel-howtos';
import { ALL_TOOLS } from './travel-tools';

export type SearchKind = 'city' | 'country' | 'place' | 'airport' | 'airline' | 'hotel' | 'rewards' | 'article' | 'tool' | 'shortcut';
export type SearchHit = { kind: SearchKind; title: string; note?: string; href: Href; icon?: string; score: number };
export type SearchGroup = { kind: SearchKind; title: string; hits: SearchHit[] };

const GROUP_TITLES: Record<SearchKind, string> = {
  shortcut: 'Trips and lists',
  city: 'Cities',
  country: 'Countries',
  place: 'Places',
  airport: 'Airports',
  airline: 'Airlines',
  hotel: 'Hotel groups and brands',
  rewards: 'Rewards programs',
  article: 'Guides and how-tos',
  tool: 'Tools',
};
/** Group order on screen. */
export const GROUP_ORDER: SearchKind[] = ['city', 'country', 'place', 'shortcut', 'airport', 'airline', 'hotel', 'rewards', 'article', 'tool'];
const CAPS: Record<SearchKind, number> = { city: 5, country: 3, place: 6, shortcut: 2, airport: 4, airline: 3, hotel: 4, rewards: 3, article: 5, tool: 3 };

/**
 * How well `text` fits the typed words: every word has to appear. 3 when the whole text starts with
 * the query, 2 when each word starts a word in it, 1 when they are only inside words, 0 for no match.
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
    const score = t === q ? 4 : t.startsWith(q) ? 3 : words.every((w) => t.startsWith(w) || t.includes(` ${w}`)) ? 2 : 1;
    // Short words only count at the start of a word: "sfo" isn't "KingSFOrd".
    if (score === 1 && words.some((w) => w.length < 4)) continue;
    best = Math.max(best, score);
  }
  return best;
}

let airportList: { code: string; name: string; city: string; country?: string }[] | null = null;
const airports = () =>
  (airportList ??= guideCodes()
    .map((c) => airportInfo(c))
    .filter((a) => !!a)
    .map((a) => ({ code: a.code, name: a.name, city: a.city, country: a.country })));

let airlineList: { code: string; name: string; country?: string; loyalty?: string }[] | null = null;
const airlines = () =>
  (airlineList ??= airlineGuideCodes()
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
  const [cities, places] = await Promise.all([
    findCities({ query: q, sort: 'popular' }, 0, CAPS.city).catch(() => ({ cities: [] })),
    searchCatalog(q, { limit: CAPS.place }).catch(() => []),
  ]);
  const hits: SearchHit[] = [];
  for (const c of cities.cities) {
    const score = matchScore(q, c.name) || 1;
    hits.push({ kind: 'city', title: c.name, note: [c.country, c.tripCount ? `${c.tripCount} trip${c.tripCount === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · '), href: `/places/${citySlug(c.key)}` as Href, score: score + 1 });
    // Shortcuts for the best city: its trips and lists.
    if (hits.length === 1 && score >= 3) {
      hits.push({ kind: 'shortcut', title: `Trips to ${c.name}`, note: 'Real trips travellers shared', href: { pathname: '/discover/trips', params: { to: c.name } } as Href, score: 3 });
      hits.push({ kind: 'shortcut', title: `Lists for ${c.name}`, note: 'Travellers’ favourite spots', href: { pathname: '/world/lists', params: { to: c.name } } as Href, score: 2 });
    }
  }
  for (const p of places) {
    const i = p.placeKey.indexOf('/');
    hits.push({
      kind: 'place',
      title: p.name,
      note: [p.subtype ?? (p.category === 'stay' ? 'Place to stay' : undefined), p.location].filter(Boolean).join(' · '),
      href: {
        pathname: '/places/[city]/[place]',
        params: { city: citySlug(p.placeKey.slice(0, i)), place: p.placeKey.slice(i + 1), name: p.name, cat: p.category, ...(p.subtype ? { sub: p.subtype } : {}), ...(p.location ? { where: p.location } : {}) },
      } as Href,
      score: (matchScore(q, p.name) || 1) + (p.saves || p.trips ? 0.5 : 0),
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
