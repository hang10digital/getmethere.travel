/**
 * GET /api/stock-photos?q=Lisbon%20Portugal%20city
 *
 * Free stock photos for cities and neighbourhoods (never for a specific hotel or restaurant, which a
 * stock photo would get wrong): Unsplash first, then Pexels. Keys stay on the server
 * (UNSPLASH_ACCESS_KEY, PEXELS_API_KEY in Vercel). Images are loaded from Unsplash's and Pexels' own
 * servers, as both ask, so a view costs nothing. Answers are cached on Vercel's CDN for 30 days, so each
 * search uses the APIs' hourly limits (Unsplash 50 demo / 5,000 production, Pexels 200) once a month.
 */
import { json } from './_travelpayouts';

const UNSPLASH = process.env.UNSPLASH_ACCESS_KEY ?? '';
const PEXELS = process.env.PEXELS_API_KEY ?? '';
const MONTH = 30 * 24 * 3600;
// Unsplash asks for these on every link back to it and its photographers.
const UTM = 'utm_source=getmethere&utm_medium=referral';

export type StockPhoto = { url: string; credit: string; link: string; source: 'unsplash' | 'pexels' };

async function unsplash(q: string, n: number): Promise<StockPhoto[]> {
  if (!UNSPLASH) return [];
  const url = `https://api.unsplash.com/search/photos?per_page=${n}&orientation=landscape&content_filter=high&query=${encodeURIComponent(q)}`;
  const res = await fetch(url, { headers: { Authorization: `Client-ID ${UNSPLASH}`, 'Accept-Version': 'v1' } });
  if (!res.ok) return [];
  type Photo = { urls: { raw: string }; links: { html: string; download_location: string }; user: { name: string; links: { html: string } } };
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
  }));
}

async function pexels(q: string, n: number): Promise<StockPhoto[]> {
  if (!PEXELS) return [];
  const url = `https://api.pexels.com/v1/search?per_page=${n}&orientation=landscape&query=${encodeURIComponent(q)}`;
  const res = await fetch(url, { headers: { Authorization: PEXELS } });
  if (!res.ok) return [];
  type Photo = { url: string; photographer: string; src: { landscape: string; large2x: string } };
  const { photos = [] } = (await res.json()) as { photos?: Photo[] };
  return photos.map((p) => ({ url: p.src.large2x, credit: `${p.photographer} on Pexels`, link: p.url, source: 'pexels' as const }));
}

export async function GET(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams;
  const q = (params.get('q') ?? '').trim().slice(0, 100);
  // How many: 6 by default; up to 30 (Unsplash's page size) for the stand-in photo library.
  const n = Math.min(30, Math.max(1, Number(params.get('n')) || 6));
  if (q.length < 2) return json({ error: 'Add ?q=' }, 0, 400);
  if (!UNSPLASH && !PEXELS) return json({ photos: [], note: 'No stock photo keys set' }, 3600);
  try {
    const first = await unsplash(q, n).catch(() => []);
    const photos = first.length >= 3 ? first : [...first, ...(await pexels(q, n).catch(() => []))];
    // Nothing found (or a limit hit): cache briefly, so it's tried again soon.
    return json({ photos }, photos.length ? MONTH : 3600);
  } catch {
    return json({ photos: [] }, 600);
  }
}
