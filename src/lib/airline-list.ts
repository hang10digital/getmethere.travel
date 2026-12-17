/**
 * The basic airline list (airline-list-data.ts), parsed. Pure, with no other imports, so the airport
 * guide, the airline guide and the API can all use it.
 */
import { AIRLINE_LIST, AIRLINE_LIST_CHECKED } from './airline-list-data';

export type ListedAirline = {
  code: string;
  icao?: string;
  name: string;
  alliance?: 'star' | 'oneworld' | 'skyteam';
  country?: string;
  hubs: string[];
  loyalty?: string;
  kind: 'full' | 'low';
  site?: string;
  /** Wikidata item the facts came from ("Q153571"). */
  wikidata: string;
  founded?: string;
};

export { AIRLINE_LIST_CHECKED };

let rows: Map<string, ListedAirline> | null = null;
function listRows(): Map<string, ListedAirline> {
  if (rows) return rows;
  rows = new Map();
  for (const line of AIRLINE_LIST.split('\n')) {
    const [code, icao, name, alliance, country, hubs, loyalty, kind, site, wikidata, founded] = line.split('|').map((s) => s.trim());
    if (!code) continue;
    rows.set(code, {
      code,
      icao: icao || undefined,
      name,
      alliance: (alliance || undefined) as ListedAirline['alliance'],
      country: country || undefined,
      hubs: hubs ? hubs.split(/\s+/) : [],
      loyalty: loyalty || undefined,
      kind: kind === 'low' ? 'low' : 'full',
      site: site || undefined,
      wikidata,
      founded: founded || undefined,
    });
  }
  return rows;
}

/** A basic-list airline by IATA code. */
export const listedAirline = (code: string): ListedAirline | undefined => listRows().get(code);

/** Basic-list airlines in list order. */
export const listedAirlineCodes = (): string[] => [...listRows().keys()];

/** The airline's Wikidata page, the source of its basic facts. */
export const wikidataUrl = (id: string) => `https://www.wikidata.org/wiki/${id}`;
