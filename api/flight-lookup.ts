/**
 * GET /api/flight-lookup?number=NH105&date=2027-01-15
 *   A flight's scheduled airports, terminals and local times on the day it leaves, for the Add to your trip
 *   form ("Flight number + date → Look up"). Several answers come back when one flight number flies more
 *   than one leg that day (LAX → HND → BKK), in take-off order.
 *
 * Needs a signed-in traveller (Authorization: Bearer <Supabase access token>); signed-out calls get 401.
 *
 * Data comes from AeroDataBox (https://aerodatabox.com), which covers past, today's and scheduled future
 * flights by number and date. It's paid per call (2 units a lookup; API.Market Pro is $7.50/month for
 * 5,000 units, about 2,500 lookups), so:
 *   - answers are kept in our flight_search_cache table (key "lookup:NH105:2027-01-15"): 3 hours for flights
 *     in the next 3 days (times move), 24 hours further out, "nothing found" for 6 hours;
 *   - each paid call counts against the account's hourly/daily limit (FLIGHT_LOOKUP_LIMITS, via flight_search_allow,
 *     shared with flight searches), then the plan's monthly allowance, then costs Travel credits (allowUse in
 *     api/_usage.ts, usage-allowance.sql). With neither left it answers 402 'allowance-used' and the form offers
 *     manual entry. Cache hits are free.
 * Vercel env: AERODATABOX_KEY (API.Market key, header x-api-market-key), or AERODATABOX_RAPIDAPI_KEY for the
 * RapidAPI listing. With neither, this answers 503 'not-configured' and the form offers manual entry.
 */
import { FLIGHT_LOOKUP_LIMITS } from '../src/lib/limits';
import { rpc, serviceMe, signedInUser, type Me } from './_ai';
import { allowUse, deniedError, type UseCheck } from './_usage';
import { json } from './_travelpayouts';
import { adbFlights, aeroDataBoxReady } from './_aerodatabox';
import type { AdbEnd, AdbFlight, AdbTime } from '../src/lib/flight-status';

/** One end of a looked-up flight. */
export type LookupEnd = { code: string; name: string; city: string; terminal?: string };

export type LookedUpFlight = {
  /** "NH105" */
  flightNumber: string;
  airline: string;
  airlineCode?: string;
  from: LookupEnd;
  to: LookupEnd;
  /** Local date and time at each airport, as on a ticket. */
  departDay: string;
  departTime: string;
  arriveDay: string;
  arriveTime: string;
  aircraft?: string;
};

export type LookupAnswer = {
  flights: LookedUpFlight[];
  error?: string;
  limit?: { perHour: number; perDay: number };
  /** How this lookup was paid for (a fresh one, not a stored answer), and what's left this month. */
  use?: Pick<UseCheck, 'via' | 'freeLeft' | 'creditsLeft' | 'allowance' | 'credits'>;
};

const NUMBER = /^([A-Z0-9]{2}|[A-Z]{3})(\d{1,4}[A-Z]?)$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const dayOffset = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

// ---------- AeroDataBox ----------

/** "2027-01-15 08:25-08:00" or "2027-01-15T08:25" → ["2027-01-15", "08:25"]. */
function localParts(t: AdbTime | undefined): [string, string] | null {
  const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/.exec(t?.local ?? '');
  return m ? [m[1], m[2]] : null;
}

function end(e: AdbEnd | undefined): LookupEnd | null {
  const a = e?.airport;
  const code = (a?.iata ?? '').toUpperCase();
  if (!/^[A-Z]{3}$/.test(code)) return null;
  const terminal = (e?.terminal ?? '').trim().slice(0, 12);
  return { code, name: a?.name ?? code, city: a?.municipalityName ?? a?.shortName ?? '', ...(terminal ? { terminal } : {}) };
}

function tidy(f: AdbFlight, asked: string): LookedUpFlight | null {
  if (f.isCargo) return null;
  const from = end(f.departure);
  const to = end(f.arrival);
  const dep = localParts(f.departure?.scheduledTime ?? f.departure?.revisedTime);
  const arr = localParts(f.arrival?.scheduledTime ?? f.arrival?.revisedTime);
  if (!from || !to || !dep || !arr) return null;
  const number = (f.number ?? asked).replace(/\s+/g, '').toUpperCase();
  return {
    flightNumber: number || asked,
    airline: f.airline?.name ?? '',
    airlineCode: f.airline?.iata,
    from,
    to,
    departDay: dep[0],
    departTime: dep[1],
    arriveDay: arr[0],
    arriveTime: arr[1],
    aircraft: f.aircraft?.model,
  };
}

async function aeroDataBox(number: string, date: string): Promise<LookedUpFlight[]> {
  const raw = await adbFlights(number, date);
  const list = raw.map((f) => tidy(f, number)).filter((f): f is LookedUpFlight => !!f);
  // The same flight can be listed more than once (codeshares); keep one per route and take-off time.
  const seen = new Set<string>();
  return list
    .filter((f) => {
      const k = `${f.from.code}-${f.to.code}-${f.departDay}T${f.departTime}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .sort((a, b) => `${a.departDay}T${a.departTime}`.localeCompare(`${b.departDay}T${b.departTime}`));
}

// ---------- Stored answers ----------

type Stored = { body: LookupAnswer; fetched_at: string };

async function readStored(key: string): Promise<Stored | null> {
  const sv = serviceMe();
  if (!sv) return null;
  try {
    const res = await fetch(`${sv.url}/rest/v1/flight_search_cache?select=body,fetched_at&key=eq.${encodeURIComponent(key)}`, { headers: sv.headers });
    if (!res.ok) return null;
    return ((await res.json()) as Stored[])[0] ?? null;
  } catch {
    return null;
  }
}

async function writeStored(key: string, body: LookupAnswer) {
  const sv = serviceMe();
  if (!sv) return;
  try {
    await fetch(`${sv.url}/rest/v1/flight_search_cache?on_conflict=key`, {
      method: 'POST',
      headers: { ...sv.headers, 'content-type': 'application/json', prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ key, body, fetched_at: new Date().toISOString() }),
    });
  } catch {
    // Not stored: the next lookup asks again.
  }
}

/** How long a stored answer is good for. */
function freshHours(date: string, found: boolean) {
  if (!found) return 6;
  return date <= dayOffset(3) ? 3 : 24;
}

// ---------- Handler ----------

export async function GET(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams;
  const user = await signedInUser((request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, ''));
  if (!user) return json({ flights: [], error: 'sign-in' }, 0, 401);
  const { answer, status } = await lookupFlightNumber(user, params.get('number') ?? '', params.get('date') ?? '');
  return json(answer, 0, status);
}

/**
 * Looks up one flight number on one day for a signed-in traveller: stored answers first (free), then a paid
 * AeroDataBox call that counts against their limits, monthly allowance and Travel credits. The trip
 * assistant uses this too, when someone gives it a flight number ("add UA 123 on March 3").
 */
export async function lookupFlightNumber(user: Me, rawNumber: string, date: string): Promise<{ answer: LookupAnswer; status: number }> {
  const number = rawNumber.replace(/[\s-]+/g, '').toUpperCase();
  if (!NUMBER.test(number)) return { answer: { flights: [], error: 'bad-number' }, status: 400 };
  if (!DAY.test(date) || date < dayOffset(-365) || date > dayOffset(365)) return { answer: { flights: [], error: 'bad-date' }, status: 400 };
  if (!aeroDataBoxReady()) return { answer: { flights: [], error: 'not-configured' }, status: 503 };

  const key = `lookup:${number}:${date}`;
  const stored = await readStored(key);
  if (stored && Date.now() - Date.parse(stored.fetched_at) < freshHours(date, stored.body.flights.length > 0) * 36e5) return { answer: stored.body, status: 200 };

  // A live lookup costs money: count it against this account's limit.
  const sv = serviceMe();
  if (sv) {
    const ok = await rpc<boolean>(sv, 'flight_search_allow', { uid: user.id, per_hour: FLIGHT_LOOKUP_LIMITS.perHour, per_day: FLIGHT_LOOKUP_LIMITS.perDay });
    if (ok === false) return { answer: { flights: [], error: 'slow-down', limit: FLIGHT_LOOKUP_LIMITS }, status: 429 };
  }
  // The plan's free lookups this month, then Travel credits.
  const allowed = await allowUse(user, 'flight_lookup', `Flight lookup: ${number} ${date}`);
  const use = { via: allowed.via, freeLeft: allowed.freeLeft, creditsLeft: allowed.creditsLeft, allowance: allowed.allowance, credits: allowed.credits };
  if (!allowed.ok) return { answer: { flights: [], error: deniedError(allowed), use }, status: 402 };
  try {
    const answer: LookupAnswer = { flights: await aeroDataBox(number, date) };
    await writeStored(key, answer);
    return { answer: { ...answer, use }, status: 200 };
  } catch (e) {
    return { answer: { flights: [], error: (e as Error).message }, status: 502 };
  }
}
