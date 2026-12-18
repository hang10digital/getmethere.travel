/**
 * GET /sitemap.xml and /sitemap-<part>.xml (vercel.json rewrites them here).
 *
 * Tells Google, Bing and AI crawlers which public pages exist, so they find cities, places, guides, airports,
 * airlines, rewards guides, public trips and public lists without having to click through the app.
 * - /sitemap.xml: the index, pointing at the parts below.
 * - pages: fixed pages plus everything built from the app's own data files (guides, every airport, airlines,
 *   rewards, hotel brands, neighbourhoods) and every city that has places.
 * - places-<n>: every place page, 40,000 a file (a sitemap may hold 50,000).
 * - trips-<n>, lists: public ones only (read with the publishable key, so only what a signed-out visitor sees),
 *   trips 40,000 a file like places.
 * Cached on Vercel's CDN for 6 hours.
 */
import { PHRASE_LANGUAGES } from '../src/lib/phrases';
import { AIRLINE_GUIDE } from '../src/lib/airline-guide-data';
import { listedAirlineCodes } from '../src/lib/airline-list';
import { allAirportCodes } from '../src/lib/airport-codes';
import { AREA_SEEDS } from '../src/lib/areas-data';
import { CARD_GUIDES } from '../src/lib/card-guides';
import { GUIDE_SEEDS } from '../src/lib/guides-data';
import { COUNTRY_GUIDE_SEEDS } from '../src/lib/country-guides-data';
import { countryGuideHref, countryHref } from '../src/lib/country-links';
import { COUNTRIES } from '../src/lib/countries';
import { HOTEL_BRANDS } from '../src/lib/hotel-brand-data';
import { POINTS_TOOLS } from '../src/lib/points-tools';
import { REWARDS } from '../src/lib/rewards-data';
import { LEARN } from '../src/lib/rewards-learn';
import { TRAVEL_HOWTOS } from '../src/lib/travel-howtos';
import { WHERE_LISTS } from '../src/lib/where-to-go';
import { NEWS } from '../src/lib/news-data';
import { siteFlag } from './_site';
import { HELP_GROUPS, helpTopicPath } from '../src/lib/app-help';
import { supabaseConfig } from './_profile';
import { hiddenPlaceKeys } from './_hidden-places';

const SITE = 'https://getmethere.travel';
const PER_FILE = 40_000;

/** Same as slug() in src/lib/discover.ts (and place_slug() in places.sql): links must match exactly. */
const SPELLED: Record<string, string> = { ß: 'ss', æ: 'ae', ø: 'o', œ: 'oe', ł: 'l', đ: 'd', þ: 'th', ð: 'd', ı: 'i' };
const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[ßæøœłđþðı]/g, (c) => SPELLED[c])
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
const citySlug = (key: string) => slug(key) || encodeURIComponent(key);

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Public pages that need no data. Signed-in-only pages (My travel, Settings, Wallet...) are left out. */
const FIXED = [
  '/',
  '/world',
  '/world/countries',
  '/world/cities',
  '/world/trips',
  '/world/questions',
  '/flights',
  '/flights/deals',
  '/flights/search',
  '/flights/points',
  '/flights/airports',
  '/flights/airlines',
  '/flights/tips',
  '/hotels',
  '/hotels/browse',
  '/hotels/search',
  '/hotels/points',
  '/hotels/brands',
  '/hotels/tips',
  '/flights/lounges',
  '/rewards',
  '/rewards/airlines',
  '/rewards/awards',
  '/rewards/tools',
  '/pricing',
  '/business',
  '/support',
  '/support/contact',
  ...HELP_GROUPS.map((g) => helpTopicPath(g.id)),
  '/legal',
  ...['privacy', 'terms', 'cookies', 'affiliates', 'ai', 'payments', 'community'].map((d) => `/legal/${d}`),
  '/world/lists',
  '/world/days',
];

/** A city's main sections, listed only for cities with enough places to fill them (thin pages hurt rankings). */
const CITY_SECTIONS = ['/see-and-do', '/eat-and-drink', '/stays'];
const SECTIONS_FROM = 8;

type Row = Record<string, string | null>;

/** Rows from Supabase's REST API, in pages of 1,000 (its usual cap). */
async function rows(table: string, select: string, filter = '', max = PER_FILE, from = 0): Promise<Row[]> {
  const c = supabaseConfig();
  if (!c) return [];
  const out: Row[] = [];
  for (let at = from; at < from + max; at += 1000) {
    const to = Math.min(at + 999, from + max - 1);
    try {
      const res = await fetch(`${c.url}/rest/v1/${table}?select=${select}${filter}&order=${select.split(',')[0]}`, {
        headers: { apikey: c.key, Authorization: `Bearer ${c.key}`, Range: `${at}-${to}`, 'Range-Unit': 'items' },
      });
      if (!res.ok) break;
      const page = (await res.json()) as Row[];
      out.push(...page);
      if (page.length < to - at + 1) break;
    } catch {
      break;
    }
  }
  return out;
}

/** How many rows a table has (for splitting places into files). */
async function count(table: string, filter = '', column = 'slug'): Promise<number> {
  const c = supabaseConfig();
  if (!c) return 0;
  try {
    const res = await fetch(`${c.url}/rest/v1/${table}?select=${column}${filter}&limit=1`, {
      headers: { apikey: c.key, Authorization: `Bearer ${c.key}`, Prefer: 'count=exact' },
    });
    const total = Number(res.headers.get('content-range')?.split('/')[1]);
    return Number.isFinite(total) ? total : 0;
  } catch {
    return 0;
  }
}

/** Every city that has places in the catalog, with how many (one answer from sitemap_cities, scale-page-reads.sql). */
async function cityCounts(): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  const c = supabaseConfig();
  let ok = false;
  if (c) {
    try {
      const res = await fetch(`${c.url}/rest/v1/rpc/sitemap_cities`, {
        method: 'POST',
        headers: { apikey: c.key, Authorization: `Bearer ${c.key}`, 'content-type': 'application/json' },
        body: '{}',
      });
      if (res.ok) {
        for (const r of (await res.json()) as { city_key: string; places: number }[]) counts.set(r.city_key, r.places);
        ok = true;
      }
    } catch {
      // Falls back to reading places below.
    }
  }
  // Before that SQL has run: count them from the places themselves.
  if (!ok) for (const r of await rows('places', 'city_key', '', 200_000)) if (r.city_key && r.city_key !== 'anywhere') counts.set(r.city_key, (counts.get(r.city_key) ?? 0) + 1);
  // City guides only: "san diego|little-italy" keys are neighbourhood guides (listed with the areas below).
  for (const k of Object.keys(GUIDE_SEEDS)) if (!k.includes('|')) counts.set(k, Math.max(counts.get(k) ?? 0, SECTIONS_FROM));
  return counts;
}

/** Traveller questions everyone can see (qa_sitemap, traveller-qa.sql). Empty before that SQL has run. */
async function questionIds(): Promise<string[]> {
  const c = supabaseConfig();
  if (!c) return [];
  try {
    const res = await fetch(`${c.url}/rest/v1/rpc/qa_sitemap`, {
      method: 'POST',
      headers: { apikey: c.key, Authorization: `Bearer ${c.key}`, 'content-type': 'application/json' },
      body: '{}',
    });
    return res.ok ? ((await res.json()) as { id: string }[]).map((r) => r.id) : [];
  } catch {
    return [];
  }
}

async function pagesPart(): Promise<string[]> {
  const urls = [...FIXED];
  // The Professional plan's pages, while Admin → Status → Switches shows it (default PRO_VISIBLE).
  if (await siteFlag('pro_visible')) urls.push('/planners', '/pro');
  for (const [key, n] of [...(await cityCounts())].sort()) {
    const city = `/places/${citySlug(key)}`;
    urls.push(city);
    if (n >= SECTIONS_FROM) urls.push(...CITY_SECTIONS.map((s) => city + s));
    if (GUIDE_SEEDS[key]) urls.push(`${city}/guide`, `${city}/areas`, `${city}/events`);
  }
  for (const [key, areas] of Object.entries(AREA_SEEDS)) {
    for (const a of areas) {
      const base = `/places/${citySlug(key)}/areas/${slug(a.name)}`;
      urls.push(base, `${base}/see-and-do`, `${base}/eat-and-drink`, `${base}/stays`);
      if (GUIDE_SEEDS[`${key}|${slug(a.name)}`]) urls.push(`${base}/guide`);
    }
  }
  // Every airport with scheduled passenger flights has a page (about 4,000).
  for (const code of [...allAirportCodes()].sort()) urls.push(`/airports/${code}`);
  // Guide airlines, then the basic list (Wikidata facts, no write-up yet): every airline with a page.
  const airlines = new Set<string>();
  for (const line of AIRLINE_GUIDE.split('\n')) {
    const code = line.split('|')[0].trim();
    if (/^[A-Z0-9]{2}$/.test(code)) airlines.add(code);
  }
  for (const code of listedAirlineCodes()) airlines.add(code);
  for (const code of airlines) urls.push(`/airlines/${code}`);
  for (const b of HOTEL_BRANDS) urls.push(`/hotel-brands/${b.id}`);
  for (const r of REWARDS) urls.push(`/rewards/${r.id}`);
  for (const c of CARD_GUIDES) urls.push(`/rewards/cards/${c.id}`);
  for (const l of LEARN) urls.push(`/rewards/learn/${l.id}`);
  urls.push('/resources', '/resources/where-to-go', '/resources/where-to-go/long-weekends', '/resources/how-tos', '/resources/compare', '/resources/planes', '/resources/news', '/resources/tools', '/resources/countries');
  for (const id of PHRASE_LANGUAGES.map((l) => l.id)) urls.push(`/resources/tools/phrases?lang=${id}`);
  for (const t of ['holidays', 'passport-wait', 'airport-delays', 'compensation', 'flight-distance', 'world-clock', 'jet-lag', 'sunrise', 'tipping', 'bag-fees', 'passport-validity', 'layover', 'trip-cost', 'weather', 'phrases']) urls.push(`/resources/tools/${t}`);
  // Every country has a page; ones with a written guide list it too.
  for (const c of COUNTRIES) if (c.code !== 'AQ') urls.push(countryHref(c.code));
  for (const key of Object.keys(COUNTRY_GUIDE_SEEDS)) urls.push(countryGuideHref(key.slice(key.indexOf(':') + 1)));
  for (const n of NEWS) urls.push(`/news/${n.id}`);
  for (const h of TRAVEL_HOWTOS) urls.push(`/how-to/${h.id}`);
  for (const w of WHERE_LISTS) urls.push(`/resources/where-to-go/${w.slug}`);
  for (const t of POINTS_TOOLS) urls.push(`/rewards/tools/${t.slug}`);
  return urls;
}

async function placesPart(page: number): Promise<string[]> {
  const [list, hidden] = await Promise.all([rows('places', 'city_key,slug', '', PER_FILE, page * PER_FILE), hiddenPlaceKeys()]);
  return list.filter((r) => r.city_key && r.slug && r.city_key !== 'anywhere' && !hidden.has(`${r.city_key}/${r.slug}`)).map((r) => `/places/${citySlug(r.city_key!)}/${r.slug}`);
}

const urlset = (paths: string[]) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...new Set(paths)]
    .map((p) => `  <url><loc>${esc(SITE + p)}</loc></url>`)
    .join('\n')}\n</urlset>\n`;

export async function GET(request: Request): Promise<Response> {
  const part = new URL(request.url).searchParams.get('part') ?? 'index';
  let body: string;
  if (part === 'index') {
    const [placeCount, tripCount] = await Promise.all([count('places'), count('trips', '&visibility=eq.public', 'id')]);
    const places = Math.max(1, Math.ceil(placeCount / PER_FILE));
    const trips = Math.max(1, Math.ceil(tripCount / PER_FILE));
    const parts = [
      'pages',
      ...Array.from({ length: places }, (_, i) => `places-${i + 1}`),
      ...Array.from({ length: trips }, (_, i) => `trips-${i + 1}`),
      'lists',
      'questions',
    ];
    body = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${parts
      .map((p) => `  <sitemap><loc>${SITE}/sitemap-${p}.xml</loc></sitemap>`)
      .join('\n')}\n</sitemapindex>\n`;
  } else if (part === 'pages') {
    body = urlset(await pagesPart());
  } else if (/^places-\d+$/.test(part)) {
    body = urlset(await placesPart(Number(part.split('-')[1]) - 1));
  } else if (/^trips(-\d+)?$/.test(part)) {
    // "trips" (older index files) is the first part.
    const page = part === 'trips' ? 0 : Number(part.split('-')[1]) - 1;
    body = urlset((await rows('trips', 'id', '&visibility=eq.public&archived_at=is.null', PER_FILE, page * PER_FILE)).map((r) => `/trips/${r.id}`));
  } else if (part === 'questions') {
    body = urlset((await questionIds()).map((id) => `/questions/${id}`));
  } else if (part === 'lists') {
    body = urlset((await rows('lists', 'id', '&visibility=eq.public')).map((r) => `/lists/${r.id}`));
  } else {
    return new Response('Not found', { status: 404 });
  }
  return new Response(body, {
    headers: {
      'content-type': 'application/xml; charset=utf-8',
      'cache-control': 'public, s-maxage=21600, stale-while-revalidate=86400',
    },
  });
}
