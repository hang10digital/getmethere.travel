/// <reference types="node" />
/**
 * Nightly map check: places every Explore route's stops on the map and stores the points (route-points.sql), so
 * no map draws a stop in the wrong place ("Carmel" on a California drive was put in Indiana).
 *
 * For each route that's new, changed, or not checked in 30 days (map_check_queue): every stop's towns by that
 * name in that country (Open-Meteo, free), the one that fits between its neighbours (src/lib/city-pick.ts),
 * Wikidata's search for a stop that's still a wild detour, and no pin for an ambiguous stop that still is.
 * Stops still far off the line are flagged for Admin → Data health → Map points. Stops an admin decided
 * (locked) keep their point. Only town names go out; no personal data.
 *
 * Vercel Cron runs it nightly (CRON_SECRET); an admin can run it from Admin → Data health. Needs
 * SUPABASE_SERVICE_ROLE_KEY.
 */
import { fillCountries, kmBetween, openMeteoHits, resolveAlong, wikidataHits, type CityHit } from '../src/lib/city-pick';
import { reply, rpc, serviceMe, signedInUser, type Me } from './_ai';

const TIME_BUDGET_MS = 240_000;
const UA = 'GetmethereTravel/1.0 (https://getmethere.travel)';
const init: RequestInit = { headers: { 'user-agent': UA } };

type QueueRow = {
  route_key: string;
  slug: string;
  names: string[];
  countries: string[];
  modes: string[] | null;
  points: ([number, number] | null)[] | null;
  labels: string[] | null;
  /** Each stop's state or province (null until checked after route-regions.sql). */
  regions: (string | null)[] | null;
  locked: number[] | null;
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Per-run cache, so "Rome, Italy" is looked up once however many routes pass through it. */
function cached(fn: (name: string, country?: string) => Promise<CityHit[]>, swallow = true) {
  const seen = new Map<string, Promise<CityHit[]>>();
  return (name: string, country?: string) => {
    const k = `${name.toLowerCase()}|${(country ?? '').toLowerCase()}`;
    if (!seen.has(k)) seen.set(k, swallow ? fn(name, country).catch(() => []) : fn(name, country));
    return seen.get(k)!;
  };
}

export async function checkRoute(
  row: Pick<QueueRow, 'names' | 'countries' | 'modes' | 'points' | 'labels' | 'locked'> & { regions?: QueueRow['regions'] },
  om: (n: string, c?: string) => Promise<CityHit[]>,
  wd: (n: string, c?: string) => Promise<CityHit[]>,
) {
  const locked = new Set(row.locked ?? []);
  const countries = fillCountries(row.names.map((_, i) => row.countries[i] || undefined));
  const cands = await Promise.all(
    row.names.map(async (name, i) => {
      if (locked.has(i)) {
        const p = row.points?.[i];
        return p ? [{ lat: p[0], lng: p[1], label: row.labels?.[i] || name, region: row.regions?.[i] || undefined, source: 'stored' as const }] : [];
      }
      const hits = await om(name, countries[i]);
      if (hits.length || row.countries[i] || !countries[i]) return hits;
      // The country is a neighbour's guess: Wikidata there ("Patras" is Greek: GeoNames calls it Pátra), else anywhere.
      const wiki = await wd(name, countries[i]);
      return wiki.length ? wiki : om(name);
    }),
  );
  const { points, flagged } = await resolveAlong(
    cands,
    (i) => (locked.has(i) ? Promise.resolve([]) : wd(row.names[i], countries[i])),
    row.modes ?? [],
  );
  // A locked stop the admin took off the map stays off.
  const out = points.map((p, i) => (locked.has(i) && !row.points?.[i] ? null : p));
  // Each stop's state or province, so Explore → Routes finds "california" (list_routes). A Wikidata match has none:
  // it borrows a GeoNames match of that name within 50 km.
  const regions = out.map((p, i) => {
    const at = p ?? flagged.find((f) => f.i === i)?.at;
    if (!at) return null;
    return at.region || cands[i].find((c) => c.region && kmBetween(c, at) < 50)?.region || null;
  });
  return {
    regions,
    points: out.map((p) => (p ? [Math.round(p.lat * 1e5) / 1e5, Math.round(p.lng * 1e5) / 1e5] : null)),
    labels: out.map((p, i) => p?.label ?? flagged.find((f) => f.i === i)?.at?.label ?? ''),
    flags: flagged
      .filter((f) => !locked.has(f.i))
      .map((f) => ({ i: f.i, note: f.note, dropped: f.dropped, ...(f.at ? { at: [f.at.lat, f.at.lng], match: f.at.label ?? '' } : {}) })),
  };
}

export async function run(svc: Me, limit = 300) {
  const started = Date.now();
  const queue = (await rpc<QueueRow[]>(svc, 'map_check_queue', { p_limit: limit })) ?? [];
  const om = cached(async (n, c) => {
    await sleep(60); // gentle on the free geocoder
    return openMeteoHits(n, c, init);
  });
  // Wikidata failing (busy) fails the route, so it's tried again next night instead of stored half-checked.
  const wd = cached((n, c) => wikidataHits(n, c, init), false);
  const tally = { queued: queue.length, checked: 0, flagged: 0, dropped: 0, failed: 0, flaggedRoutes: [] as string[] };
  for (const row of queue) {
    if (Date.now() - started > TIME_BUDGET_MS) break;
    try {
      const got = await checkRoute(row, om, wd);
      const res = await fetch(`${svc.url}/rest/v1/route_points?on_conflict=route_key`, {
        method: 'POST',
        headers: { ...svc.headers, 'content-type': 'application/json', prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({
          route_key: row.route_key,
          names: row.names,
          countries: row.countries,
          points: got.points,
          labels: got.labels,
          regions: got.regions,
          flags: got.flags,
          locked: row.locked ?? [],
          checked_at: new Date().toISOString(),
        }),
      });
      if (!res.ok) throw new Error(`save ${res.status}`);
      tally.checked++;
      if (got.flags.length) {
        tally.flagged++;
        tally.flaggedRoutes.push(row.slug);
      }
      tally.dropped += got.flags.filter((f) => f.dropped).length;
    } catch {
      tally.failed++;
    }
  }
  return tally;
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

/** Admin → Data health "Check maps now". */
export async function POST(request: Request): Promise<Response> {
  return handle(request, (await isCron(request)) || !!(await isAdmin(request)));
}
