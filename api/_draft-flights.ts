/**
 * Makes an AI trip draft something a traveller could actually follow:
 *
 * - fillFlights: every flight plan gets a real flight from our live flight search (Ignav, via the same stored
 *   answers and monthly allowance as Flights → Search): airline, flight numbers, each connection with its own
 *   times, and the fare. When there are no live fares (no key, allowance and credits used up, nothing on that
 *   route and day) the flight is marked "not picked yet" (details.flightTbd), never shown as a made-up nonstop.
 * - groundProblems: drives, buses and trains that can't really be done (another continent, across the sea
 *   to an island country, or far too long for one journey).
 *
 * plan-trip.ts sends what these find back to the model once to re-time the days around the real flights and
 * swap impossible journeys, then fills any new flights.
 */
import { AIRPORT_COORDS } from '../src/lib/airport-coords-data';
import { cityOf, legItem } from '../src/lib/flight-leg';
import { airportCodeFor, airportWhere } from '../src/lib/geo';
import type { ItemDetails } from '../src/lib/types';
import type { DraftItem, Me } from './_ai';
import { allowUse } from './_usage';
import { cacheHours, IGNAV_KEY, ignavSearch, readStored, writeStored, type Cabin, type SearchAnswer, type SearchFlight } from './flight-search';
import '../src/lib/geo-now';

/** Most live searches one draft (or one change to a draft) may make: there and back plus a couple of hops. */
export const MAX_DRAFT_SEARCHES = 4;

/** What a draft's flight plan carries once a real flight is picked. */
export type DraftFlight = {
  /** Item details for the trip page: airline, flight numbers, codes, connections, terminals. */
  details: Pick<ItemDetails, 'airline' | 'flightNumber' | 'fromCode' | 'toCode' | 'legs' | 'endDay' | 'endTime'>;
  /** The fare for the whole party, as searched. */
  price: number;
  currency: string;
  adults: number;
  cabin: Cabin;
  stops: number;
  /** Ignav's id (Airline site) and the Aviasales search (Book). */
  bookId?: string;
  link: string;
  checkedAt?: string;
};

export type FlightPrefs = { adults: number; cabin: Cabin; stops: '' | 'nonstop' | 'one'; airline: string };

const CABIN_OF: Record<string, Cabin> = { economy: 'economy', premium: 'premium_economy', business: 'business', first: 'first' };

/** Who's flying and how, from the Trip details panel. Kids fly as seats too, so they count with the adults. */
export function flightPrefs(raw: unknown): FlightPrefs {
  const d = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.round(v)) : 0);
  const people = Math.min(9, Math.max(1, (n(d.adults) || 1) + n(d.kids)));
  const stops = d.stops === 'nonstop' || d.stops === 'one' ? d.stops : '';
  return { adults: people, cabin: CABIN_OF[String(d.cabin)] ?? 'economy', stops, airline: typeof d.airline === 'string' ? d.airline.trim().slice(0, 60) : '' };
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const isFlight = (i: DraftItem) => i.category === 'travel' && i.subtype === 'flight';
const codesOf = (i: DraftItem) => ({ from: airportCodeFor(i.from || ''), to: airportCodeFor(i.to || '') });
/** Same flight plan across a change to the draft: same airports, same day. */
const flightKey = (i: DraftItem) => {
  const c = codesOf(i);
  return c.from && c.to && i.day ? `${c.from}-${c.to}-${i.day}` : '';
};
/** "2027-02-06T09:00" as minutes, for comparing local times at the same airport. */
const at = (day: string, time: string) => Date.parse(`${day}T${/^\d{2}:\d{2}$/.test(time) ? time : '12:00'}:00Z`) / 60000;

/**
 * The flight a sensible traveller would pick for this plan: cheap, not too long, few stops, leaving near when
 * the planner had them leave and landing before what comes next. Their stop and airline wishes count too.
 */
export function pickFlight(flights: SearchFlight[], item: DraftItem, prefs: FlightPrefs): SearchFlight | undefined {
  const usable = flights.filter((f) => f.out.arrive && f.out.depart.slice(0, 10) === item.day && f.out.stops <= 2);
  const maxStops = prefs.stops === 'nonstop' ? 0 : prefs.stops === 'one' ? 1 : 2;
  const wanted = usable.filter((f) => f.out.stops <= maxStops);
  const pool = wanted.length ? wanted : usable;
  const plannedOut = item.time ? at(item.day, item.time) : null;
  const plannedIn = item.endTime ? at(item.endDay || item.day, item.endTime) : null;
  const airline = prefs.airline.toLowerCase();
  const score = (f: SearchFlight) => {
    const hours = (f.out.minutes ?? 0) / 60;
    const out = at(f.out.depart.slice(0, 10), f.out.depart.slice(11, 16));
    const land = at(f.out.arrive!.slice(0, 10), f.out.arrive!.slice(11, 16));
    const hourOut = Number(f.out.depart.slice(11, 13));
    let s = f.price / Math.max(1, prefs.adults) + 25 * hours + 60 * f.out.stops;
    if (plannedOut !== null) s += 10 * Math.min(12, Math.abs(out - plannedOut) / 60);
    // Landing much later than planned pushes the next plans around.
    if (plannedIn !== null && land > plannedIn + 180) s += 15 * Math.min(24, (land - plannedIn) / 60);
    if (hourOut < 6) s += 80; // a 5 AM take-off means no sleep
    if (airline && f.airline.toLowerCase().includes(airline)) s -= 150;
    return s;
  };
  return [...pool].sort((a, b) => score(a) - score(b))[0];
}

/** The live answer for one route and day: a stored one while fresh, else one paid search (allowance, then credits). */
async function searchFor(me: Me, from: string, to: string, day: string, prefs: FlightPrefs, budget: { left: number }): Promise<SearchAnswer | null> {
  const key = `${from}-${to}-${day}--${prefs.adults}-${prefs.cabin}`;
  const stored = await readStored(key);
  if (stored && Date.now() - Date.parse(stored.fetched_at) < cacheHours(day) * 36e5) return { ...stored.body, checkedAt: stored.body.checkedAt ?? stored.fetched_at };
  if (!IGNAV_KEY || budget.left <= 0) return stored ? stored.body : null;
  const use = await allowUse(me, 'flight_search', `AI draft flight: ${from}-${to} ${day}`);
  // Out of searches and credits: an older stored answer is still real flights, just older prices.
  if (!use.ok) return stored ? { ...stored.body, checkedAt: stored.body.checkedAt ?? stored.fetched_at } : null;
  budget.left -= 1;
  try {
    const answer = await ignavSearch(from, to, day, undefined, { adults: prefs.adults, cabin: prefs.cabin });
    if (answer.flights.length) await writeStored(key, answer);
    return answer;
  } catch {
    return stored ? stored.body : null;
  }
}

/** Puts a picked flight onto the draft's plan: real times, airports, flight numbers and connections. */
function applyFlight(item: DraftItem, f: SearchFlight, answer: SearchAnswer, prefs: FlightPrefs) {
  const made = legItem(f.out, f.airline);
  const d = made.details;
  item.day = made.day ?? item.day;
  item.time = made.time ?? item.time;
  item.endDay = d.endDay ?? item.endDay;
  item.endTime = d.endTime ?? item.endTime;
  // Keep the planner's wording for the towns, but the airports are now the real ones.
  if (!item.from || codesOf(item).from !== f.out.from) item.from = `${cityOf(f.out.from)} (${f.out.from})`;
  if (!item.to || codesOf(item).to !== f.out.to) item.to = `${cityOf(f.out.to)} (${f.out.to})`;
  item.flightTbd = undefined;
  item.flight = {
    details: { airline: d.airline, flightNumber: d.flightNumber, fromCode: d.fromCode, toCode: d.toCode, legs: d.legs, endDay: d.endDay, endTime: d.endTime },
    price: f.price,
    currency: f.currency,
    adults: answer.adults ?? prefs.adults,
    cabin: answer.cabin ?? prefs.cabin,
    stops: f.out.stops,
    bookId: f.bookId,
    link: f.link,
    checkedAt: answer.checkedAt ?? answer.observedAt,
  };
  // A note like "No direct flights; expect 1-2 connections" is now answered by the real flight.
  if (/\b(direct|nonstop|non-stop|connection|stopover|layover)s?\b/i.test(item.notes)) item.notes = '';
}

export type FillResult = {
  searched: number;
  filled: number;
  pending: number;
  /** Flights whose real times differ from the planner's guess enough to move other plans. */
  moved: string[];
  /** One line for the chat reply, e.g. "Flights are real: SAN → DPS on EVA Air via TPE ($1,412 for 2)." */
  summary: string;
};

/**
 * Gives every flight plan in the draft a real flight. Flights that already had one before a change (same
 * airports and day) keep it without a new search. Searches run in parallel, at most `maxSearches`.
 */
export async function fillFlights(me: Me, items: DraftItem[], prefs: FlightPrefs, opts: { before?: DraftItem[]; maxSearches?: number } = {}): Promise<FillResult> {
  const kept = new Map<string, DraftItem>();
  for (const b of opts.before ?? []) if (isFlight(b) && b.flight) kept.set(flightKey(b), b);
  const budget = { left: opts.maxSearches ?? MAX_DRAFT_SEARCHES };
  const result: FillResult = { searched: 0, filled: 0, pending: 0, moved: [], summary: '' };
  const lines: string[] = [];
  const flights = items.filter((i) => isFlight(i) && DAY.test(i.day));
  await Promise.all(
    flights.map(async (item) => {
      const was = { day: item.day, time: item.time, endDay: item.endDay, endTime: item.endTime };
      const prev = item.flight ? item : kept.get(flightKey(item));
      if (prev?.flight) {
        // Already a real flight: keep it exactly, whatever times the planner wrote back.
        item.flight = prev.flight;
        item.flightTbd = undefined;
        item.time = prev.time;
        item.endDay = prev.flight.details.endDay ?? prev.endDay;
        item.endTime = prev.flight.details.endTime ?? prev.endTime;
        result.filled++;
        return;
      }
      const { from, to } = codesOf(item);
      if (!from || !to || from === to) {
        item.flightTbd = true;
        result.pending++;
        return;
      }
      const before = budget.left;
      const answer = await searchFor(me, from, to, item.day, prefs, budget);
      if (budget.left < before) result.searched++;
      const pick = answer ? pickFlight(answer.flights, item, prefs) : undefined;
      if (!pick || !answer) {
        item.flightTbd = true;
        item.flight = undefined;
        result.pending++;
        return;
      }
      applyFlight(item, pick, answer, prefs);
      result.filled++;
      const via = pick.out.via.length ? ` via ${pick.out.via.join(', ')}` : ' nonstop';
      const fare = `${pick.currency === 'USD' ? '$' : `${pick.currency} `}${pick.price.toLocaleString('en-US')}${prefs.adults > 1 ? ` for ${prefs.adults}` : ''}`;
      lines.push(`${pick.out.from} → ${pick.out.to} on ${pick.airline || 'several airlines'}${via} (${fare})`);
      const shift = (a: { day: string; time: string }, b: { day: string; time: string }) => (a.time && b.time ? Math.abs(at(a.day, a.time) - at(b.day, b.time)) : 0);
      const moved =
        shift({ day: was.day, time: was.time }, { day: item.day, time: item.time }) > 90 ||
        shift({ day: was.endDay || was.day, time: was.endTime }, { day: item.endDay || item.day, time: item.endTime }) > 90 ||
        (was.endDay || was.day) !== (item.endDay || item.day);
      if (moved) {
        result.moved.push(
          `"${item.title}" is now a real flight (${item.flight?.details.flightNumber ?? pick.airline}) leaving ${item.day} at ${item.time} and landing ${item.endDay || item.day} at ${item.endTime} local time${pick.out.via.length ? `, changing planes in ${pick.out.via.join(', ')}` : ''}. Keep this flight exactly as it is (same day and times) and move the plans around it: nothing in the destination before about 90 minutes after landing, nothing in the 3 hours before take-off, and stays checking in on the day they land (or the night before if it lands early morning) and out on the day they fly.`,
        );
      }
    }),
  );
  if (lines.length) result.summary = `Flights are real ones from today's fares: ${lines.join('; ')}.`;
  if (result.pending) result.summary += `${result.summary ? ' ' : ''}${result.pending === 1 ? 'One flight still needs' : `${result.pending} flights still need`} picking: tap Find flights on it.`;
  return result;
}

// ---------- Ground journeys that can't really be done ----------

let coords: Map<string, [number, number]> | null = null;
function coordsOf(code?: string): [number, number] | null {
  if (!code) return null;
  if (!coords) {
    coords = new Map();
    for (const line of AIRPORT_COORDS.split('\n')) {
      const [c, lat, lng] = line.split(' ');
      if (c && lat && lng) coords.set(c, [Number(lat), Number(lng)]);
    }
  }
  return coords.get(code) ?? null;
}
function km(a: [number, number], b: [number, number]) {
  const rad = Math.PI / 180;
  const h = Math.sin(((b[0] - a[0]) * rad) / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(((b[1] - a[1]) * rad) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Countries no road or rail reaches from abroad: getting in or out means a flight or a ferry. */
const ISLAND_COUNTRIES = new Set(
  [
    'Japan', 'Indonesia', 'Philippines', 'Iceland', 'Ireland', 'New Zealand', 'Australia', 'Sri Lanka', 'Taiwan', 'Cuba', 'Jamaica',
    'Madagascar', 'Mauritius', 'Maldives', 'Fiji', 'Cyprus', 'Malta', 'Bahamas', 'Barbados', 'Trinidad and Tobago', 'Singapore',
    'Dominican Republic', 'Haiti', 'Puerto Rico', 'French Polynesia', 'Seychelles', 'Cape Verde', 'Bahrain',
  ].map((c) => c.toLowerCase()),
);
// Ireland ↔ UK and Singapore ↔ Malaysia are reachable by land; Bahrain has the causeway.
const LAND_LINKS = [['ireland', 'united kingdom'], ['singapore', 'malaysia'], ['bahrain', 'saudi arabia'], ['dominican republic', 'haiti']];

/** Longest single ground journey we accept, in straight-line km (roads are ~30% longer). */
const MAX_KM: Record<string, number> = { car: 900, bus: 900, train: 1800 };

/**
 * Drives, buses and trains in the draft that can't be done as planned, each as a plain instruction for the
 * model. Only places we can put on the map count, so it doesn't guess.
 */
export function groundProblems(items: DraftItem[]): string[] {
  const out: string[] = [];
  for (const i of items) {
    if (i.category !== 'travel' || !['car', 'bus', 'train'].includes(i.subtype)) continue;
    const a = airportCodeFor(i.from || '');
    const b = airportCodeFor(i.to || '');
    if (!a || !b || a === b) continue;
    const wa = airportWhere(a);
    const wb = airportWhere(b);
    const pa = coordsOf(a);
    const pb = coordsOf(b);
    const mode = i.subtype === 'car' ? 'drive' : i.subtype;
    const ca = (wa?.country ?? '').toLowerCase();
    const cb = (wb?.country ?? '').toLowerCase();
    const linked = LAND_LINKS.some(([x, y]) => (ca === x && cb === y) || (ca === y && cb === x));
    let why = '';
    if (wa?.continent && wb?.continent && wa.continent !== wb.continent) why = `${i.from} and ${i.to} are on different continents`;
    else if (ca && cb && ca !== cb && !linked && (ISLAND_COUNTRIES.has(ca) || ISLAND_COUNTRIES.has(cb))) why = `there's no road or rail between ${wa?.country} and ${wb?.country}`;
    else if (pa && pb && km(pa, pb) > (MAX_KM[i.subtype] ?? 900)) {
      const d = Math.round(km(pa, pb) / 50) * 50;
      why = `${i.from} to ${i.to} is about ${d} km in a straight line, far more than one ${mode} can cover`;
    }
    if (why)
      out.push(
        `"${i.title}" on ${i.day} is a ${mode}, but ${why}. Replace it with a realistic way to make that journey (a flight, a ferry, or an overnight train), or split it into a realistic road trip with a stop overnight, and move the plans around it.`,
      );
  }
  return out;
}
