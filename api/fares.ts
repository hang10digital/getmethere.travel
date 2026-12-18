/**
 * GET /api/fares?origin=SAN[&destination=LIS][&currency=usd]
 *
 * Cheap round-trip fares from an airport or city (api/_fares.ts). With no origin, the visitor's nearest
 * airport is worked out from their IP. Without a destination it searches every airport in the city, up to 1,000
 * destinations, plus Aviasales' special offers (fetchFares `wide`). Answers are cached on Vercel's CDN for an hour, so the API is called
 * at most once an hour per origin.
 */
import { fetchFares, IATA, nearestAirport } from './_fares';
import { json, TOKEN } from './_travelpayouts';

export type { Fare } from './_fares';

export async function GET(request: Request): Promise<Response> {
  if (!TOKEN) return json({ fares: [], error: 'not-configured' }, 0, 503);
  const params = new URL(request.url).searchParams;
  const asked = params.get('origin')?.toUpperCase();
  const destination = params.get('destination')?.toUpperCase();
  const currency = (params.get('currency') ?? 'usd').toLowerCase().replace(/[^a-z]/g, '').slice(0, 3) || 'usd';
  const origin = asked && IATA.test(asked) ? asked : await nearestAirport(request);
  if (!origin) return json({ fares: [], error: 'no-origin' }, 300);
  const a = await fetchFares(origin, destination, currency, { wide: true });
  if ('error' in a) return json({ fares: [], origin: a.origin, error: a.error }, a.status === 502 ? 60 : 0, a.status);
  return json(a, 3600);
}
