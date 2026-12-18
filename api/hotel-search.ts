/**
 * GET /api/hotel-search?where=San%20Diego&checkin=2027-01-15&checkout=2027-01-18[&adults=2&rooms=1]
 *   Hotels in a place with live prices for those dates, from Stay22's Direct Travel API
 *   (https://dev.stay22.com/docs/api). Every result's booking link carries our Stay22 ID, so a booking
 *   earns a commission and Stay22 / the booking site stays the merchant of record (we never take payment).
 *
 * Needs the Vercel env var STAY22_API_KEY (server-only, made in hub.stay22.com → Settings → API).
 * Without it the answer is { configured: false } and the Search tab shows Stay22's price map instead,
 * which needs no key. Stay22 asks partners not to store listings, so nothing is saved: each answer is
 * only cached on Vercel's CDN for 10 minutes, so the same city and dates cost one request per ten minutes.
 */
type Req = { query: Record<string, string | string[] | undefined> };
type Res = {
  status: (n: number) => Res;
  setHeader: (k: string, v: string) => void;
  json: (b: unknown) => void;
};

const KEY = (process.env.STAY22_API_KEY ?? '').trim();
const AID = process.env.EXPO_PUBLIC_STAY22_AID ?? process.env.STAY22_AID ?? '';
const BASE = process.env.STAY22_API_URL ?? 'https://api.stay22.com/v3/accommodations';
const CACHE = 10 * 60;

export type HotelOffer = { supplier: string; total: number; link: string };

export type HotelResult = {
  id: string;
  name: string;
  /** Stay22's link to the best-paying site for this hotel, with our ID. */
  url: string;
  photo?: string;
  address?: string;
  lat?: number;
  lng?: number;
  stars?: number;
  /** Guest rating out of 10, and how many reviews. */
  rating?: number;
  reviews?: number;
  freeCancellation?: boolean;
  /** Cheapest total for the whole stay, and per night. */
  total?: number;
  nightly?: number;
  offers: HotelOffer[];
};

export type HotelAnswer = {
  configured: boolean;
  where: string;
  checkin?: string;
  checkout?: string;
  nights?: number;
  currency: string;
  hotels: HotelResult[];
  total?: number;
  error?: string;
};

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() ?? '';
const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);

/** Makes sure a booking link carries our Stay22 ID, in case the key belongs to another account. */
function withAid(link: string) {
  if (!AID || !link) return link;
  try {
    const u = new URL(link);
    if (u.hostname.endsWith('stay22.com') && !u.searchParams.get('aid')) u.searchParams.set('aid', AID);
    return u.toString();
  } catch {
    return link;
  }
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function toHotel(r: any): HotelResult | null {
  if (!r?.name) return null;
  const offers: HotelOffer[] = Object.entries((r.suppliers ?? {}) as Record<string, any>)
    .map(([supplier, s]) => ({ supplier, total: num(s?.price?.total) ?? NaN, link: withAid(String(s?.link ?? '')) }))
    .filter((o) => Number.isFinite(o.total) && o.total > 0 && o.link)
    .sort((a, b) => a.total - b.total);
  const supplierMedia = Object.values((r.suppliers ?? {}) as Record<string, any>).find((s) => s?.media?.thumbnail || s?.media?.images?.length);
  const rating = r.rating ?? Object.values((r.suppliers ?? {}) as Record<string, any>).find((s) => s?.rating)?.rating;
  return {
    id: String(r.id ?? r.name),
    name: String(r.name),
    url: withAid(String(r.url ?? offers[0]?.link ?? '')),
    photo: r.media?.thumbnail ?? supplierMedia?.media?.thumbnail ?? supplierMedia?.media?.images?.[0],
    address: r.location?.address,
    lat: num(r.location?.coordinates?.lat),
    lng: num(r.location?.coordinates?.lng),
    stars: num(rating?.hotelStars) ?? undefined,
    rating: num(rating?.value),
    reviews: num(rating?.count),
    freeCancellation: !!(r.policies?.freeCancellation ?? Object.values((r.suppliers ?? {}) as Record<string, any>).some((s) => s?.policies?.freeCancellation)),
    total: offers[0]?.total,
    offers,
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/**
 * Stay22's hotels in a place for these dates (no CDN cache): shared with the price watch checker
 * (api/price-watch.ts). Null when there's no key or Stay22 didn't answer.
 */
export async function fetchStay22(where: string, checkin: string, checkout: string, adults = 2, rooms = 1, currency = 'USD'): Promise<{ hotels: HotelResult[]; currency: string } | null> {
  if (!KEY || !where || !isDay(checkin) || !isDay(checkout) || checkout <= checkin) return null;
  const q = new URLSearchParams({ address: where.slice(0, 120), adults: String(adults), rooms: String(rooms), pageSize: '40', currency, type: 'hotel', checkin, checkout });
  if (AID) {
    q.set('aid', AID);
    q.set('campaign', 'getmethere-pricewatch');
  }
  try {
    const r = await fetch(`${BASE}?${q}`, { headers: { 'X-API-KEY': KEY, Accept: 'application/json' } });
    const body = await r.json().catch(() => null);
    if (!r.ok || !body) return null;
    const hotels = ((body.results ?? []) as unknown[]).map(toHotel).filter((h): h is HotelResult => !!h);
    return { hotels, currency: String(body.meta?.currency ?? currency) };
  } catch {
    return null;
  }
}

/** Whether hotel prices can be checked at all (STAY22_API_KEY is set). */
export const stay22Ready = () => !!KEY;

export default async function handler(req: Req, res: Res) {
  const where = one(req.query.where).slice(0, 120);
  const checkin = one(req.query.checkin);
  const checkout = one(req.query.checkout);
  const adults = Math.min(Math.max(Number(one(req.query.adults)) || 2, 1), 16);
  const rooms = Math.min(Math.max(Number(one(req.query.rooms)) || 1, 1), 8);
  const base: HotelAnswer = { configured: !!KEY, where, checkin, checkout, currency: 'USD', hotels: [] };

  if (!KEY) {
    res.setHeader('Cache-Control', 'public, s-maxage=3600');
    return res.status(200).json(base);
  }
  if (!where || (checkin && !isDay(checkin)) || (checkout && !isDay(checkout)) || (checkin && checkout && checkout <= checkin)) {
    return res.status(400).json({ ...base, error: 'bad request' });
  }

  const q = new URLSearchParams({ address: where, adults: String(adults), rooms: String(rooms), pageSize: '40', currency: 'USD', type: 'hotel' });
  if (checkin && checkout) {
    q.set('checkin', checkin);
    q.set('checkout', checkout);
  }
  if (AID) {
    q.set('aid', AID);
    q.set('campaign', 'getmethere-search');
  }
  try {
    const r = await fetch(`${BASE}?${q}`, { headers: { 'X-API-KEY': KEY, Accept: 'application/json' } });
    const body = await r.json().catch(() => null);
    if (!r.ok || !body) {
      res.setHeader('Cache-Control', 'public, s-maxage=60');
      return res.status(200).json({ ...base, error: body?.code ?? `status ${r.status}` });
    }
    const nights = num(body.meta?.nights) ?? (checkin && checkout ? Math.round((Date.parse(checkout) - Date.parse(checkin)) / 864e5) : undefined);
    const hotels = ((body.results ?? []) as unknown[])
      .map(toHotel)
      .filter((h): h is HotelResult => !!h)
      .map((h) => ({ ...h, nightly: h.total && nights ? Math.round(h.total / nights) : undefined }));
    res.setHeader('Cache-Control', `public, s-maxage=${CACHE}, stale-while-revalidate=${CACHE}`);
    return res.status(200).json({ ...base, nights, currency: body.meta?.currency ?? 'USD', total: num(body.meta?.total), hotels } satisfies HotelAnswer);
  } catch (e) {
    res.setHeader('Cache-Control', 'public, s-maxage=60');
    return res.status(200).json({ ...base, error: (e as Error).message });
  }
}
