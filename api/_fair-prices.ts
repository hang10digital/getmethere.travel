/**
 * Quietly collects real hotel prices for a later "fair price check" (fair_price_samples, price-watch.sql).
 *
 * Only from bookings: stays the AI read in a forwarded booking email (api/email-in.ts) or an uploaded
 * confirmation (api/file-read.ts), with a price and both dates. Stored without the person or the trip: just the
 * hotel, city, check-in, nights and the price per night. The trip cost estimator reads a city's median once 10+
 * bookings match (api/live-info.ts?kind=stay-prices); the fair price check shows once 10+ match a hotel or area.
 */
type Db = { url: string; headers: Record<string, string> };

type StayLike = {
  category: string;
  title: string;
  day: string;
  endDay: string;
  location: string;
  price: string;
  currency: string;
  placeName?: string;
  googlePlaceId?: string;
};

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** The samples a list of plans gives (pure, for tests). */
export function staySamples(items: StayLike[], source: 'email' | 'file', importId: string) {
  return items.flatMap((it, n) => {
    if (it.category !== 'stay' || !DAY.test(it.day ?? '') || !DAY.test(it.endDay ?? '')) return [];
    const nights = Math.round((Date.parse(`${it.endDay}T00:00:00Z`) - Date.parse(`${it.day}T00:00:00Z`)) / 864e5);
    const total = Number(String(it.price ?? '').replace(/[^0-9.]/g, ''));
    const currency = (it.currency ?? '').trim().toUpperCase();
    if (!(nights >= 1 && nights <= 60) || !(total > 0) || !/^[A-Z]{3}$/.test(currency)) return [];
    const name = (it.placeName || it.title || '').trim().slice(0, 160);
    if (!name) return [];
    return [
      {
        kind: 'stay',
        source,
        source_ref: `${importId}:${n}`.slice(0, 80),
        place_name: name,
        google_place_id: it.googlePlaceId?.slice(0, 300) || null,
        city: it.location?.trim().slice(0, 160) || null,
        checkin: it.day,
        nights,
        nightly: Math.round((total / nights) * 100) / 100,
        total: Math.round(total * 100) / 100,
        currency,
      },
    ];
  });
}

/** Saves them; never fails the import (before price-watch.sql has run it just does nothing). */
export async function recordStayPrices(db: Db, items: StayLike[], source: 'email' | 'file', importId: string): Promise<void> {
  const rows = staySamples(items, source, importId);
  if (!rows.length) return;
  try {
    await fetch(`${db.url}/rest/v1/fair_price_samples?on_conflict=source_ref`, {
      method: 'POST',
      headers: { ...db.headers, 'content-type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: JSON.stringify(rows),
    });
  } catch {
    // A bonus; the import carries on.
  }
}
