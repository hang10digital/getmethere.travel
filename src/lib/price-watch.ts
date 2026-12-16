/**
 * Price watch on the trip page: what the daily checker (api/price-watch.ts) last found for each booked plan,
 * the switch to stop watching one, and Check now. Planners only, like prices (price-watch.sql).
 *
 * One small cache per trip, shared by every opened plan, loaded when a planner opens the trip.
 */
import { useEffect, useSyncExternalStore } from 'react';

import { supabase } from './supabase';

export type PriceWatch = {
  itemId: string;
  off: boolean;
  checkedAt: string | null;
  now: number | null;
  currency: string | null;
  link: string | null;
  note: string | null;
  lowest: number | null;
};

type Row = {
  item_id: string;
  off: boolean;
  last_checked_at: string | null;
  now_price: number | null;
  now_currency: string | null;
  now_link: string | null;
  note: string | null;
  lowest_price: number | null;
};

const toWatch = (r: Row): PriceWatch => ({
  itemId: r.item_id,
  off: r.off,
  checkedAt: r.last_checked_at,
  now: r.now_price == null ? null : Number(r.now_price),
  currency: r.now_currency,
  link: r.now_link,
  note: r.note,
  lowest: r.lowest_price == null ? null : Number(r.lowest_price),
});

type TripState = { byItem: Map<string, PriceWatch>; missingTable: boolean; loaded: boolean };
const trips = new Map<string, TripState>();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const empty: TripState = { byItem: new Map(), missingTable: false, loaded: false };

function put(tripId: string, patch: Partial<TripState>) {
  trips.set(tripId, { ...(trips.get(tripId) ?? empty), ...patch });
  emit();
}

async function load(tripId: string) {
  if (!supabase) return put(tripId, { loaded: true });
  const { data, error } = await supabase
    .from('price_watches')
    .select('item_id,off,last_checked_at,now_price,now_currency,now_link,note,lowest_price')
    .eq('trip_id', tripId);
  if (error) return put(tripId, { missingTable: true, loaded: true });
  put(tripId, { byItem: new Map((data as Row[]).map((r) => [r.item_id, toWatch(r)])), loaded: true, missingTable: false });
}

/** The trip's watches (for planners; enabled false loads nothing). */
export function useTripPriceWatches(tripId: string, enabled: boolean): TripState {
  useEffect(() => {
    if (enabled && !trips.get(tripId)?.loaded) void load(tripId);
  }, [tripId, enabled]);
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => (enabled ? (trips.get(tripId) ?? empty) : empty),
    () => empty,
  );
}

/** Stops watching a plan's price, or starts again. */
export async function setWatchOff(tripId: string, itemId: string, off: boolean): Promise<void> {
  const st = trips.get(tripId) ?? empty;
  const was = st.byItem.get(itemId);
  const next = new Map(st.byItem);
  next.set(itemId, { ...(was ?? { itemId, checkedAt: null, now: null, currency: null, link: null, note: null, lowest: null }), off });
  put(tripId, { byItem: next });
  if (!supabase) return;
  const { error } = was
    ? await supabase.from('price_watches').update({ off }).eq('item_id', itemId)
    : await supabase.from('price_watches').insert({ item_id: itemId, trip_id: tripId, off });
  if (error) {
    const back = new Map(next);
    if (was) back.set(itemId, was);
    else back.delete(itemId);
    put(tripId, { byItem: back });
    throw new Error(/price_watches|schema cache/.test(error.message) ? 'Price watch needs a database update first: run price-watch.sql.' : error.message);
  }
}

/** Checks one plan's price now. Returns the line to show. */
export async function checkPriceNow(tripId: string, itemId: string): Promise<string> {
  if (!supabase) return 'Price checks need the live site.';
  const session = (await supabase.auth.getSession()).data.session;
  let res: Response;
  try {
    res = await fetch('/api/price-watch', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(session ? { authorization: `Bearer ${session.access_token}` } : {}) },
      body: JSON.stringify({ itemId }),
    });
  } catch {
    throw new Error('Couldn’t reach the site. Check your connection and try again.');
  }
  const body = (await res.json().catch(() => ({}))) as { error?: string; note?: string };
  if (!res.ok) throw new Error(body.error ?? 'Couldn’t check the price.');
  await load(tripId);
  return body.note ?? 'Checked.';
}

/** One watched booking on the Alerts page, across every trip you plan. */
export type MyPriceWatch = PriceWatch & { tripId: string; tripTitle: string; title: string; day: string | null; flight: boolean };

type MyRow = Row & {
  trip_id: string;
  trips: { title: string | null } | null;
  itinerary_items: { title: string | null; day: string | null; subtype: string | null } | null;
};

/** Demo mode (no database): two made-up watches so the Alerts page shows what the section does. */
const DEMO_MINE: MyPriceWatch[] = [
  { itemId: 'demo-pw-1', tripId: 'demo', tripTitle: 'Lisbon in spring', title: 'TAP 236 to Lisbon', day: '2027-04-10', flight: true, off: false, checkedAt: new Date(Date.now() - 5 * 3600_000).toISOString(), now: 512, currency: 'USD', link: null, note: '$64 a person cheaper now: $512 vs $576 you paid.', lowest: 512 },
  { itemId: 'demo-pw-2', tripId: 'demo', tripTitle: 'Lisbon in spring', title: 'Memmo Alfama', day: '2027-04-11', flight: false, off: false, checkedAt: new Date(Date.now() - 20 * 3600_000).toISOString(), now: 228, currency: 'USD', link: null, note: 'Checked. Still $228 a night, what you paid.', lowest: 228 },
];

/**
 * Every booking we're watching on trips you plan, soonest first, past ones left out. Reads price_watches
 * (planners read, price-watch.sql) with the plan and trip names. A booking only gets a row once the daily
 * check has looked at it, so a brand-new booking shows up here after its first check.
 */
export async function loadMyPriceWatches(): Promise<{ list: MyPriceWatch[]; missingTable: boolean }> {
  if (!supabase) return { list: DEMO_MINE, missingTable: false };
  const { data, error } = await supabase
    .from('price_watches')
    .select('item_id,trip_id,off,last_checked_at,now_price,now_currency,now_link,note,lowest_price,trips(title),itinerary_items(title,day,subtype)')
    .limit(200);
  if (error) return { list: [], missingTable: /price_watches|schema cache|relationship/.test(error.message) };
  const today = new Date().toISOString().slice(0, 10);
  const list = (data as unknown as MyRow[])
    .map((r) => ({
      ...toWatch(r),
      tripId: r.trip_id,
      tripTitle: r.trips?.title ?? 'Trip',
      title: r.itinerary_items?.title ?? 'Booking',
      day: r.itinerary_items?.day ?? null,
      flight: r.itinerary_items?.subtype === 'flight',
    }))
    .filter((w) => !w.day || w.day >= today)
    .sort((a, b) => (a.day ?? '9').localeCompare(b.day ?? '9'));
  return { list, missingTable: false };
}

/** Stops or restarts one watch from the Alerts page (same switch as on the opened plan). */
export async function setMyWatchOff(tripId: string, itemId: string, off: boolean): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('price_watches').update({ off }).eq('item_id', itemId);
  if (error) throw new Error(error.message);
  if (trips.has(tripId)) void load(tripId);
}
