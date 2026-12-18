/**
 * POST /api/photos  { subjects: [{ id, kind, title, town?, category?, stock? }] }
 *
 * Every photo the site shows for a thing that has none of its own (a lounge, a city, a neighbourhood, a place
 * on a card) is looked up ONCE, here on the server, and stored in stored_photos (stored-photos.sql). Visitors'
 * browsers never search Wikipedia or Unsplash: a page asks this once for all its cards and gets stored answers.
 *
 * For a subject not stored yet: a real photo first (a place: its own Wikipedia article, then Wikipedia, Commons
 * and Openverse, with the admin photo tools' matching rules; a plan: its own article, else its town's; a name:
 * the lead photo of its Wikipedia article), else
 * a stock photo of its kind (`stock`, a stand-in kind) picked from the stored stock library, else none. A stock
 * pick or a none is looked at again after RECHECK days, so a real photo replaces it once one turns up; a real
 * photo stays until an admin changes it. Each answer carries alt text.
 *
 * Without the table or SUPABASE_SERVICE_ROLE_KEY it still answers (nothing is kept).
 */
import { cityImage, findPlacePhoto, setGeocoder, wikiImage, wikimediaUrl, type LatLng } from '../src/lib/photo-finder';
import { BUILT_IN, STAND_IN, type StockPhoto } from '../src/lib/stand-in-searches';
import { supabaseConfig } from './_profile';
import { stockSearch } from './_stock';
import { json } from './_travelpayouts';

type Category = 'stay' | 'activity' | 'travel' | 'other';
type Subject = { id: string; kind: 'place' | 'item' | 'name' | 'city'; title: string; town?: string; category?: Category; stock?: string };
type Status = 'found' | 'stock' | 'none';
export type StoredPhoto = { url: string; credit?: string; link?: string; alt: string; stock: boolean };
type Row = { id: string; url: string | null; credit: string | null; link: string | null; alt: string | null; status: Status; checked_at: string };

const RECHECK = 60 * 864e5;
/** New lookups per request, and how long they may take: the rest come back as `pending` and are asked again. */
const MAX_NEW = 12;
const BUDGET_MS = 9000;

// The town's map position keeps photos of another town's namesake out (the app uses its own geocoder).
const towns = new Map<string, Promise<LatLng | null>>();
setGeocoder((town) => {
  let job = towns.get(town);
  if (!job) {
    job = fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(town)}&count=1&language=en&format=json`, { signal: AbortSignal.timeout(5000) })
      .then((r) => (r.ok ? (r.json() as Promise<{ results?: { latitude: number; longitude: number }[] }>) : {}))
      .then((d: { results?: { latitude: number; longitude: number }[] }) => (d.results?.[0] ? { lat: d.results[0].latitude, lng: d.results[0].longitude } : null))
      .catch(() => null);
    towns.set(town, job);
  }
  return job;
});

function db(): { url: string; headers: Record<string, string> } | null {
  const c = supabaseConfig();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return c && key ? { url: `${c.url}/rest/v1/stored_photos`, headers: { apikey: key, authorization: `Bearer ${key}` } } : null;
}

async function readRows(ids: string[]): Promise<Map<string, Row>> {
  const d = db();
  const out = new Map<string, Row>();
  if (!d || !ids.length) return out;
  const list = ids.map((i) => `"${i.replace(/["\\]/g, '')}"`).join(',');
  const res = await fetch(`${d.url}?select=id,url,credit,link,alt,status,checked_at&id=in.(${encodeURIComponent(list)})`, { headers: d.headers, signal: AbortSignal.timeout(5000) }).catch(() => null);
  if (!res?.ok) return out;
  for (const r of (await res.json().catch(() => [])) as Row[]) out.set(r.id, r);
  return out;
}

async function writeRows(rows: (Omit<Row, 'checked_at'> & { subject: Subject })[]): Promise<void> {
  const d = db();
  if (!d || !rows.length) return;
  const now = new Date().toISOString();
  await fetch(`${d.url}?on_conflict=id`, {
    method: 'POST',
    headers: { ...d.headers, 'content-type': 'application/json', prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify(rows.map((r) => ({ ...r, checked_at: now }))),
    signal: AbortSignal.timeout(5000),
  }).catch(() => undefined);
}

/** The same stock photo for the same subject every time (so a card doesn't change between visits). */
const pickFor = <T>(id: string, list: T[]): T => list[[...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % list.length];

const pools = new Map<string, Promise<StockPhoto[]>>();
/** A stand-in kind's stock library: its stored searches, else the built-in backup photos. */
function poolFor(kind: string): Promise<StockPhoto[]> {
  let job = pools.get(kind);
  if (!job) {
    job = Promise.all((STAND_IN[kind] ?? []).map((q) => stockSearch(q, 30, true).then((r) => r.photos))).then((lists) => {
      const seen = new Set<string>();
      const found = lists.flat().filter((p) => !seen.has(p.url) && !!seen.add(p.url));
      return found.length ? found : (BUILT_IN[kind] ?? []);
    });
    pools.set(kind, job);
  }
  return job;
}

/** Alt text: what the photo shows, for search engines and screen readers. */
const placeAlt = (s: Subject) => {
  if (s.kind === 'city') return s.title.trim();
  const town = s.town?.split(',')[0].trim();
  return town && !s.title.toLowerCase().includes(town.toLowerCase()) ? `${s.title.trim()}, ${town}` : s.title.trim();
};
const stockAlt = (s: Subject) => `Stock photo standing in for ${placeAlt(s)}`;

async function resolve(s: Subject): Promise<Omit<Row, 'checked_at'>> {
  const found =
    s.kind === 'place'
      ? await findPlacePhoto(s.title, s.town, s.category).catch(() => null)
      : s.kind === 'item'
        ? // A plan: its own article ("Fushimi Inari Kyoto"), else its town's.
          ((await wikiImage([s.title, s.town].filter(Boolean).join(' '), s.title).catch(() => null)) ??
          (s.town ? await wikiImage(s.town).catch(() => null) : null))
        : s.kind === 'city'
          ? await cityImage(s.title, s.town).catch(() => null)
          : await wikiImage(s.title).catch(() => null);
  // A plan that fell back to its town's photo is described as the town.
  const alt = s.kind === 'item' && s.town && found?.credit && !found.credit.toLowerCase().includes(s.title.toLowerCase().slice(0, 12)) ? s.town.split(',')[0].trim() : placeAlt(s);
  if (found) return { id: s.id, url: wikimediaUrl(found.url), credit: found.credit ?? null, link: found.link ?? null, alt, status: 'found' };
  const pool = s.stock ? await poolFor(s.stock).catch(() => [] as StockPhoto[]) : [];
  if (pool.length) {
    const p = pickFor(s.id, pool);
    return { id: s.id, url: p.url, credit: p.credit, link: p.link, alt: stockAlt(s), status: 'stock' };
  }
  return { id: s.id, url: null, credit: null, link: null, alt: null, status: 'none' };
}

const answer = (r: Pick<Row, 'url' | 'credit' | 'link' | 'alt' | 'status'>): StoredPhoto | null =>
  r.url ? { url: r.url, credit: r.credit ?? undefined, link: r.link ?? undefined, alt: r.alt ?? '', stock: r.status === 'stock' } : null;

const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export async function POST(request: Request): Promise<Response> {
  const body = (await request.json().catch(() => null)) as { subjects?: unknown[] } | null;
  const subjects: Subject[] = [];
  for (const raw of (body?.subjects ?? []).slice(0, 60)) {
    const r = raw as Record<string, unknown>;
    const id = clean(r.id, 200);
    const title = clean(r.title, 120);
    if (!id || title.length < 2) continue;
    subjects.push({
      id,
      kind: r.kind === 'place' || r.kind === 'item' || r.kind === 'city' ? r.kind : 'name',
      title,
      town: clean(r.town, 80) || undefined,
      category: (['stay', 'activity', 'travel', 'other'] as const).find((c) => c === r.category),
      stock: STAND_IN[clean(r.stock, 40)] ? clean(r.stock, 40) : undefined,
    });
  }
  const rows = await readRows(subjects.map((s) => s.id));
  const photos: Record<string, StoredPhoto | null> = {};
  const todo: Subject[] = [];
  for (const s of subjects) {
    const r = rows.get(s.id);
    if (r) photos[s.id] = answer(r);
    // Not stored yet, or a stand-in / nothing due another look for a real photo.
    if (!r || (r.status !== 'found' && Date.now() - Date.parse(r.checked_at) > RECHECK)) todo.push(s);
  }
  const started = Date.now();
  const pending: string[] = [];
  const done: (Omit<Row, 'checked_at'> & { subject: Subject })[] = [];
  const queue = todo.slice(0, MAX_NEW);
  pending.push(...todo.slice(MAX_NEW).filter((s) => !(s.id in photos)).map((s) => s.id));
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let s = queue.shift(); s; s = queue.shift()) {
        if (Date.now() - started > BUDGET_MS) {
          if (!(s.id in photos)) pending.push(s.id);
          continue;
        }
        const r = await resolve(s);
        const old = rows.get(s.id);
        // A re-check that found nothing better keeps the stand-in it had.
        if (old?.url && r.status !== 'found') continue;
        done.push({ ...r, subject: s });
        photos[s.id] = answer(r);
      }
    }),
  );
  await writeRows(done);
  return json({ photos, pending }, 0);
}
