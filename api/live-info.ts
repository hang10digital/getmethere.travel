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

const KIND_WORDS: Record<string, string> = { 'General Arrival/Departure Delay Info': 'Delays', 'Ground Delay Programs': 'Ground delay', 'Ground Stops': 'Ground stop', 'Airport Closures': 'Closed' };

type Delay = { airport: string; kind: string; reason: string; detail: string; since?: string; until?: string };

/** FAA reason words → plain English. Keys are upper case; anything not here is lower-cased as is. */
const REASON_WORDS: Record<string, string> = {
  WX: 'weather', VOL: 'busy airspace', 'AIRPORT VOLUME': 'busy airport', RWY: 'runway work', 'RUNWAY CONSTRUCTION': 'runway work', EQ: 'equipment', EQUIPMENT: 'equipment', 'EQUIPMENT OUTAGE': 'equipment fault',
  STAFF: 'air traffic staffing', STAFFING: 'air traffic staffing', MIT: 'spacing between flights', TM: 'traffic management', 'TM INITIATIVES': 'traffic management', 'COMPACTED DEMAND': 'too many flights at once',
  'LOW CEILINGS': 'low cloud', 'LOW VISIBILITY': 'low visibility', TSTORMS: 'thunderstorms', 'SNOW/ICE': 'snow and ice', 'OTHER': '', 'NON-WEATHER': '',
};
/** FAA en-route centres (ARTCCs) named in reasons, like "ZBW / VOL". */
const CENTERS: Record<string, string> = {
  ZAB: 'Albuquerque', ZAN: 'Anchorage', ZAU: 'Chicago', ZBW: 'Boston', ZDC: 'Washington', ZDV: 'Denver', ZFW: 'Dallas–Fort Worth', ZHN: 'Honolulu', ZHU: 'Houston', ZID: 'Indianapolis', ZJX: 'Jacksonville', ZKC: 'Kansas City',
  ZLA: 'Los Angeles', ZLC: 'Salt Lake City', ZMA: 'Miami', ZME: 'Memphis', ZMP: 'Minneapolis', ZNY: 'New York', ZOA: 'Oakland', ZOB: 'Cleveland', ZSE: 'Seattle', ZTL: 'Atlanta', ZSU: 'San Juan',
};

/** FAA codes like "TM Initiatives:MIT:VOL" or "ZBW / VOL, Compacted Demand" → "busy airspace, too many flights at once (Boston airspace)". */
export function plainReason(raw: string): string {
  // Closures quote the NOTAM itself ("!SNA 11/003 SNA AD AP CLSD"), which means nothing to a traveller.
  if (raw.trim().startsWith('!')) return 'notice to pilots (NOTAM)';
  const parts = raw.split(/[:/,]/).map((p) => p.trim()).filter(Boolean);
  const centers = parts.filter((p) => CENTERS[p.toUpperCase()]).map((p) => CENTERS[p.toUpperCase()]);
  const words = parts
    .filter((p) => !CENTERS[p.toUpperCase()])
    .map((p) => REASON_WORDS[p.toUpperCase()] ?? (p === p.toUpperCase() && p.length <= 5 ? '' : p.toLowerCase()));
  const kept = [...new Set(words.filter(Boolean))].filter((w, i, all) => !((w === 'traffic management' || w === 'weather') && all.length > 1));
  const text = kept.join(', ') || (centers.length ? 'busy airspace' : raw.toLowerCase());
  return centers.length ? `${text} (${centers.join(', ')} airspace)` : text;
}

/** "1 hour and 28 minutes" → "1h 28m"; "45 minutes" → "45m". */
export function shortSpan(s: string): string {
  const h = /(\d+)\s*hours?/i.exec(s)?.[1];
  const m = /(\d+)\s*min/i.exec(s)?.[1];
  if (!h && !m) return s;
  return [h && `${h}h`, m && `${m}m`].filter(Boolean).join(' ');
}

/** "16 minutes" + "30 minutes" → "16–30m"; mixed units keep both. */
function spanRange(a: string, b: string): string {
  const x = shortSpan(a);
  const y = shortSpan(b);
  return /^\d+m$/.test(x) && /^\d+m$/.test(y) ? `${x.slice(0, -1)}–${y}` : `${x}–${y}`;
}

/** FAA closure times like "Nov 03 at 07:30 UTC" → ISO, guessing the year nearest now. */
export function faaUtc(s: string, now = new Date()): string | undefined {
  const m = /([A-Z][a-z]{2})\s+(\d{1,2})\s+at\s+(\d{1,2}):(\d{2})\s*UTC/.exec(s);
  if (!m) return undefined;
  const mon = 'JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(m[1]) / 3;
  if (mon < 0 || mon % 1) return undefined;
  let best: Date | null = null;
  for (const y of [now.getUTCFullYear() - 1, now.getUTCFullYear(), now.getUTCFullYear() + 1]) {
    const d = new Date(Date.UTC(y, mon, Number(m[2]), Number(m[3]), Number(m[4])));
    if (!best || Math.abs(d.getTime() - now.getTime()) < Math.abs(best.getTime() - now.getTime())) best = d;
  }
  return best?.toISOString();
}

const TREND: Record<string, string> = { increasing: 'getting longer', decreasing: 'getting shorter', steady: 'steady' };

/**
 * FAA NAS status XML → when the FAA last updated it, plus a flat list of current programs by airport. The feed gives
 * a start time only for closures; ground stops have an end time; delay programs have neither.
 */
async function faaDelays(): Promise<{ updated?: string; delays: Delay[] } | null> {
  try {
    const res = await fetch('https://nasstatus.faa.gov/api/airport-status-information', { headers: UA, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const xml = await res.text();
    const out: Delay[] = [];
    const tag = (s: string, name: string) => (new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`).exec(s)?.[1] ?? '').trim();
    const stamp = Date.parse(tag(xml, 'Update_Time'));
    for (const block of xml.split('<Delay_type>').slice(1)) {
      const kind = tag(block, 'Name');
      // Ground stops come as <Program>, ground delays <Ground_Delay>, arrival/departure delays <Delay>, closures <Airport>.
      for (const prog of block.split(/<(?:Program|Ground_Stop_Program|Ground_Delay|Airport|Airport_Closure|Delay)>/).slice(1)) {
        const airport = tag(prog, 'ARPT');
        if (!airport) continue;
        const ad = /<Arrival_Departure[^>]*Type="(\w+)"/.exec(prog)?.[1];
        const min = tag(prog, 'Min');
        const max = tag(prog, 'Max');
        const avg = tag(prog, 'Avg');
        const trend = tag(prog, 'Trend');
        const start = tag(prog, 'Start');
        const reopen = tag(prog, 'Reopen');
        const end = tag(prog, 'End_Time');
        const detail = [
          avg && `Average ${shortSpan(avg)}`,
          avg && max && `up to ${shortSpan(max)}`,
          !avg && (min || max) && `${ad ? `${ad === 'Arrival' ? 'Arrivals' : 'Departures'} ` : ''}${min && max ? spanRange(min, max) : shortSpan(max || min)} late`,
          trend && (TREND[trend.toLowerCase()] ?? trend.toLowerCase()),
          end && `until ${end}`,
          reopen && !faaUtc(reopen) && `reopens ${reopen}`,
        ].filter(Boolean).join(', ');
        out.push({
          airport,
          kind: KIND_WORDS[kind] ?? (kind || 'Delay'),
          reason: plainReason(tag(prog, 'Reason')),
          detail: detail ? detail[0].toUpperCase() + detail.slice(1) : '',
          since: start ? faaUtc(start) : undefined,
          until: reopen ? faaUtc(reopen) : undefined,
        });
      }
    }
    return { updated: Number.isFinite(stamp) ? new Date(stamp).toISOString() : undefined, delays: out };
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
    const feed = await faaDelays();
    if (!feed) return json({ error: 'unavailable' }, 60, 502);
    return json({ source: 'FAA', fetched: new Date().toISOString(), updated: feed.updated, delays: feed.delays }, 300);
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
