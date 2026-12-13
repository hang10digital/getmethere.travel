/**
 * GET /api/flight-search?from=SAN&to=ATL&depart=2027-01-15[&return=2027-01-22][&adults=2][&cabin=business]
 *   Every flight on a route and date, like Google Flights: times, duration, stops, airline, price.
 * GET /api/flight-search?book=<id>
 *   Where to buy one of those flights on the airline's own site (only fetched when someone taps it).
 *
 * Live fares come from Ignav (https://ignav.com/docs) when the Vercel env var IGNAV_API_KEY is set.
 * Ignav charges per successful request (about $2 per 1,000), so each answer is cached on Vercel's CDN
 * for 30 minutes (Ignav's own reuse window): the same route and dates cost one request per half hour.
 * Without a key, or if Ignav fails, the fares found in Aviasales searches over the last few days are
 * used instead (free, but only flights someone searched recently).
 *
 * We never sell tickets: "Book" opens an Aviasales search for the same dates with our marker (so we
 * earn the commission), and "Airline site" opens the airline's page for that exact flight.
 */
import { API, json, MARKER, nameOf, referenceList, TOKEN } from './_travelpayouts';

const IGNAV_KEY = process.env.IGNAV_API_KEY ?? '';
const IGNAV = 'https://ignav.com/api';
/** Seconds the same search is shared from the CDN. */
const CACHE = 30 * 60;

export type SearchLeg = {
  from: string;
  to: string;
  /** Local times at each end, "2027-01-15T06:05". Arrival is unknown for recent (Aviasales) fares. */
  depart: string;
  arrive?: string;
  /** Whole journey, layovers included. */
  minutes?: number;
  stops: number;
  /** Airports the traveller changes planes at. */
  via: string[];
  /** "DL 1234", one per flight. */
  flights: string[];
  aircraft?: string;
};

export type SearchFlight = {
  id: string;
  price: number;
  currency: string;
  airline: string;
  /** Two-letter code of the main airline, for its logo. Empty when the trip mixes airlines. */
  airlineCode: string;
  out: SearchLeg;
  back?: SearchLeg;
  /** Aviasales search for these dates, with our marker. */
  link: string;
  /** Ignav's id, for the airline's own booking page. */
  bookId?: string;
};

export type Cabin = 'economy' | 'premium_economy' | 'business' | 'first';
const CABINS: Cabin[] = ['economy', 'premium_economy', 'business', 'first'];
/** Aviasales' class letter in a search link: none for economy, w comfort, c business, f first. */
const AVIA_CLASS: Record<Cabin, string> = { economy: '', premium_economy: 'w', business: 'c', first: 'f' };

/** Who's flying and in which cabin. Ignav prices the whole party; recent fares are one adult, economy. */
export type Party = { adults: number; cabin: Cabin };

export type SearchAnswer = {
  /** live = Ignav; recent = fares found in Aviasales searches over the last few days. */
  source: 'live' | 'recent';
  /** The party and cabin the prices are for (recent fares are always one adult in economy). */
  adults?: number;
  cabin?: Cabin;
  from: string;
  to: string;
  depart: string;
  return?: string;
  flights: SearchFlight[];
  observedAt?: string;
  error?: string;
};

const IATA = /^[A-Z]{3}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** "SAN1501ATL2201c2" style Aviasales search (class letter, then adults), with our marker. */
function aviasalesLink(from: string, to: string, depart: string, ret: string | undefined, party: Party) {
  const ddmm = (iso: string) => `${iso.slice(8, 10)}${iso.slice(5, 7)}`;
  const url = new URL(`https://www.aviasales.com/search/${from}${ddmm(depart)}${to}${ret ? ddmm(ret) : ''}${AVIA_CLASS[party.cabin]}${party.adults}`);
  if (MARKER) url.searchParams.set('marker', MARKER);
  return url.toString();
}

/** Today in UTC, less a day, so it is never "the past" anywhere in the world. */
function earliestDay() {
  return new Date(Date.now() - 864e5).toISOString().slice(0, 10);
}

// ---------- Ignav ----------

type IgnavSegment = {
  marketing_carrier_code: string | null;
  flight_number: string | null;
  operating_carrier_name: string | null;
  departure_airport: string;
  departure_time_local: string;
  arrival_airport: string;
  arrival_time_local: string;
  duration_minutes: number;
  aircraft: string | null;
};
type IgnavLeg = { carrier: string | null; duration_minutes: number | null; segments: IgnavSegment[] };
type IgnavItinerary = {
  price: { amount: number; currency: string; status: string };
  outbound: IgnavLeg;
  inbound?: IgnavLeg | null;
  has_mixed_carriers?: boolean | null;
  ignav_id: string;
};

const minute = (t: string) => t.slice(0, 16);

function ignavLeg(leg: IgnavLeg): SearchLeg | null {
  const segs = leg.segments ?? [];
  if (!segs.length) return null;
  const first = segs[0];
  const last = segs[segs.length - 1];
  const aircraft = [...new Set(segs.map((s) => s.aircraft).filter(Boolean))].join(', ');
  return {
    from: first.departure_airport,
    to: last.arrival_airport,
    depart: minute(first.departure_time_local),
    arrive: minute(last.arrival_time_local),
    minutes: leg.duration_minutes ?? undefined,
    stops: segs.length - 1,
    via: segs.slice(1).map((s) => s.departure_airport),
    flights: segs.map((s) => [s.marketing_carrier_code, s.flight_number].filter(Boolean).join(' ')).filter(Boolean),
    aircraft: aircraft || undefined,
  };
}

async function ignavSearch(from: string, to: string, depart: string, ret: string | undefined, party: Party): Promise<SearchAnswer> {
  const res = await fetch(`${IGNAV}/fares/${ret ? 'round-trip' : 'one-way'}`, {
    method: 'POST',
    headers: { 'X-Api-Key': IGNAV_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ origin: from, destination: to, departure_date: depart, ...(ret ? { return_date: ret } : {}), adults: party.adults, cabin_class: party.cabin, market: 'US' }),
  });
  if (!res.ok) throw new Error(`ignav ${res.status}`);
  const body = (await res.json()) as { itineraries?: IgnavItinerary[]; observed_at?: string | null };
  const link = aviasalesLink(from, to, depart, ret, party);
  const flights: SearchFlight[] = [];
  for (const it of body.itineraries ?? []) {
    const out = ignavLeg(it.outbound);
    if (!out || !(it.price?.amount > 0)) continue;
    const back = it.inbound ? (ignavLeg(it.inbound) ?? undefined) : undefined;
    const codes = new Set([...it.outbound.segments, ...(it.inbound?.segments ?? [])].map((s) => s.marketing_carrier_code).filter(Boolean));
    const mixed = !!it.has_mixed_carriers || codes.size > 1;
    flights.push({
      id: it.ignav_id,
      price: Math.round(it.price.amount),
      currency: it.price.currency || 'USD',
      airline: it.outbound.carrier || it.outbound.segments[0]?.operating_carrier_name || [...codes][0] || '',
      airlineCode: mixed ? '' : ([...codes][0] ?? ''),
      out,
      back,
      link,
      bookId: it.ignav_id,
    });
  }
  return { source: 'live', adults: party.adults, cabin: party.cabin, from, to, depart, return: ret, flights, observedAt: body.observed_at ?? undefined };
}

type IgnavLink = { provider_name?: string; provider_type?: string; fare_name?: string; price?: { amount: number; currency: string }; url: string };

async function ignavBooking(id: string): Promise<Response> {
  const res = await fetch(`${IGNAV}/fares/booking-links`, {
    method: 'POST',
    headers: { 'X-Api-Key': IGNAV_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ ignav_id: id }),
  });
  if (!res.ok) return json({ links: [], error: `ignav ${res.status}` }, 0, res.status === 404 ? 404 : 502);
  const body = (await res.json()) as { booking_options?: { links?: IgnavLink[] }[] };
  const links = (body.booking_options ?? [])
    .flatMap((o) => o.links ?? [])
    .filter((l) => l.url)
    .map((l) => ({
      provider: l.provider_name ?? '',
      airline: l.provider_type === 'airline',
      fare: l.fare_name ?? '',
      price: l.price?.amount,
      url: /^https?:\/\//.test(l.url) ? l.url : `https://${l.url}`,
    }));
  return json({ links }, 0);
}

// ---------- Aviasales (fallback) ----------

type AviaRow = {
  origin_airport: string;
  destination_airport: string;
  price: number;
  airline: string;
  flight_number: string | number;
  departure_at: string;
  return_at?: string;
  transfers: number;
  return_transfers?: number;
  duration_to?: number;
  duration_back?: number;
};

async function aviasalesSearch(from: string, to: string, depart: string, ret: string | undefined, party: Party): Promise<SearchAnswer> {
  const q = new URLSearchParams({
    origin: from,
    destination: to,
    departure_at: depart,
    one_way: ret ? 'false' : 'true',
    direct: 'false',
    sorting: 'price',
    unique: 'false',
    currency: 'usd',
    limit: '100',
    page: '1',
    token: TOKEN,
  });
  if (ret) q.set('return_at', ret);
  const [res, airlines] = await Promise.all([fetch(`${API}/aviasales/v3/prices_for_dates?${q}`, { headers: { 'Accept-Encoding': 'gzip' } }), referenceList('airlines')]);
  const body = (await res.json()) as { success?: boolean; data?: AviaRow[]; error?: string };
  if (!res.ok || body.success === false) throw new Error(body.error ?? `aviasales ${res.status}`);
  // Book still opens the full search for the party and cabin asked for.
  const link = aviasalesLink(from, to, depart, ret, party);
  const seen = new Set<string>();
  const flights: SearchFlight[] = [];
  for (const r of body.data ?? []) {
    if (!(r.price > 0) || !r.departure_at) continue;
    // Only the dates asked for (Aviasales can return nearby days).
    if (r.departure_at.slice(0, 10) !== depart || (ret && r.return_at?.slice(0, 10) !== ret)) continue;
    const id = `${r.airline}${r.flight_number}-${r.departure_at}-${r.return_at ?? ''}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const leg = (at: string, a: string, b: string, stops: number, minutes?: number, flight?: string): SearchLeg => ({
      from: a,
      to: b,
      depart: minute(at),
      minutes: minutes || undefined,
      stops,
      via: [],
      flights: flight ? [flight] : [],
    });
    flights.push({
      id,
      price: Math.round(r.price),
      currency: 'USD',
      airline: nameOf(airlines.get(r.airline)) || r.airline,
      airlineCode: r.airline,
      out: leg(r.departure_at, r.origin_airport, r.destination_airport, r.transfers ?? 0, r.duration_to, `${r.airline} ${r.flight_number}`),
      back: ret && r.return_at ? leg(r.return_at, r.destination_airport, r.origin_airport, r.return_transfers ?? 0, r.duration_back) : undefined,
      link,
    });
  }
  return { source: 'recent', adults: 1, cabin: 'economy', from, to, depart, return: ret, flights };
}

// ---------- Handler ----------

export async function GET(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams;

  const book = params.get('book');
  if (book !== null) {
    if (!IGNAV_KEY || !/^[A-Za-z0-9_-]{8,128}$/.test(book)) return json({ links: [], error: 'not-available' }, 0, 404);
    try {
      return await ignavBooking(book);
    } catch (e) {
      return json({ links: [], error: (e as Error).message }, 0, 502);
    }
  }

  const from = (params.get('from') ?? '').toUpperCase();
  const to = (params.get('to') ?? '').toUpperCase();
  const depart = params.get('depart') ?? '';
  const ret = params.get('return') || undefined;
  const adults = Math.min(9, Math.max(1, Number(params.get('adults')) || 1));
  const cabinAsked = params.get('cabin') as Cabin | null;
  const party: Party = { adults, cabin: cabinAsked && CABINS.includes(cabinAsked) ? cabinAsked : 'economy' };
  const base = { from, to, depart, return: ret, flights: [] as SearchFlight[] };
  if (!IATA.test(from) || !IATA.test(to) || from === to) return json({ ...base, source: 'recent', error: 'bad-route' }, 0, 400);
  const latest = new Date(Date.now() + 360 * 864e5).toISOString().slice(0, 10);
  if (!DAY.test(depart) || depart < earliestDay() || depart > latest) return json({ ...base, source: 'recent', error: 'bad-date' }, 0, 400);
  if (ret && (!DAY.test(ret) || ret < depart || ret > latest)) return json({ ...base, source: 'recent', error: 'bad-date' }, 0, 400);

  let ignavError: string | undefined;
  if (IGNAV_KEY) {
    try {
      return json(await ignavSearch(from, to, depart, ret, party), CACHE);
    } catch (e) {
      ignavError = (e as Error).message;
    }
  }
  if (!TOKEN) return json({ ...base, source: 'recent', error: ignavError ?? 'not-configured' }, 0, 503);
  try {
    // Recent fares change slowly; share them for an hour.
    return json({ ...(await aviasalesSearch(from, to, depart, ret, party)), ...(ignavError ? { error: ignavError } : {}) }, ignavError ? 300 : 3600);
  } catch (e) {
    return json({ ...base, source: 'recent', error: (e as Error).message }, 60, 502);
  }
}
