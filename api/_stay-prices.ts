/**
 * Real hotel prices for the trip cost estimator (api/live-info.ts?kind=stay-prices, Ask AI trip_cost): a typical
 * price per night in US dollars from bookings in a city (fair_price_samples, last two years). Only a count and
 * one number leave this file.
 *
 * Guards against typos, odd bookings and small samples (cleanStayPrices, pure so it can be tested):
 * - Prices are read from booking confirmations, never typed, and each booking is stored once (source_ref).
 * - Absurd prices (under $5 or over $20,000 a night) are dropped.
 * - With our own estimate for the city as a guide, anything over 5× or under ¼ of it is dropped.
 * - One sample per hotel and check-in date, so a group booking several rooms counts once.
 * - The middle price (median), not the average; from 20 bookings the top and bottom 10% are trimmed first.
 * - At least MIN_SAMPLES bookings from MIN_HOTELS different hotels before real data is used at all.
 * - Then eased in: weight n / (n + MIN_SAMPLES) on the real price, the rest on our estimate, so 10 bookings
 *   count half and 90 count 90%.
 */
import { supabaseConfig } from './_profile';
import { convertWith, fetchRates } from './_rates';

/** Bookings needed before a city's real hotel price is used. */
export const MIN_SAMPLES = 10;
/** Different hotels needed, so one group trip can't set a city's price. */
export const MIN_HOTELS = 3;

type Sample = { usd: number; hotel: string; checkin: string };

/** The typical nightly price from samples, or null when there aren't enough good ones. `guess` = our estimate. */
export function cleanStayPrices(samples: Sample[], guess: number | null): { count: number; hotels: number; median: number | null; blended: number | null } {
  const seen = new Set<string>();
  const kept = samples.filter((s) => {
    if (!(s.usd > 5 && s.usd < 20000)) return false;
    if (guess && (s.usd > guess * 5 || s.usd < guess / 4)) return false;
    const k = `${s.hotel.trim().toLowerCase()}|${s.checkin}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const hotels = new Set(kept.map((s) => s.hotel.trim().toLowerCase())).size;
  if (kept.length < MIN_SAMPLES || hotels < MIN_HOTELS) return { count: kept.length, hotels, median: null, blended: null };
  let sorted = kept.map((s) => s.usd).sort((a, b) => a - b);
  if (sorted.length >= 20) {
    const cut = Math.floor(sorted.length * 0.1);
    sorted = sorted.slice(cut, sorted.length - cut);
  }
  const mid = sorted.length >> 1;
  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  const w = kept.length / (kept.length + MIN_SAMPLES);
  const blended = guess ? w * median + (1 - w) * guess : median;
  return { count: kept.length, hotels, median: Math.round(median), blended: Math.round(blended) };
}

export async function stayPrices(city: string, guess: number | null): Promise<{ count: number; median: number | null } | null> {
  const c = supabaseConfig();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!c || !key) return null;
  const since = new Date(Date.now() - 730 * 864e5).toISOString().slice(0, 10);
  const like = encodeURIComponent(`*${city.replace(/[*,()%]/g, ' ').trim()}*`);
  const res = await fetch(`${c.url}/rest/v1/fair_price_samples?select=nightly,currency,place_name,checkin&kind=eq.stay&city=ilike.${like}&checkin=gte.${since}&limit=2000`, {
    headers: { apikey: key, authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  if (!res) return null;
  // Before price-watch.sql has run the table is missing: treat it as no bookings yet.
  if (!res.ok) return { count: 0, median: null };
  const rows = (await res.json()) as { nightly: number | string; currency: string; place_name: string; checkin: string }[];
  const rates = rows.some((r) => r.currency !== 'USD') ? await fetchRates() : null;
  const samples = rows.flatMap((r) => {
    const usd = r.currency === 'USD' ? Number(r.nightly) : rates ? convertWith(rates, Number(r.nightly), r.currency, 'USD') : null;
    return usd == null ? [] : [{ usd, hotel: r.place_name ?? '', checkin: r.checkin }];
  });
  const out = cleanStayPrices(samples, guess);
  // `median` here is what the estimator uses: the eased-in price.
  return { count: out.count, median: out.blended };
}
