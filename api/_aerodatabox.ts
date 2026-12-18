/**
 * AeroDataBox calls (https://aerodatabox.com): every flight with a number on a day, with live status near the
 * day. Paid per call (2 units; API.Market Pro is $7.50/month for 5,000 units), so callers cache and cap.
 * Vercel env: AERODATABOX_KEY (API.Market, header x-api-market-key) or AERODATABOX_RAPIDAPI_KEY.
 * Used by api/flight-lookup.ts (Add flight) and api/flight-watch.ts (travel-day alerts).
 */
import type { AdbFlight } from '../src/lib/flight-status';

const MARKET_KEY = process.env.AERODATABOX_KEY ?? '';
const RAPID_KEY = process.env.AERODATABOX_RAPIDAPI_KEY ?? '';

export const aeroDataBoxReady = () => !!(MARKET_KEY || RAPID_KEY);

/** Flights with this number leaving on this local date. [] when there are none. Throws on other errors. */
export async function adbFlights(number: string, date: string): Promise<AdbFlight[]> {
  const path = `flights/number/${encodeURIComponent(number)}/${date}?withAircraftImage=false&withLocation=false&dateLocalRole=Departure`;
  const res = MARKET_KEY
    ? await fetch(`https://prod.api.market/api/v1/aedbx/aerodatabox/${path}`, { headers: { 'x-api-market-key': MARKET_KEY, accept: 'application/json' }, signal: AbortSignal.timeout(12_000) })
    : await fetch(`https://aerodatabox.p.rapidapi.com/${path}`, {
        headers: { 'X-RapidAPI-Key': RAPID_KEY, 'X-RapidAPI-Host': 'aerodatabox.p.rapidapi.com', accept: 'application/json' },
        signal: AbortSignal.timeout(12_000),
      });
  if (res.status === 204 || res.status === 404) return [];
  if (!res.ok) throw new Error(`aerodatabox ${res.status}`);
  const text = await res.text();
  if (!text.trim()) return [];
  const raw = JSON.parse(text) as AdbFlight[] | AdbFlight;
  return Array.isArray(raw) ? raw : [raw];
}
