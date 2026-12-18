/**
 * Airline pages: what we know about an airline, from bundled data only (no paid calls per view).
 * Guide airlines (airline-guide-data.ts) get a summary, hubs and loyalty program; the basic list
 * (airline-list-data.ts, from Wikidata) adds about 140 more major airlines with their codes, alliance,
 * hubs, program and website; any other airline in AIRLINE_NAMES still gets a simple page.
 */
import { AIRLINE_GUIDE } from './airline-guide-data';
import { listedAirline, listedAirlineCodes } from './airline-list';
import { AIRLINE_NAMES } from './airport-guide-data';
import { AIRLINE_PHOTOS } from './airline-photos-data';
import { commonsThumb } from './commons';
import { LOUNGES, type Lounge } from './lounges';
import { airlineFull } from './airline-guide-full';
import { isShown, readConfidence, withAddedSource } from './data-trust';
import type { Confidence } from './source-tiers';
import { ALLIANCE_NAMES, PROGRAMS, type Alliance, type Program } from './wallet';

export type AirlineInfo = {
  code: string;
  name: string;
  alliance?: Alliance;
  country?: string;
  /** Hub airports, biggest first, as IATA codes. */
  hubs: string[];
  /** Loyalty program's name ("MileagePlus"). */
  loyalty?: string;
  /** The wallet program, when people can add it to their wallet. */
  program?: Program;
  summary?: string;
  /** Has a written guide (airline-guide-data.ts). */
  inGuide: boolean;
  /** On the basic list (airline-list-data.ts): facts from Wikidata, no write-up yet. */
  basic: boolean;
  /** In the guide or on the basic list, so its alliance and hubs are known. */
  listed: boolean;
  icao?: string;
  /** Full-service or low-cost, for basic-list airlines (guide airlines: airline-guide-light.ts). */
  kind?: 'full' | 'low';
  site?: string;
  /** Wikidata item of a basic-list airline, its source. */
  wikidata?: string;
  founded?: string;
};

type Row = Omit<AirlineInfo, 'name' | 'program' | 'inGuide' | 'basic' | 'listed'>;

let rows: Map<string, Row> | null = null;
function guideRows(): Map<string, Row> {
  if (rows) return rows;
  rows = new Map();
  for (const line of AIRLINE_GUIDE.split('\n')) {
    const [code, alliance, country, hubs, loyalty, summary] = line.split('|').map((s) => s.trim());
    if (!code) continue;
    rows.set(code, {
      code,
      alliance: (alliance || undefined) as Alliance | undefined,
      country: country || undefined,
      hubs: hubs ? hubs.split(/\s+/) : [],
      loyalty: loyalty || undefined,
      summary: summary || undefined,
    });
  }
  return rows;
}

/** Guide airlines in list order. */
export const airlineGuideCodes = (): string[] => [...guideRows().keys()];

/** Every airline with a page of its own: the guide airlines first, then the basic list. */
export const airlineListCodes = (): string[] => [...airlineGuideCodes(), ...listedAirlineCodes().filter((c) => !guideRows().has(c))];

/**
 * How sure we are of an airline's guide (data-trust.ts). Full guides were written from the airline's own
 * pages, but only its home page is saved: sourced (verified needs the pages each fact was read on). The
 * short summaries were written without links: unverified, so the summary hides until the weekly re-check sources it. Alliance, hubs and program stay: other pages rely on them,
 * and they're first in the re-check queue.
 */
export const airlineConfidence = (code: string): Confidence => {
  const f = airlineFull(code);
  if (f?.read) return withAddedSource('airline', code, readConfidence(f.sources, f.read));
  return withAddedSource('airline', code, f?.site || listedAirline(code) ? 'sourced' : 'unverified');
};

const memo = new Map<string, AirlineInfo | null>();

/** Everything we know about an airline by its two-letter IATA code, or null when we don't know it. */
export function airlineInfo(raw: string | undefined | null): AirlineInfo | null {
  const code = (raw ?? '').trim().toUpperCase();
  if (!/^[A-Z0-9]{2}$/.test(code)) return null;
  if (memo.has(code)) return memo.get(code)!;
  const g = guideRows().get(code);
  // Full guides keep their own facts; short-guide airlines now take the sourced list facts (Level 1).
  const l = g && airlineFull(code) ? undefined : listedAirline(code);
  const name = AIRLINE_NAMES[code] ?? l?.name;
  if (!g && !l && !name) {
    memo.set(code, null);
    return null;
  }
  const info: AirlineInfo = {
    code,
    name: name ?? code,
    hubs: [],
    ...g,
    ...(l && { alliance: l.alliance, country: l.country, hubs: l.hubs, loyalty: l.loyalty, icao: l.icao, kind: l.kind, site: l.site, wikidata: l.wikidata, founded: l.founded }),
    summary: g?.summary && airlineFull(code) && isShown('airline', code, airlineConfidence(code)) ? g.summary : undefined,
    program: PROGRAMS.find((p) => p.kind === 'airline' && p.airline === code) ?? (code === 'KL' ? PROGRAMS.find((p) => p.id === 'flying-blue') : undefined),
    inGuide: !!g,
    basic: !!l,
    listed: !!(g || l),
  };
  memo.set(code, info);
  return info;
}

export const airlineHref = (code: string) => `/airlines/${code.toUpperCase()}` as const;

/** True when we can show a page for this airline code. */
export const hasAirlinePage = (code: string | undefined | null) => !!airlineInfo(code);

export const allianceLabel = (a?: Alliance) => (a ? ALLIANCE_NAMES[a] : 'No alliance');


/**
 * The airline's own lounges in our guide: names that start with the airline's name, plus the club
 * names that don't ("Admirals Club" is American's). ANA's lounges only count in Japan, since "ANA" is
 * also Portugal's airport operator.
 */
const LOUNGE_NAMES: Record<string, string[]> = {
  AA: ['admirals club', 'flagship'],
  UA: ['united club', 'united polaris'],
  DL: ['delta '],
  AS: ['alaska lounge'],
  JL: ['jal '],
  NH: ['ana '],
  QF: ['qantas'],
  CX: ['cathay'],
  TP: ['tap '],
  VS: ['virgin atlantic', 'virgin clubhouse'],
};

export function airlineLounges(a: AirlineInfo): Lounge[] {
  const starts = [...(LOUNGE_NAMES[a.code] ?? []), `${a.name.toLowerCase()} `];
  return LOUNGES.filter((l) => {
    const n = `${l.name.toLowerCase()} `;
    if (!starts.some((s) => n.startsWith(s))) return false;
    return a.code !== 'NH' || l.airport === 'HND' || l.airport === 'NRT';
  });
}

/** The airline whose lounge this is, if we know it. */
export function loungeAirline(l: Lounge): AirlineInfo | null {
  for (const code of airlineGuideCodes()) {
    const a = airlineInfo(code)!;
    if (airlineLounges(a).some((x) => x.id === l.id)) return a;
  }
  return null;
}

/** Lounges where the alliance's top status gets you in, not counting the airline's own. */
export function allianceLounges(a: AirlineInfo): Lounge[] {
  if (!a.alliance) return [];
  const own = new Set(airlineLounges(a).map((l) => l.id));
  return LOUNGES.filter((l) => l.status?.alliance === a.alliance && !own.has(l.id));
}

/** Airlines with a page, for the index: by alliance, then the rest. */
export function airlinesByAlliance(): { alliance?: Alliance; airlines: AirlineInfo[] }[] {
  const all = airlineListCodes().map((c) => airlineInfo(c)!);
  const groups: (Alliance | undefined)[] = ['star', 'oneworld', 'skyteam', undefined];
  return groups.map((alliance) => ({ alliance, airlines: all.filter((a) => a.alliance === alliance) }));
}

/** The airline's guide photo (its own plane, from Commons), with the photographer's credit. */
export function airlinePhoto(code: string): { url: string; credit: string; link: string } | null {
  const p = AIRLINE_PHOTOS[code];
  if (!p) return null;
  const name = encodeURIComponent(p.file.replace(/ /g, '_'));
  // Commons only serves thumbnails smaller than the original, so small originals are used as they are.
  const url = p.width > 1280 ? commonsThumb(p.file, p.path, 1280) : `https://upload.wikimedia.org/wikipedia/commons/${p.path}/${name}`;
  const credit = [p.artist, p.license].filter(Boolean).join(', ');
  return { url, credit: `${credit ? `${credit} ` : ''}via Wikimedia Commons`, link: `https://commons.wikimedia.org/wiki/File:${name}` };
}

/** Other airlines with a page in the same alliance, for "Alliance and partners". */
export const allianceMates = (a: AirlineInfo): AirlineInfo[] =>
  a.alliance ? airlineListCodes().filter((c) => c !== a.code).map((c) => airlineInfo(c)!).filter((x) => x.alliance === a.alliance) : [];
