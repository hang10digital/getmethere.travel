/**
 * How busy each airport is (passengers a year, from Wikidata) and the full list of airports that get a
 * page: every airport with an IATA code and scheduled passenger flights in the bundled lists (~4,000).
 */
import { AIRPORT_PASSENGERS } from './airport-rank-data';
import { AIRPORTS } from './airports-data';
import { AIRPORT_ZONES } from './airport-zones-data';

export type Passengers = { /** Passengers a year. */ count: number; /** The year it's from, when known. */ year?: number };

let pax: Map<string, Passengers> | null = null;
function paxMap(): Map<string, Passengers> {
  if (pax) return pax;
  pax = new Map();
  for (const line of AIRPORT_PASSENGERS.split('\n')) {
    const [code, k, year] = line.split('|');
    if (code && k) pax.set(code, { count: Number(k) * 1000, year: year ? Number(year) : undefined });
  }
  return pax;
}

/** Passengers a year at an airport, when Wikidata knows. */
export const airportPassengers = (code: string): Passengers | undefined => paxMap().get(code.toUpperCase());

/** "25.3 million", "840,000", "12,000". */
export function passengersLabel(p: Passengers): string {
  if (p.count >= 1_000_000) return `${(p.count / 1_000_000).toFixed(p.count >= 10_000_000 ? 0 : 1)} million`;
  return (Math.round(p.count / 1000) * 1000).toLocaleString('en-US');
}

/** "25M", "8.4M", "840K", "12K": for tiles. */
export function passengersShort(p: Passengers): string {
  if (p.count >= 10_000_000) return `${Math.round(p.count / 1_000_000)}M`;
  if (p.count >= 1_000_000) return `${(p.count / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  return `${Math.max(1, Math.round(p.count / 1000))}K`;
}

let codes: string[] | null = null;
/** Every airport code with a page, in no particular order. */
export function allAirportCodes(): string[] {
  if (codes) return codes;
  const set = new Set<string>();
  for (const line of AIRPORTS.split('\n')) {
    const code = line.split('|')[1];
    if (code && /^[A-Z]{3}$/.test(code)) set.add(code);
  }
  for (const line of AIRPORT_ZONES.split('\n')) {
    const code = line.split('|')[0];
    if (code && /^[A-Z]{3}$/.test(code)) set.add(code);
  }
  return (codes = [...set]);
}
