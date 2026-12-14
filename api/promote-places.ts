/// <reference types="node" />
/**
 * Nightly job: adds the places the AI planner keeps suggesting to our catalog, with no approval queue.
 *
 * Vercel runs it once a day (vercel.json "crons", authorised by CRON_SECRET); an admin can also run it from
 * Admin → AI ("Run now"). For each candidate that's popular enough (place-candidates.sql decides):
 *   1. Wikidata, free: a real place with that name within 50 km of the town -> added.
 *   2. Otherwise Google Places Text Search, ONCE per place ever and only under the monthly cap
 *      (GOOGLE_PLACES_SERVER_KEY; about 3.2¢ a call) -> found: added; nothing: rejected for good;
 *      a different-looking name: left as an exception for an admin.
 * Then it works through catalog places that still need a check (places.next_check): Wikidata for any of them,
 * Google only for places in enough real trips, under the same once-per-place rule and monthly cap; Google
 * "closed for good" hides the place. And it hides places it added that nobody uses or that travellers vote down.
 * First of all it folds catalog rows named like a plan ("Lunch at Liberty Public Market") into the real place,
 * with their saves, votes, lists and trips (plan-title-places.sql); the app's own title rules decide.
 *
 * Needs SUPABASE_SERVICE_ROLE_KEY and place-candidates.sql. No personal data goes to Wikidata or Google:
 * only the place's name and town.
 */
import { catalogPlaceOf } from '../src/lib/plan-kind';
import { reply, rpc, serviceMe, signedInUser, type Me } from './_ai';

/** Google Text Search with Pro fields (name, location, status): $32 per 1,000 calls. */
export const GOOGLE_CALL_CENTS = 3.2;
const MAX_PER_RUN = 60;
/** Catalog places checked per run, per kind (Wikidata, Google), after the AI candidates. */
const MAX_PLACE_CHECKS = 40;
const TIME_BUDGET_MS = 240_000;
const NEAR_KM = 50;
const UA = 'GetmethereTravel/1.0 (https://getmethere.travel)';

type Candidate = { id: number; name: string; category: string; subtype: string | null; location: string; city_key: string; people: number; trips: number };
type Point = { lat: number; lon: number };
export type Outcome =
  | { status: 'added'; by: 'wikidata' | 'google'; name: string; wikidata?: string; googleId?: string }
  | { status: 'rejected'; googleStatus: string; note: string }
  | { status: 'exception'; name: string; googleId?: string; note: string }
  | { status: 'waiting'; note: string };

const STOP = new Set(['the', 'of', 'a', 'an', 'and', 'de', 'la', 'le', 'el', 'del', 'di']);
export const norm = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** Same place name? Equal, one inside the other (5+ letters), or most words shared. */
export function sameName(a: string, b: string): boolean {
  const x = norm(a);
  const y = norm(b);
  if (!x || !y) return false;
  if (x === y) return true;
  const [short, long] = x.length <= y.length ? [x, y] : [y, x];
  if (short.length >= 5 && ` ${long} `.includes(` ${short} `)) return true;
  const wa = new Set(x.split(' ').filter((w) => !STOP.has(w)));
  const wb = new Set(y.split(' ').filter((w) => !STOP.has(w)));
  const both = [...wa].filter((w) => wb.has(w)).length;
  return both >= 2 && both / Math.max(wa.size, wb.size) >= 0.6;
}

export function km(a: Point, b: Point): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lon - a.lon) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

async function getJson<T>(url: string, init?: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(url, { ...init, headers: { 'user-agent': UA, ...(init?.headers ?? {}) } });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

/** Where the town is (Open-Meteo's free geocoder), so a match can be checked to be near it. */
export async function townPoint(location: string): Promise<Point | null> {
  const parts = location.split(',').map((p) => p.trim()).filter(Boolean);
  if (!parts.length) return null;
  const data = await getJson<{ results?: { latitude: number; longitude: number; country?: string; admin1?: string }[] }>(
    `https://geocoding-api.open-meteo.com/v1/search?count=5&language=en&format=json&name=${encodeURIComponent(parts[0])}`,
  );
  const hits = data?.results ?? [];
  const hint = parts.slice(1).join(' ').toLowerCase();
  const hit = (hint && hits.find((h) => hint.includes((h.country ?? '').toLowerCase()) || hint.includes((h.admin1 ?? '').toLowerCase()))) || hits[0];
  return hit ? { lat: hit.latitude, lon: hit.longitude } : null;
}

/** Free check: a Wikidata item with this name (or one of its aliases) that has coordinates near the town. */
export async function wikidataMatch(name: string, near: Point | null): Promise<{ id: string; label: string } | null> {
  if (!near) return null;
  const found = await getJson<{ search?: { id: string; label?: string; match?: { text?: string } }[] }>(
    `https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&language=en&uselang=en&type=item&limit=5&search=${encodeURIComponent(name)}`,
  );
  const hits = (found?.search ?? []).filter((h) => sameName(name, h.label ?? '') || sameName(name, h.match?.text ?? '')).slice(0, 4);
  for (const h of hits) {
    const st = await getJson<{ P625?: { value?: { content?: { latitude?: number; longitude?: number } } }[] }>(
      `https://www.wikidata.org/w/rest.php/wikibase/v1/entities/items/${h.id}/statements?property=P625`,
    );
    const c = st?.P625?.[0]?.value?.content;
    if (c && typeof c.latitude === 'number' && typeof c.longitude === 'number' && km(near, { lat: c.latitude, lon: c.longitude }) <= NEAR_KM) {
      return { id: h.id, label: sameName(name, h.label ?? '') ? h.label ?? name : name };
    }
  }
  return null;
}

type GooglePlace = { id: string; displayName?: { text?: string }; location?: { latitude: number; longitude: number }; businessStatus?: string };

/** One Google Text Search for the place in its town. Null when the call itself failed (nothing is charged then). */
export async function googleSearch(key: string, name: string, location: string, near: Point | null): Promise<GooglePlace[] | null> {
  try {
    const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-goog-api-key': key,
        'x-goog-fieldmask': 'places.id,places.displayName,places.location,places.businessStatus',
      },
      body: JSON.stringify({
        textQuery: `${name}, ${location}`,
        pageSize: 3,
        languageCode: 'en',
        ...(near ? { locationBias: { circle: { center: { latitude: near.lat, longitude: near.lon }, radius: NEAR_KM * 1000 } } } : {}),
      }),
    });
    if (!res.ok) return null;
    return ((await res.json()) as { places?: GooglePlace[] }).places ?? [];
  } catch {
    return null;
  }
}

/** What Google's answer means for the candidate. */
export function judgeGoogle(name: string, places: GooglePlace[], near: Point | null): Outcome {
  const close = places.filter((p) => !near || !p.location || km(near, { lat: p.location.latitude, lon: p.location.longitude }) <= NEAR_KM);
  if (!close.length) return { status: 'rejected', googleStatus: 'not_found', note: 'Google found nothing by that name in that town.' };
  const same = close.find((p) => sameName(name, p.displayName?.text ?? ''));
  if (same?.businessStatus === 'CLOSED_PERMANENTLY') return { status: 'rejected', googleStatus: 'closed', note: 'Google says it has closed for good.' };
  if (same) return { status: 'added', by: 'google', name: same.displayName?.text || name, googleId: same.id };
  const best = close[0];
  return { status: 'exception', name: best.displayName?.text ?? '', googleId: best.id, note: `Google’s closest match is “${best.displayName?.text ?? '?'}”.` };
}

async function isCron(request: Request) {
  const secret = process.env.CRON_SECRET;
  return !!secret && request.headers.get('authorization') === `Bearer ${secret}`;
}

async function isAdmin(request: Request): Promise<Me | null> {
  const token = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const user = await signedInUser(token);
  return user && (await rpc<boolean>(user, 'is_admin', {})) === true ? user : null;
}

export async function run(svc: Me) {
  const started = Date.now();
  const tally = { checked: 0, added: 0, rejected: 0, exceptions: 0, googleCalls: 0, hidden: 0 };
  const notes: string[] = [];
  const folded = await foldPlanTitles(svc);
  if (folded.merged || folded.renamed) notes.push(`Folded ${folded.merged + folded.renamed} plan-named places into the real place (${folded.merged} merged, ${folded.renamed} renamed).`);
  tally.hidden = (await rpc<number>(svc, 'place_candidates_demote', {})) ?? 0;

  const ready = (await rpc<Candidate[]>(svc, 'place_candidates_ready', { p_limit: MAX_PER_RUN })) ?? [];
  const [budget] = (await rpc<{ spent_cents: number; cap_cents: number }[]>(svc, 'place_google_budget', {})) ?? [];
  let spent = Number(budget?.spent_cents ?? 0);
  const cap = Number(budget?.cap_cents ?? 0);
  const googleKey = process.env.GOOGLE_PLACES_SERVER_KEY;
  if (!googleKey) notes.push('No GOOGLE_PLACES_SERVER_KEY: only Wikidata checks ran.');
  const towns = new Map<string, Point | null>();

  for (const c of ready) {
    if (Date.now() - started > TIME_BUDGET_MS) {
      notes.push('Stopped for time; the rest wait for the next run.');
      break;
    }
    tally.checked++;
    const townKey = c.location.toLowerCase();
    if (!towns.has(townKey)) towns.set(townKey, await townPoint(c.location));
    const near = towns.get(townKey) ?? null;

    let outcome: Outcome;
    let cost = 0;
    const wd = await wikidataMatch(c.name, near);
    if (wd) outcome = { status: 'added', by: 'wikidata', name: wd.label, wikidata: wd.id };
    else if (!googleKey) outcome = { status: 'waiting', note: 'Not on Wikidata; waiting for a Google key.' };
    else if (spent + GOOGLE_CALL_CENTS > cap) outcome = { status: 'waiting', note: 'Not on Wikidata; Google cap reached this month.' };
    else {
      const places = await googleSearch(googleKey, c.name, c.location, near);
      if (!places) outcome = { status: 'waiting', note: 'Google call failed; will try again.' };
      else {
        cost = GOOGLE_CALL_CENTS;
        spent += cost;
        tally.googleCalls++;
        outcome = judgeGoogle(c.name, places, near);
      }
    }

    await rpc(svc, 'place_candidate_result', {
      p_id: c.id,
      p_status: outcome.status,
      p_checked_by: outcome.status === 'added' ? outcome.by : cost ? 'google' : null,
      p_match_name: outcome.status === 'added' || outcome.status === 'exception' ? outcome.name || null : null,
      p_wikidata: outcome.status === 'added' ? outcome.wikidata ?? null : null,
      p_google_id: (outcome.status === 'added' || outcome.status === 'exception') && outcome.googleId ? outcome.googleId : null,
      p_google_status: cost ? (outcome.status === 'rejected' ? outcome.googleStatus : outcome.status === 'added' ? 'found' : 'unclear') : null,
      p_cost_cents: cost,
      p_note: outcome.status === 'added' ? null : outcome.note,
    });
    if (outcome.status === 'added') tally.added++;
    else if (outcome.status === 'rejected') tally.rejected++;
    else if (outcome.status === 'exception') tally.exceptions++;
    if (spent + GOOGLE_CALL_CENTS > cap && googleKey && !notes.some((n) => n.startsWith('Google cap'))) notes.push('Google cap reached for this month.');
  }

  // Then the places already in the catalog that still need a check (places.next_check, place-candidate-dedupe.sql):
  // Wikidata for any of them, free; Google only for well-used ones, once per place, under the same cap.
  const placeTally = { wikidata: 0, matched: 0, google: 0, closed: 0 };
  type Due = { city_key: string; slug: string; name: string; category: string; location: string; trips: number };
  const dueWiki = (await rpc<Due[]>(svc, 'place_checks_due', { p_kind: 'wikidata', p_limit: MAX_PLACE_CHECKS })) ?? [];
  for (const p of dueWiki) {
    if (Date.now() - started > TIME_BUDGET_MS) break;
    const townKey = p.location.toLowerCase();
    if (!towns.has(townKey)) towns.set(townKey, await townPoint(p.location));
    const near = towns.get(townKey) ?? null;
    const wd = near ? await wikidataMatch(p.name, near) : null;
    await rpc(svc, 'place_check_result', {
      p_city_key: p.city_key,
      p_slug: p.slug,
      p_kind: 'wikidata',
      p_result: wd ? 'matched' : near ? 'not_found' : 'unclear',
      p_id: wd?.id ?? null,
    });
    placeTally.wikidata++;
    if (wd) placeTally.matched++;
  }
  if (googleKey && spent + GOOGLE_CALL_CENTS <= cap && Date.now() - started <= TIME_BUDGET_MS) {
    const dueGoogle = (await rpc<Due[]>(svc, 'place_checks_due', { p_kind: 'google', p_limit: MAX_PLACE_CHECKS })) ?? [];
    for (const p of dueGoogle) {
      if (Date.now() - started > TIME_BUDGET_MS || spent + GOOGLE_CALL_CENTS > cap) break;
      const townKey = p.location.toLowerCase();
      if (!towns.has(townKey)) towns.set(townKey, await townPoint(p.location));
      const near = towns.get(townKey) ?? null;
      const found = await googleSearch(googleKey, p.name, p.location, near);
      if (!found) continue; // the call failed: nothing charged, try again next run
      spent += GOOGLE_CALL_CENTS;
      tally.googleCalls++;
      placeTally.google++;
      const o = judgeGoogle(p.name, found, near);
      const result = o.status === 'added' ? 'found' : o.status === 'rejected' ? o.googleStatus : 'unclear';
      if (result === 'closed') placeTally.closed++;
      await rpc(svc, 'place_check_result', {
        p_city_key: p.city_key,
        p_slug: p.slug,
        p_kind: 'google',
        p_result: result,
        p_id: o.status === 'added' ? o.googleId ?? null : null,
        p_cost_cents: GOOGLE_CALL_CENTS,
      });
    }
  }
  if (placeTally.wikidata || placeTally.google) {
    notes.push(
      `Checked ${placeTally.wikidata} catalog places on Wikidata (${placeTally.matched} matched)` +
        (placeTally.google ? `, ${placeTally.google} on Google (${placeTally.closed} closed, hidden).` : '.'),
    );
  }

  await rpc(svc, 'place_candidate_log_run', {
    p_checked: tally.checked,
    p_added: tally.added,
    p_rejected: tally.rejected,
    p_exceptions: tally.exceptions,
    p_google_calls: tally.googleCalls,
    p_hidden: tally.hidden,
    p_note: notes.join(' ') || null,
  });
  return { ...tally, spentCents: spent, capCents: cap, notes };
}

/**
 * Catalog rows named like a plan: "Lunch at Liberty Public Market" is Liberty Public Market. Each row is read
 * once (places.checks.title); the database moves everything across. No Wikidata or Google calls.
 */
export async function foldPlanTitles(svc: Me, limit = 300) {
  const out = { read: 0, merged: 0, renamed: 0, kept: 0 };
  type Row = { city_key: string; slug: string; name: string; location: string };
  const rows = (await rpc<Row[]>(svc, 'place_title_due', { p_limit: limit })) ?? [];
  for (const r of rows) {
    const to = catalogPlaceOf(r.name, r.location.split(',')[0]);
    const result = await rpc<string>(svc, 'place_title_result', {
      p_city_key: r.city_key,
      p_slug: r.slug,
      p_to_name: to?.name ?? null,
      p_create: to?.sure ?? false,
    });
    out.read++;
    if (result === 'merged') out.merged++;
    else if (result === 'renamed') out.renamed++;
    else if (result === 'kept') out.kept++;
  }
  return out;
}

async function handle(request: Request, allowed: boolean) {
  if (!allowed) return reply({ error: 'Not allowed.' }, 401);
  const svc = serviceMe();
  if (!svc) return reply({ error: 'The server’s Supabase service key isn’t set up.' }, 503);
  return reply(await run(svc));
}

/** Vercel Cron calls GET with the CRON_SECRET. */
export async function GET(request: Request): Promise<Response> {
  return handle(request, await isCron(request));
}

/** Admin → AI "Run now". */
export async function POST(request: Request): Promise<Response> {
  return handle(request, (await isCron(request)) || !!(await isAdmin(request)));
}
