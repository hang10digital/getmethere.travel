/**
 * GET /api/rates
 *
 * Today's exchange rates for the currency converter, all per 1 euro (api/_rates.ts). One answer for
 * everyone, cached on Vercel's CDN for 6 hours, so the free rate sources are called a few times a day.
 */
import { fetchRates } from './_rates';
import { json } from './_travelpayouts';

export async function GET(): Promise<Response> {
  const rates = await fetchRates();
  if (!rates) return json({ error: 'unavailable' }, 120, 502);
  return json(rates, 6 * 3600);
}
