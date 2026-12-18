/**
 * How busy each airport is (passengers a year, from Wikidata). The full list of airports that get a page is in
 * airport-codes.ts (it reads the big airport lists, so it stays out of pages that only show passenger counts).
 */
import { AIRPORT_PASSENGERS } from './airport-rank-data';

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
