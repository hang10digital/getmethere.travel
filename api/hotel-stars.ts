/// <reference types="node" />
/**
 * GET /api/hotel-stars: fills in hotel class (places.stars) for catalog stays, from OpenStreetMap.
 *
 * Supabase's scheduler calls it every 15 minutes while stays are waiting (hotel-class-popular.sql), with the
 * x-watch-key header; Vercel Cron's CRON_SECRET works too. Each call asks OpenStreetMap's search about the
 * next stays, best known first, one a second as its usage policy asks, for about 45 seconds. A hit only
 * counts when it is a place to stay with the same name (and, when we know where the hotel is, within 3 km).
 * Its "stars" tag, if any, becomes the hotel's class; either way stars_checked_at records the check, so each
 * hotel is asked once. Only the hotel's name and town are sent.
 */
import { reply, serviceMe, type Me } from './_ai';
import { sameName } from './promote-places';

const TIME_BUDGET_MS = 45_000;
const BATCH = 45;
const GAP_MS = 1_100;
const NEAR_KM = 3;
const UA = 'GetmethereTravel/1.0 (https://getmethere.travel)';
const STAY_TYPES = new Set(['hotel', 'hostel', 'guest_house', 'motel', 'apartment', 'chalet', 'camp_site', 'resort', 'alpine_hut']);

type Due = { city_key: string; slug: string; name: string; location: string | null; lat: number | null; lng: number | null };
type Hit = { lat: string; lon: string; name?: string; category?: string; type?: string; extratags?: Record<string, string> | null };

async function db<T>(svc: Me, path: string, init: { method?: string; body?: unknown } = {}): Promise<T | null> {
  try {
    const res = await fetch(`${svc.url}/rest/v1/${path}`, {
      method: init.method ?? 'GET',
      headers: { ...svc.headers, 'content-type': 'application/json' },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
    if (!res.ok) return null;
    const text = await res.text();
    return (text ? JSON.parse(text) : ([] as unknown)) as T;
  } catch {
    return null;
  }
}

function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = Math.PI / 180;
  const x = (b.lng - a.lng) * r * Math.cos(((a.lat + b.lat) / 2) * r);
  const y = (b.lat - a.lat) * r;
  return Math.sqrt(x * x + y * y) * 6371;
}

/** The hotel's class from OpenStreetMap: 1-5, null when it has none, undefined when the lookup failed (try again later). */
export async function osmStars(p: Due): Promise<number | null | undefined> {
  const town = (p.location ?? '').split(',')[0].trim();
  const q = town && !p.name.toLowerCase().includes(town.toLowerCase()) ? `${p.name}, ${town}` : p.name;
  let hits: Hit[];
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=3&extratags=1&q=${encodeURIComponent(q)}`, {
      headers: { 'User-Agent': UA, 'Accept-Language': 'en' },
    });
    if (!res.ok) return undefined;
    hits = (await res.json()) as Hit[];
  } catch {
    return undefined;
  }
  const hit = hits.find((h) => {
    const stay = h.category === 'tourism' ? STAY_TYPES.has(h.type ?? '') : h.category === 'building' && h.type === 'hotel';
    if (!stay || !h.name || !sameName(h.name, p.name)) return false;
    if (p.lat != null && p.lng != null && km({ lat: p.lat, lng: p.lng }, { lat: Number(h.lat), lng: Number(h.lon) }) > NEAR_KM) return false;
    return true;
  });
  // Only the number before any letter ("4", "4S" = superior): anything else isn't a class we can show.
  const n = Number(/^\s*([1-5])/.exec(hit?.extratags?.stars ?? '')?.[1]);
  return n >= 1 && n <= 5 ? n : null;
}

export async function runStars(svc: Me, budget = TIME_BUDGET_MS) {
  const started = Date.now();
  const due =
    (await db<Due[]>(svc, `places?select=city_key,slug,name,location,lat,lng&category=eq.stay&stars_checked_at=is.null&order=fame.desc.nullslast,name&limit=${BATCH}`)) ?? [];
  const out = { checked: 0, rated: 0, failed: 0, left: 0 };
  for (const p of due) {
    if (Date.now() - started > budget) break;
    const t = Date.now();
    const stars = await osmStars(p);
    if (stars === undefined) out.failed++;
    else {
      await db(svc, `places?city_key=eq.${encodeURIComponent(p.city_key)}&slug=eq.${encodeURIComponent(p.slug)}`, {
        method: 'PATCH',
        body: { stars, stars_checked_at: new Date().toISOString() },
      });
      out.checked++;
      if (stars) out.rated++;
    }
    const wait = GAP_MS - (Date.now() - t);
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  }
  out.left = Math.max(0, due.length - out.checked - out.failed);
  return out;
}

async function allowed(svc: Me, request: Request): Promise<boolean> {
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
  if (!(await allowed(svc, request))) return reply({ error: 'Not allowed.' }, 401);
  return reply(await runStars(svc));
}
