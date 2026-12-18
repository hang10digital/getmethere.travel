/**
 * GET /api/stock-photos?q=Lisbon%20Portugal%20city
 *
 * Free stock photos for cities and neighbourhoods (never for a specific hotel or restaurant, which a
 * stock photo would get wrong): Unsplash first, then Pexels. Keys stay on the server
 * (UNSPLASH_ACCESS_KEY, PEXELS_API_KEY in Vercel). Images are loaded from Unsplash's and Pexels' own
 * servers, as both ask, so a view costs nothing. Answers are cached on Vercel's CDN for 30 days, so each
 * search uses the APIs' hourly limits (Unsplash 50 demo / 5,000 production, Pexels 200) once a month.
 */
import { supabaseConfig } from './_profile';
import { json } from './_travelpayouts';

const UNSPLASH = (process.env.UNSPLASH_ACCESS_KEY ?? '').trim();
const PEXELS = (process.env.PEXELS_API_KEY ?? '').trim();
const MONTH = 30 * 24 * 3600;
// Unsplash asks for these on every link back to it and its photographers.
const UTM = 'utm_source=getmethere&utm_medium=referral';

export type StockPhoto = { url: string; credit: string; link: string; source: 'unsplash' | 'pexels' };
type Found = StockPhoto & { about: string };

/**
 * Why a search came back empty, sent with empty answers (never with photos) so a missing photo can be
 * explained from the browser: "unsplash 401" is a wrong key (the Secret key pasted instead of the Access
 * Key), "unsplash 403" with "left 0" is the hourly limit (50 an hour while the Unsplash app is in demo mode).
 */
type Why = string[];

/**
 * Answers are also stored in the stock_photos table (stock-photos.sql), so they outlive Vercel's cache
 * (emptied by every deploy) and Unsplash outages. A stored answer is used first; after STALE days we search
 * again and keep the new answer only if the search worked. Without the table or the service key this
 * quietly does nothing.
 */
const STALE = 120 * 864e5;
type Stored = { photos: StockPhoto[]; checked_at: string };

function db(): { url: string; headers: Record<string, string> } | null {
  const c = supabaseConfig();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return c && key ? { url: `${c.url}/rest/v1/stock_photos`, headers: { apikey: key, authorization: `Bearer ${key}` } } : null;
}

async function readStored(id: string): Promise<Stored | null> {
  const d = db();
  if (!d) return null;
  const res = await fetch(`${d.url}?select=photos,checked_at&query=eq.${encodeURIComponent(id)}`, { headers: d.headers, signal: AbortSignal.timeout(4000) }).catch(() => null);
  if (!res?.ok) return null;
  const [row] = (await res.json().catch(() => [])) as Stored[];
  return row?.photos?.length ? row : null;
}

async function store(id: string, photos: StockPhoto[]): Promise<void> {
  const d = db();
  if (!d || !photos.length) return;
  const sources = [...new Set(photos.map((p) => p.source))];
  await fetch(`${d.url}?on_conflict=query`, {
    method: 'POST',
    headers: { ...d.headers, 'content-type': 'application/json', prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ query: id, photos, source: sources.length === 1 ? sources[0] : 'mixed', checked_at: new Date().toISOString() }),
    signal: AbortSignal.timeout(4000),
  }).catch(() => undefined);
}

/**
 * Stand-in photos (?generic=1) stand for a kind of thing anywhere, so they mustn't show a famous place
 * somewhere else (a "city tour" photo of the Eiffel Tower on a San Diego page). Words in a photo's
 * description, alt text or tags that name a well-known city or landmark rule it out.
 */
const SOMEWHERE =
  /\b(eiffel|paris|louvre|london|big ben|westminster|tower bridge|new york|nyc|manhattan|brooklyn|statue of liberty|times square|rome|roma|colosseum|vatican|venice|florence|tokyo|kyoto|osaka|dubai|burj|sydney|opera house|barcelona|sagrada|amsterdam|prague|budapest|istanbul|santorini|taj mahal|golden gate|san francisco|las vegas|hong kong|singapore|bangkok|berlin|lisbon|porto|madrid|seville|moscow|kremlin|pyramids?|giza|machu picchu|petra|great wall|beijing|shanghai|mumbai|delhi|rio de janeiro|vienna|edinburgh|dublin|seoul|chicago|toronto|vancouver|havana|cairo|athens|acropolis|marrakech|bali|hollywood|washington|capitol|sf|pier 39|fisherman'?s wharf|alcatraz|embarcadero|coit tower|bay bridge|sausalito|california|san diego|los angeles|miami|boston|seattle|new orleans|hudson|staten island|sydney harbou?r|darling harbou?r|victoria harbou?r|thames|seine|danube|amalfi|positano|cinque terre|dubrovnik|monaco)\b/i;

/**
 * Stand-ins also mustn't show some other kind of place: a "hotel lobby" search on Unsplash returns a
 * coworking office (credited to Smartworks Coworking). Words like these in the description, tags or credit
 * rule a photo out.
 */
const OFF_TOPIC = /\b(co-?working|cowork\w*|offices?|workspaces?|work ?spaces?|meeting rooms?|conference|boardroom|desks?|laptops?|start-?ups?|corporate|business centre|business center|smartworks|wework|regus)\b/i;

async function unsplash(q: string, n: number, why: Why): Promise<Found[]> {
  if (!UNSPLASH) return [];
  const url = `https://api.unsplash.com/search/photos?per_page=${n}&orientation=landscape&content_filter=high&query=${encodeURIComponent(q)}`;
  const res = await fetch(url, { headers: { Authorization: `Client-ID ${UNSPLASH}`, 'Accept-Version': 'v1' } });
  if (!res.ok) {
    why.push(`unsplash ${res.status} left ${res.headers.get('x-ratelimit-remaining') ?? '?'} of ${res.headers.get('x-ratelimit-limit') ?? '?'}`);
    return [];
  }
  type Photo = { urls: { raw: string }; links: { html: string; download_location: string }; user: { name: string; links: { html: string } }; description?: string | null; alt_description?: string | null; tags?: { title?: string }[] };
  const { results = [] } = (await res.json()) as { results?: Photo[] };
  // Unsplash counts a photo as used when an app picks it: tell it once for the one most likely shown.
  // The answer is cached for a month, so this runs about once a month per search.
  if (results[0]) void fetch(results[0].links.download_location, { headers: { Authorization: `Client-ID ${UNSPLASH}` } }).catch(() => undefined);
  return results.map((p) => ({
    // raw + size parameters, keeping Unsplash's own parameters (ixid) as its guidelines ask.
    url: `${p.urls.raw}&w=1600&q=80&fm=jpg&fit=crop&ar=16:9`,
    credit: `${p.user.name} on Unsplash`,
    link: `${p.links.html}?${UTM}`,
    source: 'unsplash' as const,
    about: [p.description, p.alt_description, ...(p.tags ?? []).map((t) => t.title)].filter(Boolean).join(' '),
  }));
}

async function pexels(q: string, n: number, why: Why): Promise<Found[]> {
  if (!PEXELS) {
    why.push('pexels key not set');
    return [];
  }
  const url = `https://api.pexels.com/v1/search?per_page=${n}&orientation=landscape&query=${encodeURIComponent(q)}`;
  const res = await fetch(url, { headers: { Authorization: PEXELS } });
  if (!res.ok) {
    why.push(`pexels ${res.status}`);
    return [];
  }
  type Photo = { url: string; photographer: string; alt?: string; src: { landscape: string; large2x: string } };
  const { photos = [] } = (await res.json()) as { photos?: Photo[] };
  // Pexels' page link names the photo ("…/photo/eiffel-tower-at-night-123/"), so it counts as a description too.
  return photos.map((p) => ({ url: p.src.large2x, credit: `${p.photographer} on Pexels`, link: p.url, source: 'pexels' as const, about: `${p.alt ?? ''} ${p.url.replace(/[-/]/g, ' ')}` }));
}

export async function GET(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams;
  const q = (params.get('q') ?? '').trim().slice(0, 100);
  // How many: 6 by default; up to 30 (Unsplash's page size) for the stand-in photo library.
  const n = Math.min(30, Math.max(1, Number(params.get('n')) || 6));
  if (q.length < 2) return json({ error: 'Add ?q=' }, 0, 400);
  const generic = params.get('generic') === '1';
  const id = `${q.toLowerCase()}|${n}${generic ? '|generic' : ''}`;
  const stored = await readStored(id);
  if (stored && Date.now() - Date.parse(stored.checked_at) < STALE) return json({ photos: stored.photos }, MONTH);
  if (!UNSPLASH && !PEXELS) return stored ? json({ photos: stored.photos }, MONTH) : json({ photos: [], note: 'No stock photo keys set' }, 3600);
  const why: Why = UNSPLASH ? [] : ['unsplash key not set'];
  try {
    const keep = (list: Found[]) => (generic ? list.filter((p) => !SOMEWHERE.test(p.about) && !OFF_TOPIC.test(`${p.about} ${p.credit}`)) : list);
    const first = keep(await unsplash(q, n, why).catch((e) => (why.push(`unsplash ${String(e).slice(0, 80)}`), [])));
    const found = first.length >= 3 ? first : [...first, ...keep(await pexels(q, n, why).catch((e) => (why.push(`pexels ${String(e).slice(0, 80)}`), [])))];
    const photos: StockPhoto[] = found.map(({ about: _about, ...p }) => p);
    // Nothing found (or a limit hit): cache for ten minutes only, so it's tried again soon. The app then
    // shows its built-in stand-ins (stock-photos.ts BUILT_IN) where it has them.
    if (photos.length) {
      await store(id, photos);
      return json({ photos }, MONTH);
    }
    // The search failed but an older stored answer is still good to show.
    return stored ? json({ photos: stored.photos }, MONTH) : json({ photos, why }, 600);
  } catch {
    return stored ? json({ photos: stored.photos }, MONTH) : json({ photos: [] }, 600);
  }
}
