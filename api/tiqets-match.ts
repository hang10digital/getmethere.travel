/// <reference types="node" />
/**
 * Daily job: matches catalog things to do to their Tiqets ticket pages, so ticket links no longer wait for
 * someone to check cities by hand.
 *
 *   GET /api/tiqets-match    Vercel Cron, once a day (vercel.json, CRON_SECRET).
 *
 * 1. Reads Tiqets' public venue sitemap (one ~1.3 MB file) and indexes the venue pages by name.
 * 2. Takes the activity places due a check (ticket_match_due: never checked first, then old matches, then old
 *    misses) and looks each name up in that index. No network call for a place with no name match.
 * 3. For a name match, opens that one venue page and keeps it only if it lists tickets in the place's own city
 *    (src/lib/tiqets-match.ts). A match that stops listing tickets is taken off on its next check.
 * 4. Writes every place it looked at to place_tickets with today's date (path null when there's no match).
 *
 * Free: no API key, no paid calls, at most MAX_PAGES page loads a day. Links still go through /api/go, so
 * they earn the Tiqets commission. Needs place-tickets.sql and SUPABASE_SERVICE_ROLE_KEY.
 */
import { gunzipSync } from 'node:zlib';

import { slug } from '../src/lib/slug';
import { cityGroup } from '../src/lib/ticket-catalog';
import { inCity, namesFor, readVenuePage, venueIndex, type Venue } from '../src/lib/tiqets-match';
import { reply, rpc, serviceMe, type Me } from './_ai';

const SITEMAP = 'https://www.tiqets.com/sitemap/site-map-location-en.xml.gz';
const TIQETS = 'https://www.tiqets.com/en/';
/** Places looked at per run (name lookups are free), and venue pages opened per run (be polite). */
const PER_RUN = 3000;
const MAX_PAGES = 120;
const TIME_BUDGET_MS = 240_000;
const UA = 'GetmethereTravel/1.0 (+https://getmethere.travel)';

type Due = { city_key: string; slug: string; name: string; location: string | null; path: string | null; checked_at: string | null };
type Row = { city_key: string; slug: string; path: string | null; title: string | null; products: number | null; matched_at: string | null; checked_at: string };

async function fetchText(url: string): Promise<{ status: number; text: string } | null> {
  try {
    const res = await fetch(url, { headers: { 'user-agent': UA, accept: 'text/html,application/xml' } });
    const buf = Buffer.from(await res.arrayBuffer());
    const text = buf[0] === 0x1f && buf[1] === 0x8b ? gunzipSync(buf).toString('utf8') : buf.toString('utf8');
    return { status: res.status, text };
  } catch {
    return null;
  }
}

async function save(svc: Me, rows: Row[]) {
  for (let i = 0; i < rows.length; i += 500) {
    await fetch(`${svc.url}/rest/v1/place_tickets?on_conflict=city_key,slug`, {
      method: 'POST',
      headers: { ...svc.headers, 'content-type': 'application/json', prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(rows.slice(i, i + 500)),
    }).catch(() => undefined);
  }
}

/** The city slugs a place's tickets may be filed under: its town, the other parts of its location, its catalog group. */
function citySlugs(p: Due): string[] {
  const keys = new Set([...cityGroup(p.city_key), ...(p.location ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)]);
  return [...keys].map(slug).filter(Boolean);
}

export async function runMatch(svc: Me) {
  const started = Date.now();
  const sitemap = await fetchText(SITEMAP);
  if (!sitemap || sitemap.status !== 200) return { error: `Tiqets sitemap unavailable (${sitemap?.status ?? 'network'})` };
  const index = venueIndex(sitemap.text);
  if (index.size < 500) return { error: `Tiqets sitemap looked wrong (${index.size} venues)` };

  const due = await rpc<Due[]>(svc, 'ticket_match_due', { lim: PER_RUN });
  if (!due) return { error: 'Run place-tickets.sql in Supabase first.' };

  const now = new Date().toISOString();
  const rows: Row[] = [];
  let pages = 0;
  let matched = 0;
  let kept = 0;
  let dropped = 0;
  let blocked = false;
  for (const p of due) {
    if (Date.now() - started > TIME_BUDGET_MS) break;
    const candidates: Venue[] = [];
    // The venue it already had first, so a re-check opens one page.
    if (p.path) for (const list of index.values()) for (const v of list) if (v.path === p.path) candidates.push(v);
    for (const n of namesFor(p.name, p.city_key)) for (const v of index.get(n) ?? []) if (!candidates.some((c) => c.path === v.path)) candidates.push(v);
    if (!candidates.length) {
      if (p.path) dropped++;
      rows.push({ city_key: p.city_key, slug: p.slug, path: null, title: null, products: null, matched_at: null, checked_at: now });
      continue;
    }
    if (pages >= MAX_PAGES || blocked) break; // Leave it due for tomorrow rather than mark it a miss.
    let found: Row | null = null;
    for (const v of candidates.slice(0, 4)) {
      if (pages >= MAX_PAGES) break;
      pages++;
      const page = await fetchText(`${TIQETS}${v.path}/`);
      if (!page || page.status === 403 || page.status === 429 || /cf-chl|challenge-platform/.test(page.text.slice(0, 5000))) {
        blocked = true;
        break;
      }
      if (page.status !== 200) continue;
      const info = readVenuePage(page.text);
      if (inCity(info, citySlugs(p))) {
        found = { city_key: p.city_key, slug: p.slug, path: v.path, title: info.title?.slice(0, 200) ?? null, products: info.products, matched_at: now, checked_at: now };
        break;
      }
    }
    if (blocked) break;
    if (found) {
      if (p.path === found.path) kept++;
      else matched++;
      rows.push(found);
    } else {
      if (p.path) dropped++;
      rows.push({ city_key: p.city_key, slug: p.slug, path: null, title: null, products: null, matched_at: null, checked_at: now });
    }
  }
  await save(svc, rows);
  return { venues: index.size, due: due.length, checked: rows.length, pages, matched, kept, dropped, blocked, seconds: Math.round((Date.now() - started) / 1000) };
}

function isCron(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  return !!secret && request.headers.get('authorization') === `Bearer ${secret}`;
}

export async function GET(request: Request): Promise<Response> {
  if (!isCron(request)) {
    console.warn('tiqets-match: not allowed (CRON_SECRET missing or wrong)');
    return reply({ error: 'Not allowed.' }, 401);
  }
  const svc = serviceMe();
  if (!svc) {
    console.error('tiqets-match: not set up (Supabase service key missing)');
    return reply({ error: 'Not set up.' }, 503);
  }
  const result = await runMatch(svc);
  // One line in Runtime Logs per run, so a stalled matcher is easy to spot.
  console.log('tiqets-match', JSON.stringify(result));
  return reply(result);
}
