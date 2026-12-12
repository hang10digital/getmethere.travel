/**
 * GET /api/fares?origin=SAN[&destination=LIS][&currency=usd]
 *
 * Cheap round-trip fares from an airport or city, from the Aviasales Data API (prices found in
 * searches over the last few days, so they are recent but not live). With no origin, the visitor's
 * nearest airport is worked out from their IP. Answers are cached on Vercel's CDN for an hour, so the
 * API is called at most once an hour per origin.
 */
import { API, clientIp, json, MARKER, nameOf, referenceList, TOKEN } from './_travelpayouts';

type Row = {
  origin: string;
  destination: string;
  origin_airport: string;
  destination_airport: string;
  price: number;
  airline: string;
  flight_number: string;
  departure_at: string;
  return_at?: string;
  transfers: number;
  return_transfers?: number;
  duration?: number;
  link: string;
};

type Latest = { destination: string; value: number };

/**
 * What a round trip to each destination usually costs: the median of the fares travellers found
 * over this year and next (Aviasales get_latest_prices). Only routes with enough fares to be fair.
 */
async function usualPrices(origin: string, currency: string): Promise<Map<string, number>> {
  const year = new Date().getUTCFullYear();
  const pages = await Promise.all(
    [year, year + 1].map(async (y) => {
      const q = new URLSearchParams({ origin, currency, period_type: 'year', beginning_of_period: String(y), one_way: 'false', sorting: 'route', limit: '1000', page: '1', token: TOKEN });
      try {
        const res = await fetch(`${API}/aviasales/v3/get_latest_prices?${q}`);
        const body = (await res.json()) as { data?: Latest[] };
        return res.ok ? (body.data ?? []) : [];
      } catch {
        return [];
      }
    }),
  );
  const by = new Map<string, number[]>();
  for (const r of pages.flat()) if (r.value > 0) by.set(r.destination, [...(by.get(r.destination) ?? []), r.value]);
  const usual = new Map<string, number>();
  for (const [dest, values] of by) {
    if (values.length < 8) continue;
    values.sort((a, b) => a - b);
    usual.set(dest, values[Math.floor(values.length / 2)]);
  }
  return usual;
}

export type Fare = {
  id: string;
  from: string;
  fromCity: string;
  to: string;
  toCity: string;
  country: string;
  countryCode: string;
  airline: string;
  airlineCode: string;
  stops: number;
  price: number;
  /** The route's usual round-trip fare, when we know it and this fare (with at most one stop) is at least 10% below. */
  usual?: number;
  depart: string;
  /** Empty for a one-way fare. */
  return: string;
  /** Aviasales search for these dates, with our marker. */
  link: string;
};

const IATA = /^[A-Z]{3}$/;

async function nearestAirport(request: Request): Promise<string | undefined> {
  const ip = clientIp(request);
  try {
    const res = await fetch(`https://www.travelpayouts.com/whereami?locale=en${ip ? `&ip=${encodeURIComponent(ip)}` : ''}`);
    if (!res.ok) return;
    const body = (await res.json()) as { iata?: string };
    return body.iata && IATA.test(body.iata) ? body.iata : undefined;
  } catch {
    return;
  }
}

export async function GET(request: Request): Promise<Response> {
  if (!TOKEN) return json({ fares: [], error: 'not-configured' }, 0, 503);
  const params = new URL(request.url).searchParams;
  const asked = params.get('origin')?.toUpperCase();
  const destination = params.get('destination')?.toUpperCase();
  const currency = (params.get('currency') ?? 'usd').toLowerCase().replace(/[^a-z]/g, '').slice(0, 3) || 'usd';
  const origin = asked && IATA.test(asked) ? asked : await nearestAirport(request);
  if (!origin) return json({ fares: [], error: 'no-origin' }, 300);

  const q = new URLSearchParams({
    origin,
    currency,
    sorting: 'price',
    direct: 'false',
    one_way: 'false',
    unique: destination ? 'false' : 'true',
    limit: '100',
    page: '1',
    token: TOKEN,
  });
  if (destination && IATA.test(destination)) q.set('destination', destination);

  let rows: Row[] = [];
  try {
    const res = await fetch(`${API}/aviasales/v3/prices_for_dates?${q}`, { headers: { 'Accept-Encoding': 'gzip' } });
    const body = (await res.json()) as { success?: boolean; data?: Row[]; error?: string };
    if (!res.ok || body.success === false) return json({ fares: [], origin, error: body.error ?? `status ${res.status}` }, 60, 502);
    rows = body.data ?? [];
  } catch (e) {
    return json({ fares: [], origin, error: (e as Error).message }, 0, 502);
  }

  const [cities, airlines, countries, usual] = await Promise.all([
    referenceList('cities'),
    referenceList('airlines'),
    referenceList('countries'),
    destination ? Promise.resolve(new Map<string, number>()) : usualPrices(origin, currency),
  ]);
  const fares: Fare[] = rows
    .filter((r) => r.price > 0 && r.departure_at)
    .map((r) => {
      const to = cities.get(r.destination);
      const country = countries.get(to?.country_code ?? '');
      const link = new URL(`https://www.aviasales.com${r.link}`);
      if (MARKER) link.searchParams.set('marker', MARKER);
      return {
        id: `${r.origin_airport}-${r.destination_airport}-${r.departure_at.slice(0, 10)}`,
        from: r.origin_airport,
        fromCity: nameOf(cities.get(r.origin)) || r.origin,
        to: r.destination_airport,
        toCity: nameOf(to) || r.destination,
        country: nameOf(country),
        countryCode: to?.country_code ?? '',
        airline: nameOf(airlines.get(r.airline)) || r.airline,
        airlineCode: r.airline,
        stops: Math.max(r.transfers ?? 0, r.return_transfers ?? 0),
        price: Math.round(r.price),
        usual: r.return_at && Math.max(r.transfers ?? 0, r.return_transfers ?? 0) <= 1 && (usual.get(r.destination) ?? 0) >= r.price / 0.9 ? Math.round(usual.get(r.destination)!) : undefined,
        depart: r.departure_at.slice(0, 10),
        return: (r.return_at ?? '').slice(0, 10),
        link: link.toString(),
      };
    });
  return json({ origin, originCity: nameOf(cities.get(origin)) || origin, currency, fares }, 3600);
}
