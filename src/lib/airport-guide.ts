/**
 * Airport pages: what we know about an airport, from bundled data only (no paid calls per view).
 * Guide airports (airport-guide-data.ts) get a summary, getting-into-town line and home airlines;
 * every other airport with scheduled flights still gets a simple page from the bundled lists.
 */
import { AIRLINE_CODES, airportDetail, type AirportDetail, type AirportPhoto } from './airport-details-data';
import { AIRLINE_NAMES, GUIDE, GUIDE_CITIES, GUIDE_NAMES } from './airport-guide-data';
import { listedAirline } from './airline-list';
import { AIRPORT_PHOTOS } from './airport-photos-data';
import { airportPassengers, type Passengers } from './airport-rank';
import { cityAirport } from './airport-to-city';
import { airportByCode as zoneAirport } from './flight-times';
import { airportWhere, sameCityAirports } from './geo';
import { isShown, withAddedSource } from './data-trust';
import type { Continent } from './places';
import type { Confidence } from './source-tiers';
import './geo-now';
import { airportHref } from './page-links';

/**
 * How sure we are of an airport's written guide (data-trust.ts). Full guides were written from the airport's
 * own site, but only its home page is saved with them: sourced (verified needs the pages each fact was
 * read on). Every other airport page is a Level 1 listing built from sourced open data (see below).
 */
export const airportConfidence = (code: string): Confidence =>
  // The full guide saves only the airport's home page, not the pages each fact was read on: sourced. Every
  // other airport page is Level 1 (content-levels.ts): only facts from OurAirports and Wikidata, plus the
  // into-town ways read on operator pages (airport-to-city.ts), so sourced too. A hand-written summary or
  // into-town line still in airport-guide-data.ts has no source and stays hidden (HIDE_UNVERIFIED).
  withAddedSource('airport', code, 'sourced');

/** True when a hand-written guide line (summary, into town) may show: only once a source is saved for it. */
const guideTextShown = (code: string) => !!airportDetail(code) || isShown('airport', code, withAddedSource('airport', code, 'unverified'));

export type AirportInfo = {
  code: string;
  name: string;
  /** The city travellers mean: "Tokyo" for NRT, "Kuala Lumpur" for KUL. */
  city: string;
  /** The state or province, where people say it (US, Canada, Australia…). */
  region?: string;
  country?: string;
  continent?: Continent;
  /** IANA time zone, when known. */
  tz?: string;
  /** In the hand-written short guide (one of the ~110 busiest). */
  inGuide: boolean;
  summary?: string;
  toTown?: string;
  /** Airlines based here, biggest first, as IATA codes. */
  airlines: string[];
  /** 3 large, 2 medium, 1 small. */
  size: number;
  /** Passengers a year, when Wikidata knows (airport-rank-data.ts). */
  passengers?: Passengers;
  /** Has a full written guide (airport-details-data.ts). */
  fullGuide: boolean;
};

type GuideRow = { code: string; airlines: string[]; summary?: string; toTown?: string };

let guide: Map<string, GuideRow> | null = null;
function guideRows(): Map<string, GuideRow> {
  if (guide) return guide;
  guide = new Map();
  for (const line of GUIDE.split('\n')) {
    const [code, airlines, summary, toTown] = line.split('|').map((s) => s.trim());
    if (code) guide.set(code, { code, airlines: airlines ? airlines.split(/\s+/) : [], summary: summary || undefined, toTown: toTown || undefined });
  }
  return guide;
}

/** Guide airports in list order (busiest first). */
export const guideCodes = (): string[] => [...guideRows().keys()];

const memo = new Map<string, AirportInfo | null>();

/** Everything we know about an airport by its IATA code, or null when it isn't one with scheduled flights. */
export function airportInfo(raw: string | undefined): AirportInfo | null {
  const code = (raw ?? '').trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(code)) return null;
  if (memo.has(code)) return memo.get(code)!;
  const where = airportWhere(code);
  const zone = zoneAirport(code);
  if (!where && !zone) {
    memo.set(code, null);
    return null;
  }
  const g = guideRows().get(code);
  const showText = guideTextShown(code);
  const full = !!airportDetail(code);
  const info: AirportInfo = {
    code,
    name: GUIDE_NAMES[code] ?? zone?.name ?? `${where?.city ?? code} Airport`,
    city: GUIDE_CITIES[code] ?? zone?.city ?? where?.city ?? code,
    region: where?.region,
    country: where?.country,
    continent: where?.continent,
    tz: zone?.tz,
    inGuide: !!g,
    summary: showText ? g?.summary : undefined,
    // Into town: the hand line once sourced, else the best way read on operator pages (airport-to-city.ts).
    toTown: (showText ? g?.toTown : undefined) ?? cityAirport(code)?.best,
    // The guide's airline lists were checked only for the full guides; elsewhere the page uses Wikidata's hubs.
    airlines: full ? (g?.airlines ?? []) : [],
    size: where?.size ?? 2,
    passengers: airportPassengers(code),
    fullGuide: full,
  };
  memo.set(code, info);
  return info;
}

export { airportHref };

/** True when we can show a page for this code. */
export const hasAirportPage = (code: string | undefined) => !!airportInfo(code);

/** "San Diego, California, United States". */
export const airportPlace = (a: AirportInfo) => [a.city, a.region !== a.city ? a.region : '', a.country].filter(Boolean).join(', ');

export const airlineLabel = (code: string) => AIRLINE_NAMES[code] ?? listedAirline(code)?.name ?? code;

/** The other airports in the same city: JFK → EWR, LGA. */
export const otherAirports = (code: string): AirportInfo[] =>
  sameCityAirports(code)
    .filter((c) => c !== code.toUpperCase())
    .map((c) => airportInfo(c))
    .filter((a): a is AirportInfo => !!a);

/** The local time at the airport as "14:30", for formatTime(). */
export function localTime(tz: string | undefined, now = new Date()): string | null {
  if (!tz) return null;
  try {
    return new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now);
  } catch {
    return null;
  }
}

export type { AirportDetail, AirportPhoto };

/** The full guide for the airports we've written one for (airport-details-data.ts). */
export const airportDetailFor = (code: string): AirportDetail | undefined => airportDetail(code);

/** The hero photo: the full guide's own pick, else the checked Wikidata photo, else none. */
export const airportPhoto = (code: string): AirportPhoto | undefined => airportDetail(code)?.photo ?? AIRPORT_PHOTOS[code.toUpperCase()];

/** A Commons photo at a width Wikimedia caches, and its page for the credit link. */
export function commonsUrl(p: AirportPhoto, width = 1280): string {
  const f = encodeURIComponent(p.file.replace(/ /g, '_'));
  return `https://upload.wikimedia.org/wikipedia/commons/thumb/${p.path}/${f}/${width}px-${f}`;
}
export const commonsPage = (p: AirportPhoto) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(p.file.replace(/ /g, '_'))}`;

/** An airline's IATA code from its name, for its logo and page; undefined for small airlines we don't map. */
export const airlineCodeOf = (name: string): string | undefined => AIRLINE_CODES[name];
