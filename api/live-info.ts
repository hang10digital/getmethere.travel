/**
 * GET /api/live-info?kind=advisories | delays
 *
 * Live public data for the Resources tools, fetched server-side (the sources don't allow browser calls) and
 * cached on Vercel's CDN so the sources see a few calls an hour at most:
 * - advisories: US State Department travel advisory levels for every country (cadataapi.state.gov JSON,
 *   falling back to the travel.state.gov RSS feed). Cached 6 hours.
 * - delays: FAA National Airspace System status (ground stops, ground delays, closures at US airports).
 *   Cached 5 minutes.
 * - holidays&cc=FR: public holidays this year and next for one country (Nager.Date, free, no key). Cached a day.
 * - stay-prices&city=Lisbon&key=lisbon&cc=PT: a typical hotel price per night in US dollars from real bookings in
 *   that city, for the trip cost estimator, with outliers dropped and eased in against our estimate
 *   (api/_stay-prices.ts). Only a count and one price, and the price only once enough bookings match. Cached a day.
 * No user data leaves, and only stay-prices uses a key (the service role, server-side). If a source fails, the answer says so and the page links to the official site.
 */
import { fetchAdvisories } from './_advisories';
import { MIN_SAMPLES, stayPrices } from './_stay-prices';
import { tierFor, tierRoom } from '../src/lib/trip-cost';
import { json } from './_travelpayouts';


const UA = { 'User-Agent': 'getmethere.travel (travel tools)', Accept: 'application/json, application/xml, text/xml' };

type Delay = { airport: string; kind: string; reason: string; detail: string };

const REASON_WORDS: Record<string, string> = { WX: 'weather', VOL: 'busy airspace', RWY: 'runway work', EQ: 'equipment', EQUIPMENT: 'equipment', STAFF: 'air traffic staffing', MIT: 'spacing between flights', TM: 'traffic management', 'TM INITIATIVES': 'traffic management' };
const KIND_WORDS: Record<string, string> = { 'General Arrival/Departure Delay Info': 'Delays', 'Ground Delay Programs': 'Ground delay', 'Ground Stops': 'Ground stop', 'Airport Closures': 'Closed' };

/** FAA codes like "TM Initiatives:MIT:VOL" or "WX:Thunderstorms" → "spacing between flights, busy airspace". */
function plainReason(raw: string): string {
  const parts = raw.split(':').map((p) => p.trim()).filter(Boolean);
  const words = parts.map((p) => REASON_WORDS[p.toUpperCase()] ?? (p === p.toUpperCase() && p.length <= 5 ? '' : p.toLowerCase()));
  const kept = [...new Set(words.filter(Boolean))].filter((w, i, all) => !(w === 'traffic management' && all.length > 1));
  return kept.join(', ') || raw;
}

/** FAA NAS status XML → a flat list of current programs by airport. */
async function faaDelays(): Promise<Delay[] | null> {
  try {
    const res = await fetch('https://nasstatus.faa.gov/api/airport-status-information', { headers: UA, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const xml = await res.text();
    const out: Delay[] = [];
    const tag = (s: string, name: string) => (new RegExp(`<${name}>([\\s\\S]*?)</${name}>`).exec(s)?.[1] ?? '').trim();
    for (const block of xml.split('<Delay_type>').slice(1)) {
      const kind = tag(block, 'Name');
      for (const prog of block.split(/<(?:Ground_Stop_Program|Ground_Delay|Airport_Closure|Delay)>/).slice(1)) {
        const airport = tag(prog, 'ARPT');
        if (!airport) continue;
        const reason = tag(prog, 'Reason');
        const detail = [tag(prog, 'Avg') && `average ${tag(prog, 'Avg')}`, tag(prog, 'Max') && `up to ${tag(prog, 'Max')}`, tag(prog, 'End_Time') && `until ${tag(prog, 'End_Time')}`, tag(prog, 'Reopen') && `reopens ${tag(prog, 'Reopen')}`, tag(prog, 'Min') && tag(prog, 'Trend') && `${tag(prog, 'Min')}–${tag(prog, 'Max')}, ${tag(prog, 'Trend')}`]
          .filter(Boolean)
          .join(', ');
        out.push({ airport, kind: KIND_WORDS[kind] ?? (kind || 'Delay'), reason: plainReason(reason), detail });
      }
    }
    return out;
  } catch {
    return null;
  }
}

export async function GET(request: Request): Promise<Response> {
  const kind = new URL(request.url).searchParams.get('kind');
  if (kind === 'advisories') {
    const list = await fetchAdvisories();
    if (!list) return json({ error: 'unavailable' }, 300, 502);
    return json({ source: 'US State Department', fetched: new Date().toISOString(), advisories: list }, 6 * 3600);
  }
  if (kind === 'delays') {
    const list = await faaDelays();
    if (!list) return json({ error: 'unavailable' }, 60, 502);
    return json({ source: 'FAA', fetched: new Date().toISOString(), delays: list }, 300);
  }
  if (kind === 'holidays') {
    const cc = (new URL(request.url).searchParams.get('cc') ?? '').toUpperCase();
    if (!/^[A-Z]{2}$/.test(cc)) return json({ error: 'bad country' }, 3600, 400);
    const year = new Date().getUTCFullYear();
    try {
      const lists = await Promise.all(
        [year, year + 1].map(async (y) => {
          const res = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${y}/${cc}`, { headers: UA, signal: AbortSignal.timeout(8000) });
          if (res.status === 404 || res.status === 204) return [];
          if (!res.ok) throw new Error(String(res.status));
          return (await res.json()) as { date: string; localName: string; name: string; global: boolean; types?: string[] }[];
        }),
      );
      const holidays = lists.flat().map((h) => ({ date: h.date, name: h.name, local: h.localName, national: h.global }));
      return json({ source: 'Nager.Date', country: cc, holidays }, 24 * 3600);
    } catch {
      return json({ error: 'unavailable' }, 300, 502);
    }
  }
  if (kind === 'stay-prices') {
    const city = (new URL(request.url).searchParams.get('city') ?? '').trim().slice(0, 80);
    if (city.length < 2) return json({ error: 'bad city' }, 3600, 400);
    const params = new URL(request.url).searchParams;
    const cc = (params.get('cc') ?? '').toUpperCase().slice(0, 2);
    const guess = tierRoom(tierFor((params.get('key') ?? city).toLowerCase().slice(0, 80), cc || undefined));
    const answer = await stayPrices(city, guess);
    if (!answer) return json({ count: 0, median: null }, 3600);
    return json({ city, ...answer, min: MIN_SAMPLES }, 24 * 3600);
  }
  return json({ error: 'unknown kind' }, 60, 400);
}
