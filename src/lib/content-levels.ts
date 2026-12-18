/**
 * Content levels (Mark, 18 Dec 2026): every kind of record we list moves up one level at a time.
 *
 *   Hidden       not checked yet, kept off the site (starter lounges, unsourced write-ups)
 *   Listed       Level 1: only structured facts that carry a source (OurAirports, Wikidata, the official
 *                site); any intro line is put together from those facts, never written by hand
 *   Short guide  Level 2: the practical things people search for, read on official or operator pages
 *   Full guide   Level 3: the long article, every fact checked on official pages
 *
 * Admin → Data health shows the counts per kind and what to move up next, busiest first (passengers for
 * airports and lounges; list order, biggest first, for airlines and hotel brands). Page views aren't
 * tracked per page yet, so they don't count. Everything here is bundled data: no database.
 */
import { AIRLINE_FULL } from './airline-guide-full';
import { airlineInfo, airlineListCodes } from './airline-guide';
import { allAirportCodes } from './airport-codes';
import { airportDetail } from './airport-details-data';
import { airportInfo } from './airport-guide';
import { airportPassengers, passengersShort } from './airport-rank';
import { cityAirport } from './airport-to-city';
import { countryByCode } from './countries';
import { COUNTRY_FACTS } from './country-facts';
import { AREA_SEEDS } from './areas-data';
import { COUNTRY_GUIDE_SEEDS } from './country-guides-data';
import { countryHref } from './country-links';
import { loungeConfidence, type DataKind } from './data-trust';
import { GUIDE_SEEDS } from './guides-data';
import { HOTEL_BRANDS } from './hotel-brand-data';
import { groupFull } from './hotel-group-guide-full';
import { brandSlug, subBrandConfidence } from './hotel-brands';
import { SUB_BRANDS } from './hotel-sub-brand-data';
import { slug } from './slug';
import type { Confidence } from './source-tiers';
import { BUILT_IN_LOUNGES } from './lounges';

export type Level = 'hidden' | 'listed' | 'short' | 'regular' | 'full';
export const LEVELS: Level[] = ['listed', 'short', 'regular', 'full', 'hidden'];
export const LEVEL_LABEL: Record<Level, string> = { hidden: 'Hidden', listed: 'Listed', short: 'Short guide', regular: 'Regular guide', full: 'Full guide' };

/**
 * Places (Mark, 18 Dec 2026): not every place needs a long article. Each place aims for the size that covers
 * what people want to know about it, judged against what the top search results cover, with no word counts:
 * Short for cafés, restaurants, bars, stays, tours and lessons and most small sights; Regular for museums and
 * better-known sights; Full for the big museums, parks and icons. A place is done once it's verified at its size.
 * `fame` is the number of Wikipedia languages with an article on it (Wikidata sitelinks).
 */
export type PlaceSize = 'short' | 'regular' | 'full';
export function placeSize(p: { category?: string | null; subtype?: string | null; fame?: number | null }): PlaceSize {
  if (p.category === 'stay' || p.subtype === 'food' || p.subtype === 'nightlife') return 'short';
  const fame = p.fame ?? 0;
  if (fame >= 30) return 'full';
  if (p.subtype === 'museum' || fame >= 8) return 'regular';
  return 'short';
}

export type LevelItem = { key: string; label: string; path: string; level: Level; /** Why it's next: "84M passengers". */ why?: string };
export type LevelGroup = {
  kind: DataKind | 'city' | 'area';
  label: string;
  counts: Record<Level, number>;
  total: number;
  next: LevelItem[];
  /** Places: how many aim for each size (their finish line), next to where they are now. */
  aim?: Partial<Record<Level, number>>;
};

export const zeroLevels = (): Record<Level, number> => ({ hidden: 0, listed: 0, short: 0, regular: 0, full: 0 });
const zero = zeroLevels;

export function group(kind: LevelGroup['kind'], label: string, items: LevelItem[], rank: (i: LevelItem) => number): LevelGroup {
  const counts = zero();
  for (const i of items) counts[i.level] += 1;
  // Next up: the lowest level first (hidden, then listed, then short), busiest first within it.
  const order: Record<Level, number> = { hidden: 0, listed: 1, short: 2, regular: 3, full: 4 };
  const next = items
    .filter((i) => i.level !== 'full')
    .sort((a, b) => order[a.level] - order[b.level] || rank(b) - rank(a))
    .slice(0, 8);
  return { kind, label, counts, total: items.length, next };
}

/** Airports: full guide (airport-details-data), short guide (into-town ways read on operator pages), else listed. */
export function airportLevel(code: string): Level {
  if (airportDetail(code)) return 'full';
  if (cityAirport(code)) return 'short';
  return 'listed';
}

function airports(): LevelGroup {
  const items: LevelItem[] = [];
  for (const code of allAirportCodes()) {
    const a = airportInfo(code);
    if (!a) continue;
    const p = airportPassengers(code);
    items.push({ key: code, label: `${a.name} (${code})`, path: `/airports/${code}`, level: airportLevel(code), why: p ? `${passengersShort(p)} passengers` : undefined });
  }
  return group('airport', 'Airports', items, (i) => airportPassengers(i.key)?.count ?? 0);
}

/** Lounges: a row checked against the lounge's own page is listed; the starter rows stay hidden until then. */
function lounges(): LevelGroup {
  const items: LevelItem[] = BUILT_IN_LOUNGES.map((l) => {
    const p = airportPassengers(l.airport);
    return {
      key: l.id,
      label: `${l.name}, ${l.airport} ${l.terminal}`,
      path: `/lounges/${l.id}`,
      level: loungeConfidence(l) === 'unverified' ? 'hidden' : 'listed',
      why: p ? `${l.airport}: ${passengersShort(p)} passengers` : l.airport,
    };
  });
  return group('lounge', 'Lounges', items, (i) => airportPassengers(BUILT_IN_LOUNGES.find((l) => l.id === i.key)?.airport ?? '')?.count ?? 0);
}

/** Airlines: the 13 full guides; every other airline page shows only its listed facts. */
function airlines(): LevelGroup {
  const codes = [...new Set([...airlineListCodes(), ...Object.keys(AIRLINE_FULL)])];
  const items: LevelItem[] = codes.map((code) => ({
    key: code,
    label: `${airlineInfo(code)?.name ?? code} (${code})`,
    path: `/airlines/${code}`,
    level: AIRLINE_FULL[code] ? 'full' : 'listed',
  }));
  // The list is biggest first, so earlier = busier.
  return group('airline', 'Airlines', items, (i) => -codes.indexOf(i.key));
}

/** Hotel groups (full guide or listed) and their brands (a sourced summary makes a short guide). */
function hotels(): LevelGroup {
  const items: LevelItem[] = [];
  for (const b of HOTEL_BRANDS) {
    items.push({ key: b.id, label: b.name, path: `/hotel-brands/${b.id}`, level: groupFull(b.id) ? 'full' : 'listed' });
    for (const name of b.brands) {
      if (!SUB_BRANDS[name]) continue;
      items.push({
        key: name,
        label: `${name} (${b.name})`,
        path: `/hotel-brands/${b.id}/${brandSlug(name)}`,
        level: subBrandConfidence(name) === 'unverified' ? 'listed' : 'short',
      });
    }
  }
  return group('hotel-brand', 'Hotel groups and brands', items, (i) => -items.indexOf(i));
}

/** Countries: a written country guide (country-guides-data) is the full guide; facts alone are listed. */
const countryLevel = (code: string): Level => (COUNTRY_GUIDE_SEEDS[`country:${code}`] ? 'full' : 'listed');

function countries(): LevelGroup {
  const codes = Object.keys(COUNTRY_FACTS);
  const items: LevelItem[] = codes.map((code) => ({
    key: code,
    label: countryByCode(code)?.name ?? code,
    path: countryHref(code),
    level: countryLevel(code),
  }));
  return group('country', 'Countries', items, (i) => -codes.indexOf(i.key));
}

/** Neighbourhoods (areas-data.ts): a written neighbourhood guide is the full guide; the one-line blurb is listed. */
function areas(): LevelGroup {
  const items: LevelItem[] = [];
  for (const [city, seeds] of Object.entries(AREA_SEEDS)) {
    for (const a of seeds) {
      const s = slugOf(a.name);
      items.push({ key: `${city}|${s}`, label: `${a.name} (${titleCase(city)})`, path: `/places/${slugOf(city)}/areas/${s}`, level: GUIDE_SEEDS[`${city}|${s}`] ? 'full' : 'listed' });
    }
  }
  return group('area', 'Neighbourhoods', items, (i) => -items.indexOf(i));
}

const slugOf = (x: string) => slug(x) || encodeURIComponent(x);
const titleCase = (x: string) => x.replace(/\b\w/g, (c) => c.toUpperCase());

/** Cities: a written city guide (guides-data.ts) is the full guide; every other city page is listed facts and places. */
export const cityLevel = (cityKey: string): Level => (GUIDE_SEEDS[cityKey] ? 'full' : 'listed');
export const cityPath = (cityKey: string) => `/places/${slugOf(cityKey)}`;

let memo: LevelGroup[] | null = null;
/** Counts and next-up lists for every kind that has levels. */
export function contentLevels(): LevelGroup[] {
  return (memo ??= [airports(), lounges(), airlines(), hotels(), countries(), areas()]);
}

/** A record's level, for the rows on Data health; undefined for kinds without levels. */
export function levelOf(kind: DataKind, key: string): Level | undefined {
  if (kind === 'airport') return airportLevel(key);
  if (kind === 'airline') return AIRLINE_FULL[key] ? 'full' : 'listed';
  if (kind === 'country') return countryLevel(key);
  if (kind === 'hotel-brand') return groupFull(key) ? 'full' : 'listed';
  if (kind === 'hotel-sub-brand') return subBrandConfidence(key) === 'unverified' ? 'listed' : 'short';
  if (kind === 'lounge') {
    const l = BUILT_IN_LOUNGES.find((x) => x.id === key);
    return l ? (loungeConfidence(l) === 'unverified' ? 'hidden' : 'listed') : undefined;
  }
  return undefined;
}

/**
 * The level a kind is finished at: the size its pages deserve. Lounges need the practical facts, not a long
 * article; places pick their own size with placeSize(); everything else with levels ends at a full guide.
 * Hotel sub-brands are brands in their own right (Mark, 18 Dec 2026), so they end at a full guide too, as
 * long as the brand deserves (Ritz-Carlton long, a small brand shorter).
 */
export const TOP_LEVEL: Partial<Record<LevelGroup['kind'], Level>> = { lounge: 'short' };

/**
 * Done (Mark, 18 Dec 2026): the finish line every published record works towards. Verified (every fact
 * read on the listed pages, dated, at least one official), and for kinds that have levels, written at the
 * size it deserves (its top level). Kinds without levels (news, how-tos, comparisons, entry rules…) are
 * whole pieces already: verified is done.
 */
export function isDone(kind: DataKind, key: string, confidence: Confidence): boolean {
  if (confidence !== 'verified') return false;
  const level = levelOf(kind, key);
  if (level === undefined) return true;
  const order = LEVELS.indexOf(level);
  return level !== 'hidden' && level !== 'listed' && order >= LEVELS.indexOf(TOP_LEVEL[kind] ?? 'full');
}
