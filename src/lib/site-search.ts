/**
 * Site search (the 🔍 in the header): one box over everything Discover has. The written catalogs (countries,
 * airports, airlines, hotel groups and brands, rewards programs, how-tos, tools) are matched in the browser
 * as you type; cities and places come from the database (list_cities, search_places), a moment later.
 * Matching is forgiving (search-relevance.ts): questions work, not just names.
 */
import type { Href } from 'expo-router';

import { CARD_GUIDES, CARD_KIND_LABELS, cardGuideHref, cardName } from './card-guides';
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
import { cardById } from './wallet';
import { LEARN } from './rewards-learn';
import { cleanQuery, closeTypo, makeDoc, namedIn, queryTerms, relevance, termWeights, type Doc } from './search-relevance';
import { TRAVEL_HOWTOS, howtoPath, howtoText } from './travel-howtos';
import { ALL_TOOLS } from './travel-tools';

export type SearchKind = 'city' | 'country' | 'place' | 'airport' | 'lounge' | 'airline' | 'hotel' | 'rewards' | 'card' | 'article' | 'tool' | 'shortcut';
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
  card: 'Credit cards',
  article: 'Guides and how-tos',
  tool: 'Tools',
};
/** Group order on screen. */
export const GROUP_ORDER: SearchKind[] = ['city', 'country', 'place', 'shortcut', 'airport', 'lounge', 'airline', 'hotel', 'rewards', 'card', 'article', 'tool'];
const CAPS: Record<SearchKind, number> = { city: 5, country: 3, place: 6, shortcut: 3, airport: 4, lounge: 4, airline: 3, hotel: 4, rewards: 3, card: 4, article: 5, tool: 3 };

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

/** One searchable item from the written catalogs: its words, prepared once, and the row it shows as. */
type Entry = {
  doc: Doc;
  hit: Omit<SearchHit, 'score'>;
  code?: string;
  codeScore?: number;
  /** Names it's matched by exactly (matchScore). */
  names: string[];
  /** Names that, typed among other words, mean this item ("delta" in "checked bag on delta"). */
  named?: (string | undefined)[];
  boost?: (score: number, exact: number) => number;
};

/** Everyday 3-letter words that are also airport codes: not codes inside a longer search ("bag" is BAG). */
const STOP_CODES = new Set('the and for how can are was you any bag fee fly car big top new old get see eat day map pet dog cat kid tip way bus own one two all who why ski spa bar inn sea sun air out off use far art war'.split(' '));

let corpus: Entry[] | null = null;
/**
 * Everything the written catalogs hold, as search entries. Built on the first search (articles bring their
 * whole text, a few hundred kilobytes of words) and kept.
 */
function entries(): Entry[] {
  if (corpus) return corpus;
  const out: Entry[] = [];
  const push = (e: Omit<Entry, 'doc'>, parts: Parameters<typeof makeDoc>[0]) => out.push({ ...e, doc: makeDoc(parts) });
  for (const c of COUNTRIES) push({ hit: { kind: 'country', title: c.name, href: countryHref(c.code), icon: flag(c.code) }, code: c.code, codeScore: 3, names: [c.name], named: [c.name] }, { title: c.name });
  for (const a of airports()) {
    push(
      { hit: { kind: 'airport', title: `${a.code} · ${a.name}`, note: [a.city, a.country].filter(Boolean).join(', '), href: airportHref(a.code) }, code: a.code, codeScore: 5, names: [a.name, a.city], named: [a.name] },
      { title: `${a.name} ${a.code}`, keys: [a.city, a.country, 'airport'] },
    );
  }
  for (const a of airlines()) {
    push(
      { hit: { kind: 'airline', title: a.name, note: [a.code, a.country].filter(Boolean).join(' · '), href: airlineHref(a.code) }, code: a.code, codeScore: 4, names: [a.name, a.loyalty ?? ''], named: [a.name, a.loyalty] },
      { title: a.name, keys: [a.code, a.loyalty, a.country, 'airline'] },
    );
  }
  for (const g of hotelBrands()) {
    push({ hit: { kind: 'hotel', title: g.name, note: g.loyalty ? `Hotel group · ${g.loyalty}` : 'Hotel group', href: hotelBrandHref(g.id) }, names: [g.name, g.loyalty ?? ''], named: [g.name, g.loyalty] }, { title: g.name, keys: [g.loyalty, 'hotel'] });
    for (const b of subBrandsOf(g)) {
      if (b.fallback) continue;
      // A brand ranks a step below its group.
      push({ hit: { kind: 'hotel', title: b.name, note: `${g.name} brand`, href: subBrandHref(b) }, names: [b.name], boost: (s) => Math.max(1, s - 1) }, { title: b.name, keys: [g.name, 'hotel'] });
    }
  }
  for (const r of rewardsPrograms()) push({ hit: { kind: 'rewards', title: r.name, note: r.by, href: rewardsHref(r.id) }, names: [r.name, r.by], named: [r.name] }, { title: r.name, keys: [r.by, 'rewards points'] });
  // Credit cards: "sapphire", "amex platinum", "venture x", "delta card".
  for (const g of CARD_GUIDES) {
    const card = cardById(g.id);
    if (!card) continue;
    const name = cardName(card);
    push(
      { hit: { kind: 'card', title: name, note: `Credit card · ${CARD_KIND_LABELS[g.kind]} · ${g.fee}`, href: cardGuideHref(g.id) as Href }, names: [name, card.name], named: [name] },
      { title: name, keys: [card.name, card.issuer, g.bestFor, 'credit card'] },
    );
  }
  for (const g of TRAVEL_HOWTOS) {
    // Written guides: title and keywords, then the whole article. A title match counts a point more.
    push(
      { hit: { kind: 'article', title: g.title, note: 'How-to', href: howtoPath(g) as Href }, names: [g.title, ...g.keywords], boost: (s, exact) => s + (exact ? 1 : 0) },
      { title: g.title, keys: [g.blurb, ...g.keywords], body: howtoText(g, 20000) },
    );
  }
  for (const g of LEARN) {
    push({ hit: { kind: 'article', title: g.title, note: 'Points how-to', href: `/rewards/learn/${g.id}` as Href }, names: [g.title] }, { title: g.title, keys: [g.blurb], body: howtoText(g, 20000) });
  }
  for (const t of ALL_TOOLS) if (!t.soon) push({ hit: { kind: 'tool', title: t.title, note: t.note, href: t.href as Href }, names: [t.title, t.note] }, { title: t.title, keys: [t.note, 'tool'] });
  return (corpus = out);
}

/**
 * Lounges, kept apart from the cached catalog because the list arrives with admin edits a moment after load
 * (rebuilt when it changes). "Centurion SFO", "Polaris Chicago", "lounge with showers sfo".
 */
let loungeCache: { from: typeof LOUNGES; n: number; out: Entry[] } | null = null;
function loungeEntries(): Entry[] {
  if (loungeCache && loungeCache.from === LOUNGES && loungeCache.n === LOUNGES.length) return loungeCache.out;
  const out = LOUNGES.map((l): Entry => {
    const ap = AIRPORTS.find((x) => x.code === l.airport);
    return {
      hit: { kind: 'lounge', title: `${l.name} · ${l.airport}`, note: l.where ?? l.terminal, href: `/lounges/${l.id}` as Href },
      code: l.airport,
      codeScore: 2,
      names: [l.name, `${l.name} ${l.airport}`, `${l.name} ${ap?.city ?? ''}`],
      doc: makeDoc({ title: `${l.name} ${l.airport}`, keys: [ap?.city, ap?.name, l.terminal, l.where, 'lounge', 'club'] }),
    };
  });
  loungeCache = { from: LOUNGES, n: LOUNGES.length, out };
  return out;
}

/** Builds the search catalog ahead of the first keystroke (call when the search box opens). */
export const warmSearch = () => void entries();

/** The prepared catalog, for weighting terms in database results too. */
const corpusDocs = () => entries().map((e) => e.doc);

/**
 * Matches from the written catalogs: instant, no network. Forgiving (search-relevance.ts): filler words
 * dropped, plurals and synonyms folded, close typos kept, article text searched, best fits first.
 */
export function searchLocal(query: string): SearchHit[] {
  const q = query.trim();
  if (q.length < 2) return [];
  const terms = queryTerms(q);
  if (!terms.length) return [];
  const weights = termWeights(terms, corpusDocs());
  // A code anywhere in what was typed: "SFO", "lounge with showers sfo", "UA bag fees".
  // Inside a longer search only 3-letter codes count, or 2-letter airline codes typed in capitals ("UA bags"),
  // so "is" isn't Iceland. Countries go by code only when the code is all that was typed.
  const only = /^[a-z0-9]{2,3}$/i.test(q);
  const codes = new Set(
    only ? [q.toUpperCase()] : q.split(/[^A-Za-z0-9]+/).filter((w) => (/^[a-z]{3}$/i.test(w) && !STOP_CODES.has(w.toLowerCase())) || /^[A-Z0-9]{2}$/.test(w)).map((w) => w.toUpperCase()),
  );
  const hits: SearchHit[] = [];
  for (const e of [...entries(), ...loungeEntries()]) {
    const exact = matchScore(q, ...e.names);
    let score = Math.max(exact, relevance(terms, weights, e.doc));
    if (e.named && score < 3 && namedIn(terms, ...e.named)) score = 3;
    if (e.code && codes.has(e.code) && (only || e.hit.kind !== 'country')) score = Math.max(score, only ? e.codeScore! : e.codeScore! - 1);
    if (e.boost && score > 0) score = e.boost(score, matchScore(q, e.hit.title));
    // A country named in full ("france") leads everything, its cities included; half-typed ("fran") it still
    // beats look-alike cities (Frankfurt) and the cities inside it.
    if (e.hit.kind === 'country') {
      const name = norm(e.hit.title);
      const typed = norm(q).trim();
      if (name === typed) score = Math.max(score, 6);
      else if (typed.length >= 3 && name.startsWith(typed) && typed.length * 2 >= name.length) score = Math.max(score, 5);
    }
    if (score > 0) hits.push({ ...e.hit, score });
  }
  return hits;
}

/** Cities and places from the database. Never throws: no results instead. */
export async function searchRemote(query: string): Promise<SearchHit[]> {
  const typed = query.trim();
  if (typed.length < 2) return [];
  // The database matches names, so it gets the words that mean something ("rome food" → "rome food", then
  // "rome" and "food" on their own when the whole phrase names nothing).
  const q = cleanQuery(typed) || typed;
  const terms = queryTerms(typed);
  const singles = terms.length > 1 ? terms.map((t) => t.word).filter((w) => w.length >= 3).slice(0, 3) : [];
  const ask = [q, ...singles.filter((w) => w !== q)];
  const answers = await Promise.all(ask.map((x) => siteSearchNames(x).catch(() => ({ cities: [], places: [] }))));
  const quick = answers.some((a) => a === null)
    ? null
    : { cities: answers.flatMap((a) => a!.cities), places: answers.flatMap((a) => a!.places) };
  const [cities, places] = await Promise.all([
    // Before site-search.sql is run: the city search, which also finds cities by their things to do ("rome" →
    // Nice's Promenade des Anglais), with plenty asked for and only name matches kept.
    quick ? { cities: quick.cities.map((c) => ({ ...c, hits: [] as string[] })) } : findCities({ query: q, sort: 'popular' }, 0, 60).catch(() => ({ cities: [] })),
    // When no place has a word starting with it, the loose search, for typos of longer words ("colloseum").
    quick?.places.length ? quick.places : quick && q.length < 5 ? [] : searchCatalog(q, { limit: 10 }).catch(() => []),
  ]);
  const weights = termWeights(terms, corpusDocs());
  const hits: SearchHit[] = [];
  const seen = new Set<string>();
  const named = cities.cities
    .filter((c) => !seen.has(c.key) && !!seen.add(c.key))
    .map((c) => ({
      c,
      score: c.hits.length ? 0 : Math.max(matchScore(q, c.name), relevance(terms, weights, makeDoc({ title: c.name, keys: [c.country] })), namedIn(terms, c.name) ? 3 : 0),
    }))
    // A city by its own name only: whole words or word starts, never a lone look-alike.
    .filter((x) => x.score >= 1.5)
    // Best name match first, then the most trips (the order they came in).
    .sort((a, b) => b.score - a.score);
  for (const { c, score } of named) {
    hits.push({ kind: 'city', title: c.name, note: [c.country, c.tripCount ? `${c.tripCount} trip${c.tripCount === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · '), href: `/places/${citySlug(c.key)}` as Href, score: score + 1 });
    // Shortcuts for the best city: its trips and lists.
    // Only when the search named the city itself: "france" finds Paris, but isn't asking for trips to Paris.
    if (hits.length === 1 && score >= 3 && (matchScore(q, c.name) >= 3 || namedIn(terms, c.name))) {
      hits.push({ kind: 'shortcut', title: `Trips to ${c.name}`, note: 'Real trips travellers shared', href: { pathname: '/world/trips', params: { to: c.name } } as Href, score: 3 });
      hits.push({ kind: 'shortcut', title: `Lists for ${c.name}`, note: 'Travellers’ favourite spots', href: { pathname: '/world/lists', params: { to: c.name } } as Href, score: 2 });
      hits.push({ kind: 'shortcut', title: `Routes through ${c.name}`, note: 'Where travellers go before and after', href: { pathname: '/world/routes', params: { city: c.key } } as Href, score: 2 });
    }
  }
  const placeSeen = new Set<string>();
  for (const p of places) {
    if (placeSeen.has(p.placeKey)) continue;
    placeSeen.add(p.placeKey);
    // The database matches loosely (look-alike words); keep real matches and close typos only, judged on the
    // whole search: "pizza little italy" ranks Little Italy's pizza places over every other pizza place.
    const doc = makeDoc({ title: p.name, keys: [p.subtype, p.location, p.category === 'stay' ? 'hotel stay' : p.category] });
    const score = Math.max(fuzzyScore(q, p.name), relevance(terms, weights, doc));
    if (score < 1) continue;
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
