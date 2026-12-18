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
import { COUNTRY_GUIDE_SEEDS } from './country-guides-data';
import { countryHref } from './country-links';
import { loungeConfidence, type DataKind } from './data-trust';
import { HOTEL_BRANDS } from './hotel-brand-data';
import { groupFull } from './hotel-group-guide-full';
import { brandSlug, subBrandConfidence } from './hotel-brands';
import { SUB_BRANDS } from './hotel-sub-brand-data';
import type { Confidence } from './source-tiers';
import { BUILT_IN_LOUNGES } from './lounges';

export type Level = 'hidden' | 'listed' | 'short' | 'full';
export const LEVELS: Level[] = ['listed', 'short', 'full', 'hidden'];
export const LEVEL_LABEL: Record<Level, string> = { hidden: 'Hidden', listed: 'Listed', short: 'Short guide', full: 'Full guide' };

export type LevelItem = { key: string; label: string; path: string; level: Level; /** Why it's next: "84M passengers". */ why?: string };
export type LevelGroup = { kind: DataKind; label: string; counts: Record<Level, number>; total: number; next: LevelItem[] };

const zero = (): Record<Level, number> => ({ hidden: 0, listed: 0, short: 0, full: 0 });

function group(kind: DataKind, label: string, items: LevelItem[], rank: (i: LevelItem) => number): LevelGroup {
  const counts = zero();
  for (const i of items) counts[i.level] += 1;
  // Next up: the lowest level first (hidden, then listed, then short), busiest first within it.
  const order: Record<Level, number> = { hidden: 0, listed: 1, short: 2, full: 3 };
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

let memo: LevelGroup[] | null = null;
/** Counts and next-up lists for every kind that has levels. */
export function contentLevels(): LevelGroup[] {
  return (memo ??= [airports(), lounges(), airlines(), hotels(), countries()]);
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
 * Done (Mark, 18 Dec 2026): the finish line every published record works towards. Verified (every fact
 * read on the listed pages, dated, at least one official), and for kinds that have levels, a full guide.
 * Kinds without levels (news, how-tos, comparisons, entry rules…) are whole pieces already: verified is done.
 */
export function isDone(kind: DataKind, key: string, confidence: Confidence): boolean {
  if (confidence !== 'verified') return false;
  const level = levelOf(kind, key);
  return level === undefined || level === 'full';
}
