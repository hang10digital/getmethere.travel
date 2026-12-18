/**
 * GET /api/stock-photos?q=Lisbon%20Portugal%20city
 *
 * Free stock photos for cities, neighbourhoods and the stand-in library (api/_stock.ts). Answers are stored
 * (stock_photos) and cached on Vercel's CDN for 30 days; an empty answer says why and is kept 10 minutes.
 */
import { stockSearch } from './_stock';
import { json } from './_travelpayouts';

const MONTH = 30 * 24 * 3600;

export async function GET(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams;
  const q = (params.get('q') ?? '').trim().slice(0, 100);
  // How many: 6 by default; up to 30 (Unsplash's page size) for the stand-in photo library.
  const n = Math.min(30, Math.max(1, Number(params.get('n')) || 6));
  if (q.length < 2) return json({ error: 'Add ?q=' }, 0, 400);
  const { photos, why } = await stockSearch(q, n, params.get('generic') === '1');
  // Nothing found (or a limit hit): cache for ten minutes only, so it's tried again soon. The app then
  // shows its built-in stand-ins (stand-in-searches.ts BUILT_IN) where it has them.
  return photos.length ? json({ photos }, MONTH) : json({ photos, why }, 600);
}
