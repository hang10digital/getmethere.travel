/**
 * The full list of airports that get a page: every airport with an IATA code and scheduled passenger flights in
 * the bundled lists (~4,000). Its own file because it reads airport-zones-data (~65 KB gzip).
 */
import { AIRPORTS } from './airports-data';
import { AIRPORT_ZONES } from './airport-zones-data';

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
