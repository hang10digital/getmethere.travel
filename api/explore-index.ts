/// <reference types="node" />
/**
 * Keeps Discover's search index (explore_trips, explore_trip_cities, explore_days) up to date on the server.
 *
 *   GET  /api/explore-index           The job. Supabase's scheduler calls it every 2 minutes when there is work
 *                                      (header x-watch-key = flight_watch_key.key; see explore-index-job.sql), or
 *                                      Vercel's cron (CRON_SECRET).
 *   POST /api/explore-index           Admins (Admin → Content → Explore index → Build): one run now, then the
 *                                      backlog left, so the page can show progress and call again.
 *
 * A run takes trips that are queued (public but never indexed), changed since they were indexed, or indexed by an
 * older FACTS_VERSION, works out their rows with the app's own code (exploreRows) and stores them in batches, for
 * up to 50 seconds. Admins' content edits (hidden places) are read first, so it sees what the app sees.
 * A trip that fails stays queued with the reason and is tried again later (explore-index-retry.sql), never dropped.
 *
 * Env: SUPABASE_SERVICE_ROLE_KEY, CRON_SECRET.
 */
import { editsFromRows, setContentEdits, type ContentKind } from '../src/lib/content-edits';
import { exploreRows, FACTS_VERSION } from '../src/lib/explore-index';
import { ITEM_SELECT, itemFromRow, tripFromRow, type ItemRow, type TripRowBase } from '../src/lib/trip-rows';
import type { ItineraryItem } from '../src/lib/types';
import { reply, rpc, serviceMe, signedInUser, type Me } from './_ai';
import '../src/lib/geo-now';

// A batch can take 10-20 s (big trips, and saving routes since FACTS_VERSION 5), so stop starting new ones well
// before Vercel's 60 s limit.
const TIME_BUDGET_MS = 35_000;
/** Trips asked for at once. */
const BATCH = 100;
/** Trips whose plans are fetched in one request (Supabase answers at most 1,000 rows a request; we page anyway). */
const ITEM_CHUNK = 50;

async function db<T>(svc: Me, path: string, init: { method?: string; body?: unknown; range?: [number, number] } = {}): Promise<T | null> {
  try {
    const res = await fetch(`${svc.url}/rest/v1/${path}`, {
      method: init.method ?? 'GET',
      headers: {
        ...svc.headers,
        'content-type': 'application/json',
        ...(init.range ? { Range: `${init.range[0]}-${init.range[1]}`, 'Range-Unit': 'items' } : {}),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
    const text = await res.text();
    if (!res.ok) {
      lastReadError = `${res.status} ${text.slice(0, 200)}`;
      return null;
    }
    return (text ? JSON.parse(text) : ([] as unknown)) as T;
  } catch (e) {
    lastReadError = (e as Error).message;
    return null;
  }
}

/** Why the last read failed (Supabase's answer), saved with the failed trips so Admin can show it. */
let lastReadError = '';

const inList = (ids: string[]) => `(${ids.join(',')})`;

async function loadEdits(svc: Me) {
  const rows = await db<{ kind: ContentKind; key: string; data: Record<string, unknown> }[]>(svc, 'site_content?select=kind,key,data');
  setContentEdits(editsFromRows(rows ?? []));
}

/** Every plan of these trips, a few trips at a time, paging past Supabase's 1,000-row answers. */
async function itemsOf(svc: Me, ids: string[]): Promise<ItineraryItem[] | null> {
  const out: ItineraryItem[] = [];
  for (let i = 0; i < ids.length; i += ITEM_CHUNK) {
    const chunk = ids.slice(i, i + ITEM_CHUNK);
    for (let from = 0; ; from += 1000) {
      const rows = await db<ItemRow[]>(svc, `itinerary_items?select=${ITEM_SELECT}&trip_id=in.${inList(chunk)}&order=id`, { range: [from, from + 999] });
      if (!rows) return null;
      out.push(...rows.map(itemFromRow));
      if (rows.length < 1000) break;
    }
  }
  return out;
}

type Backlog = { queued: number; stale: number; outdated: number; failed?: number; last_error?: string | null };
export type RunResult = {
  indexed: number;
  failed: number;
  /** queued/stale/outdated: due now; failed: waiting to be tried again (lastError says why). */
  left: { queued: number; stale: number; outdated: number; failed: number; lastError: string | null } | null;
  timedOut: boolean;
};

/** An RPC call that throws with Supabase's own reason, so a broken setup shows up in Admin instead of "Done. 0". */
async function call<T>(svc: Me, name: string, args: Record<string, unknown>): Promise<T> {
  const res = await fetch(`${svc.url}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { ...svc.headers, 'content-type': 'application/json' },
    body: JSON.stringify(args),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${name} failed (${res.status}): ${text.slice(0, 300)}`);
  return (text ? JSON.parse(text) : null) as T;
}

/** Stores a batch; the number stored, or the reason the whole call failed. */
async function storeMany(svc: Me, rows: unknown[]): Promise<number | string> {
  try {
    const res = await fetch(`${svc.url}/rest/v1/rpc/explore_store_many`, {
      method: 'POST',
      headers: { ...svc.headers, 'content-type': 'application/json' },
      body: JSON.stringify({ p_version: FACTS_VERSION, p_rows: rows }),
    });
    const text = await res.text();
    if (!res.ok) return `Store failed (${res.status}): ${text.slice(0, 200)}`;
    return Number(JSON.parse(text)) || 0;
  } catch (e) {
    return `Store failed: ${(e as Error).message}`;
  }
}

export async function runIndex(svc: Me, budgetMs = TIME_BUDGET_MS): Promise<RunResult> {
  const started = Date.now();
  await loadEdits(svc);
  let indexed = 0;
  let failed = 0;
  let timedOut = false;
  const tried = new Set<string>();
  for (;;) {
    if (Date.now() - started > budgetMs) {
      timedOut = true;
      break;
    }
    const ids = ((await call<string[]>(svc, 'explore_index_job_todo', { p_version: FACTS_VERSION, p_limit: BATCH })) ?? []).filter((id) => !tried.has(id));
    if (!ids.length) break;
    ids.forEach((id) => tried.add(id));
    const [tripRows, items] = await Promise.all([
      db<TripRowBase[]>(svc, `trips?select=*,trip_members(*)&id=in.${inList(ids)}`),
      itemsOf(svc, ids),
    ]);
    if (!tripRows || !items) {
      // Reading is the same for every trip, so stop and show the reason (Admin's Build shows it in red).
      throw new Error(`Couldn't read the ${tripRows ? 'plans' : 'trips'}: ${lastReadError}`);
    }
    const byTrip = new Map<string, ItineraryItem[]>();
    for (const it of items) (byTrip.get(it.tripId) ?? byTrip.set(it.tripId, []).get(it.tripId)!).push(it);
    const rows: { trip: string; facts: unknown; cities: unknown }[] = [];
    for (const r of tripRows) {
      try {
        const trip = tripFromRow(r);
        const { facts, cities } = exploreRows(trip, byTrip.get(trip.id) ?? []);
        rows.push({ trip: trip.id, facts, cities });
      } catch (e) {
        // Kept on the queue with the reason, and tried again later.
        await rpc(svc, 'explore_index_failed', { p_trips: [r.id], p_error: `App code: ${(e as Error).message}` });
        failed += 1;
      }
    }
    if (!rows.length) continue;
    const stored = await storeMany(svc, rows);
    if (typeof stored === 'string') {
      await rpc(svc, 'explore_index_failed', { p_trips: rows.map((r) => r.trip), p_error: stored });
      failed += rows.length;
      continue;
    }
    indexed += stored;
    failed += rows.length - stored;
  }
  const [left] = (await call<Backlog[]>(svc, 'explore_index_backlog', { p_version: FACTS_VERSION })) ?? [];
  return {
    indexed,
    failed,
    left: left
      ? { queued: Number(left.queued), stale: Number(left.stale), outdated: Number(left.outdated), failed: Number(left.failed ?? 0), lastError: left.last_error ?? null }
      : null,
    timedOut,
  };
}

async function allowedRun(svc: Me, request: Request): Promise<boolean> {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get('authorization') === `Bearer ${secret}`) return true;
  const given = request.headers.get('x-watch-key') ?? '';
  if (given.length < 32) return false;
  const [row] = (await db<{ key: string }[]>(svc, 'flight_watch_key?select=key&id=eq.1')) ?? [];
  return !!row && row.key === given;
}

export async function GET(request: Request): Promise<Response> {
  const svc = serviceMe();
  if (!svc) return reply({ error: 'Not set up.' }, 503);
  if (!(await allowedRun(svc, request))) return reply({ error: 'Not allowed.' }, 401);
  try {
    return reply(await runIndex(svc));
  } catch (e) {
    return reply({ error: (e as Error).message }, 500);
  }
}

export async function POST(request: Request): Promise<Response> {
  const svc = serviceMe();
  if (!svc) return reply({ error: 'The server key (SUPABASE_SERVICE_ROLE_KEY) isn’t set up in Vercel.' }, 503);
  const user = await signedInUser((request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, ''));
  if (!user || (await rpc<boolean>(user, 'is_admin', {})) !== true) return reply({ error: 'Admins only.' }, 403);
  // Shorter runs, so the admin page can show progress between them.
  try {
    return reply(await runIndex(svc, 20_000));
  } catch (e) {
    return reply({ error: (e as Error).message }, 500);
  }
}
