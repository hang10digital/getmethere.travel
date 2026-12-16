/// <reference types="node" />
/**
 * Price watch on booked trips.
 *
 *   GET  /api/price-watch               Vercel Cron, once a day (vercel.json, CRON_SECRET): checks every booked
 *                                       flight, and every booked stay that can still be cancelled for free, that is
 *                                       still ahead and has a price (price_watch_due in price-watch.sql).
 *   POST /api/price-watch { itemId }    A planner on the trip: check this plan now ("Check now" on the opened plan).
 *                                       At most once every 10 minutes per plan.
 *
 * Flights: the cheapest fare that day on the same airline with no more stops, from the Aviasales Data API (free,
 * fares travellers found in the last few days, so recent but not live), compared per person with what was paid.
 * A round trip priced on the flight out is compared with round-trip fares. Stays: the same hotel's lowest rate for
 * the same dates and people from Stay22 (free with STAY22_API_KEY; without it stays say "Hotel prices aren't
 * switched on yet"). No paid APIs, so no Travel credits are used.
 *
 * A drop of 5%+ and at least 10 below what was paid becomes one 🔔 (kind price_drop) for whoever saved the
 * price (or the trip's owner), and another only when it falls 5% more. Free watches its soonest booking;
 * Traveller and up watch them all (WATCH_ALL_PLANS in src/lib/price-watch-rules.ts).
 *
 * Env: SUPABASE_SERVICE_ROLE_KEY, TRAVELPAYOUTS_TOKEN, STAY22_API_KEY (hotels), CRON_SECRET. Needs price-watch.sql.
 */
import {
  airlineCode,
  comparableFare,
  FREE_WATCH_LIMIT,
  flightCodes,
  flightStops,
  isDrop,
  paidPerPerson,
  sameHotel,
  stayPaid,
  WATCH_ALL_PLANS,
  watchMoney as money,
  worthTelling,
  type FeedFare,
} from '../src/lib/price-watch-rules';
import type { ItemDetails } from '../src/lib/types';
import { API, MARKER, TOKEN } from './_travelpayouts';
import { reply, rpc, serviceMe, signedInUser, type Me } from './_ai';
import { fetchStay22, stay22Ready } from './hotel-search';

const TIME_BUDGET_MS = 240_000;
/** Fare feed calls a run may make (free, but be polite). Hotel calls: Stay22 allows 150 a minute. */
const MAX_FARE_CALLS = 400;
const MAX_HOTEL_CALLS = 300;

type DueRow = {
  item_id: string;
  trip_id: string;
  title: string;
  subtype: string;
  day: string;
  details: ItemDetails;
  amount: number;
  currency: string;
  per_person: boolean;
  notify_user: string;
  plan: string | null;
  is_admin: boolean;
  travellers: number;
  return_day: string | null;
  off: boolean;
  last_checked_at: string | null;
  notified_price: number | null;
  lowest_price: number | null;
};

export type WatchResult = { itemId: string; now: number | null; currency: string; note: string; dropped: boolean; notified: boolean; link?: string };

async function db<T>(svc: Me, path: string, init: { method?: string; body?: unknown; prefer?: string } = {}): Promise<T | null> {
  try {
    const res = await fetch(`${svc.url}/rest/v1/${path}`, {
      method: init.method ?? 'GET',
      headers: { ...svc.headers, 'content-type': 'application/json', ...(init.prefer ? { prefer: init.prefer } : {}) },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
    if (!res.ok) return null;
    const text = await res.text();
    return (text ? JSON.parse(text) : ([] as unknown)) as T;
  } catch {
    return null;
  }
}

// ── Flights: cached fares for one route and day ─────────────────────────────────────────────────────

type FeedRow = { airline: string; flight_number?: string | number; departure_at: string; transfers?: number; return_transfers?: number; price: number; link: string };
type RunState = { fareCalls: number; hotelCalls: number; fares: Map<string, Promise<FeedFare[] | null>> };

function routeFares(state: RunState, from: string, to: string, day: string, back: string | null, currency: string): Promise<FeedFare[] | null> {
  const key = `${from}>${to}:${day}:${back ?? ''}:${currency}`;
  let p = state.fares.get(key);
  if (!p) {
    if (!TOKEN || state.fareCalls >= MAX_FARE_CALLS) return Promise.resolve(null);
    state.fareCalls++;
    const q = new URLSearchParams({
      origin: from,
      destination: to,
      departure_at: day,
      currency: currency.toLowerCase(),
      sorting: 'price',
      direct: 'false',
      one_way: back ? 'false' : 'true',
      unique: 'false',
      limit: '100',
      page: '1',
      token: TOKEN,
    });
    if (back) q.set('return_at', back);
    p = fetch(`${API}/aviasales/v3/prices_for_dates?${q}`, { headers: { 'Accept-Encoding': 'gzip' } })
      .then(async (res) => {
        const body = (await res.json()) as { success?: boolean; data?: FeedRow[] };
        if (!res.ok || body.success === false) return null;
        return (body.data ?? [])
          .filter((r) => r.price > 0 && r.departure_at)
          .map((r) => {
            const link = new URL(`https://www.aviasales.com${r.link}`);
            if (MARKER) link.searchParams.set('marker', MARKER);
            return {
              airline: String(r.airline ?? ''),
              stops: Math.max(r.transfers ?? 0, back ? (r.return_transfers ?? 0) : 0),
              price: Math.round(r.price),
              link: link.toString(),
              departDay: r.departure_at.slice(0, 10),
              flightNumber: r.flight_number ? `${r.airline} ${r.flight_number}` : undefined,
            };
          });
      })
      .catch(() => null);
    state.fares.set(key, p);
  }
  return p;
}

// ── One plan ────────────────────────────────────────────────────────────────────────────────────────

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

async function save(svc: Me, r: DueRow, patch: Record<string, unknown>) {
  await db(svc, 'price_watches?on_conflict=item_id', {
    method: 'POST',
    body: { item_id: r.item_id, trip_id: r.trip_id, last_checked_at: new Date().toISOString(), updated_at: new Date().toISOString(), ...patch },
    prefer: 'resolution=merge-duplicates,return=minimal',
  });
}

export async function checkOne(svc: Me, r: DueRow, state: RunState): Promise<WatchResult> {
  const d = r.details ?? {};
  const isFlight = r.subtype === 'flight';
  const cur = r.currency;
  const out = (note: string, extra: Partial<WatchResult> = {}): WatchResult => ({ itemId: r.item_id, now: null, currency: cur, note, dropped: false, notified: false, ...extra });
  const finish = async (res: WatchResult, patch: Record<string, unknown> = {}) => {
    const lowest = res.now != null ? Math.min(res.now, r.lowest_price ?? Infinity) : r.lowest_price;
    await save(svc, r, { now_price: res.now, now_currency: res.now != null ? cur : null, now_link: res.link ?? null, note: res.note.slice(0, 300), lowest_price: lowest, ...patch });
    return res;
  };

  let paid: number;
  let now: number | null = null;
  let link: string | undefined;
  let what: string;
  let unit = '';

  if (isFlight) {
    const { from, to } = flightCodes(d);
    if (!from || !to) return finish(out('We need the airport codes to watch this fare.'));
    const airline = airlineCode(d);
    // A price on the flight out that covers the flight back too: compare with round-trip fares.
    const back = r.return_day;
    const fares = await routeFares(state, from, to, r.day, back, cur);
    if (!fares) return finish(out('Couldn’t reach the fare feed. We’ll try again tomorrow.'));
    const best = comparableFare(fares, { day: r.day, airline, stops: flightStops(d) });
    paid = paidPerPerson(Number(r.amount), r.per_person, r.travellers);
    what = `${from} → ${to}${back ? ' round trip' : ''}`;
    unit = ' a person';
    if (!best) {
      return finish(out(airline ? `No ${airline} fares found for that day yet. We check again tomorrow.` : 'No fares found for that day yet. We check again tomorrow.'));
    }
    now = best.price;
    link = best.link;
  } else {
    if (!stay22Ready()) return finish(out('Hotel prices aren’t switched on yet, so we can’t check this stay.'));
    if (state.hotelCalls >= MAX_HOTEL_CALLS) return out('Too many stays to check today. We’ll try again tomorrow.');
    const checkout = d.endDay && d.endDay > r.day ? d.endDay : null;
    if (!checkout) return finish(out('Add the check-out date to watch this rate.'));
    const where = d.address?.trim() || [d.placeName || r.title, d.location].filter(Boolean).join(', ');
    state.hotelCalls++;
    const got = await fetchStay22(where, r.day, checkout, Math.min(r.travellers, 8), 1, cur);
    if (!got) return finish(out('Couldn’t reach hotel prices. We’ll try again tomorrow.'));
    const hotel = sameHotel(d.placeName || r.title, got.hotels);
    if (!hotel || hotel.total == null) return finish(out('We couldn’t find this hotel’s rate for your dates.'));
    if (got.currency.toUpperCase() !== cur) return finish(out(`Rates came back in ${got.currency}, not ${cur}, so we can’t compare.`));
    paid = stayPaid(Number(r.amount), r.per_person, r.travellers);
    now = Math.round(hotel.total);
    link = hotel.offers[0]?.link || hotel.url;
    const nights = Math.round((Date.parse(checkout) - Date.parse(r.day)) / 864e5);
    what = `${r.title.trim()}, ${plural(nights, 'night')}`;
  }

  const day = new Date().toISOString().slice(0, 10);
  const checked = `Checked today: ${money(now, cur)}${unit} now, you paid ${money(paid, cur)}${unit}.`;
  if (!isDrop(paid, now)) return finish({ ...out(checked), now, link });
  const saving = paid - now;
  const note = `${money(saving, cur)}${unit} cheaper now: ${money(now, cur)} vs ${money(paid, cur)} you paid.`;
  if (!worthTelling(now, r.notified_price)) return finish({ ...out(note), now, link, dropped: true });

  const title = isFlight ? `Your flight ${what} is ${money(saving, cur)} cheaper` : `${r.title.trim()} is ${money(saving, cur)} cheaper`;
  const body = isFlight
    ? `Now from ${money(now, cur)}${unit} (you paid ${money(paid, cur)}). Many airlines give the difference back as credit if you change to the cheaper fare.`
    : `Now ${money(now, cur)} for your dates (you paid ${money(paid, cur)}). You can still cancel for free${d.freeCancelUntil ? ` until ${d.freeCancelUntil}` : ''}, so you could rebook at the lower rate.`;
  const made = await db<{ id: string }[]>(svc, 'notifications?on_conflict=user_id,dedupe_key', {
    method: 'POST',
    body: {
      user_id: r.notify_user,
      kind: 'price_drop',
      title: title.slice(0, 200),
      body: body.slice(0, 600),
      href: `/trips/${r.trip_id}?item=${r.item_id}`,
      dedupe_key: `price:${r.item_id}:${day}`,
      data: { tripId: r.trip_id, itemId: r.item_id, watch: isFlight ? 'flight' : 'stay', what, now, paid, currency: cur, link, unit: unit.trim() || undefined },
    },
    prefer: 'resolution=ignore-duplicates,return=representation',
  });
  const notified = !!made?.length;
  return finish({ ...out(note), now, link, dropped: true, notified }, notified ? { notified_price: now, notified_at: new Date().toISOString() } : {});
}

// ── Runs ────────────────────────────────────────────────────────────────────────────────────────────

/** Free plans watch only their soonest booking(s). Rows come soonest first. */
export function withinPlan(rows: DueRow[]): { keep: DueRow[]; over: DueRow[] } {
  const used = new Map<string, number>();
  const keep: DueRow[] = [];
  const over: DueRow[] = [];
  for (const r of rows) {
    const all = r.is_admin || WATCH_ALL_PLANS.includes((r.plan ?? 'free') as never);
    const n = (used.get(r.notify_user) ?? 0) + 1;
    used.set(r.notify_user, n);
    (all || n <= FREE_WATCH_LIMIT ? keep : over).push(r);
  }
  return { keep, over };
}

export async function runAll(svc: Me) {
  const started = Date.now();
  const rows = await rpc<DueRow[]>(svc, 'price_watch_due', { lim: 3000 });
  if (!rows) return { error: 'Couldn’t read bookings. Has price-watch.sql been run?' };
  const { keep, over } = withinPlan(rows);
  // Oldest check first, so a run that runs out of time picks up where it left off tomorrow.
  keep.sort((a, b) => (a.last_checked_at ?? '').localeCompare(b.last_checked_at ?? ''));
  const state: RunState = { fareCalls: 0, hotelCalls: 0, fares: new Map() };
  let checked = 0;
  let drops = 0;
  let notified = 0;
  for (const r of keep) {
    if (Date.now() - started > TIME_BUDGET_MS) break;
    const res = await checkOne(svc, r, state);
    checked++;
    drops += res.dropped ? 1 : 0;
    notified += res.notified ? 1 : 0;
  }
  for (const r of over.slice(0, 500)) {
    if (Date.now() - started > TIME_BUDGET_MS) break;
    if (r.last_checked_at && Date.now() - Date.parse(r.last_checked_at) < 20 * 3600_000) continue;
    await save(svc, r, { note: 'Free watches your next booking. Traveller and up watch every booking.' });
  }
  return { due: rows.length, checked, skippedFree: over.length, drops, notified, fareCalls: state.fareCalls, hotelCalls: state.hotelCalls };
}

function isCron(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  return !!secret && request.headers.get('authorization') === `Bearer ${secret}`;
}

export async function GET(request: Request): Promise<Response> {
  if (!isCron(request)) return reply({ error: 'Not allowed.' }, 401);
  const svc = serviceMe();
  if (!svc) return reply({ error: 'Not set up.' }, 503);
  return reply(await runAll(svc));
}

export async function POST(request: Request): Promise<Response> {
  const svc = serviceMe();
  if (!svc) return reply({ error: 'Price watch isn’t set up yet.' }, 503);
  const token = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const user = await signedInUser(token);
  if (!user) return reply({ error: 'Sign in first.' }, 401);
  let body: { itemId?: unknown };
  try {
    body = await request.json();
  } catch {
    return reply({ error: 'Bad request.' }, 400);
  }
  const id = typeof body.itemId === 'string' && /^[0-9a-f-]{36}$/i.test(body.itemId) ? body.itemId : '';
  if (!id) return reply({ error: 'Which plan?' }, 400);
  const rows = await rpc<DueRow[]>(svc, 'price_watch_due', { lim: 1, only_item: id });
  if (!rows) return reply({ error: 'Price watch needs a database update first: run price-watch.sql.' }, 500);
  const [r] = rows;
  if (!r) return reply({ error: 'This plan isn’t one we watch (booked, still ahead, with a price, and for stays free to cancel).' }, 404);
  // Only planners on the trip: the same rule as seeing its prices.
  const can = await rpc<boolean>(user, 'can_edit_trip', { t: r.trip_id });
  if (can !== true) return reply({ error: 'Only planners on this trip can check its prices.' }, 403);
  if (r.last_checked_at && Date.now() - Date.parse(r.last_checked_at) < 10 * 60_000) {
    return reply({ itemId: r.item_id, recent: true, note: 'Checked a moment ago.' });
  }
  // Free plans: only the soonest booking of the person who saved the price.
  if (!r.is_admin && !WATCH_ALL_PLANS.includes((r.plan ?? 'free') as never)) {
    const theirs = await rpc<DueRow[]>(svc, 'price_watch_due', { lim: 3000 });
    const { keep } = withinPlan((theirs ?? []).filter((x) => x.notify_user === r.notify_user));
    if (!keep.some((x) => x.item_id === r.item_id)) {
      return reply({ error: 'Free watches your next booking. Traveller and up watch every booking.', needsPlan: true }, 403);
    }
  }
  return reply(await checkOne(svc, r, { fareCalls: 0, hotelCalls: 0, fares: new Map() }));
}
