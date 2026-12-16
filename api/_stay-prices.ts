/**
 * Real hotel prices for the trip cost estimator (api/live-info.ts?kind=stay-prices, Ask AI trip_cost): the median
 * price per night in US dollars from bookings in a city (fair_price_samples, last two years). Only a count and a
 * median leave this file, and the median only once MIN_SAMPLES bookings match.
 */
import { supabaseConfig } from './_profile';
import { convertWith, fetchRates } from './_rates';

/** Bookings needed before a city's real hotel price replaces our guess. */
export const MIN_SAMPLES = 10;

export async function stayPrices(city: string): Promise<{ count: number; median: number | null } | null> {
  const c = supabaseConfig();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!c || !key) return null;
  const since = new Date(Date.now() - 730 * 864e5).toISOString().slice(0, 10);
  const like = encodeURIComponent(`*${city.replace(/[*,()%]/g, ' ').trim()}*`);
  const res = await fetch(`${c.url}/rest/v1/fair_price_samples?select=nightly,currency&kind=eq.stay&city=ilike.${like}&checkin=gte.${since}&limit=2000`, {
    headers: { apikey: key, authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  if (!res) return null;
  // Before price-watch.sql has run the table is missing: treat it as no bookings yet.
  if (!res.ok) return { count: 0, median: null };
  const rows = (await res.json()) as { nightly: number | string; currency: string }[];
  const rates = rows.some((r) => r.currency !== 'USD') ? await fetchRates() : null;
  const usd = rows
    .map((r) => (r.currency === 'USD' ? Number(r.nightly) : rates ? convertWith(rates, Number(r.nightly), r.currency, 'USD') : null))
    .filter((n): n is number => n != null && n > 5 && n < 20000)
    .sort((a, b) => a - b);
  if (usd.length < MIN_SAMPLES) return { count: usd.length, median: null };
  const mid = usd.length >> 1;
  const median = usd.length % 2 ? usd[mid] : (usd[mid - 1] + usd[mid]) / 2;
  return { count: usd.length, median: Math.round(median) };
}
