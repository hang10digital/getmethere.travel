/**
 * Travelpayouts settings and helpers for the server functions in /api.
 *
 * The API token is secret: it lives only in the Vercel env var TRAVELPAYOUTS_TOKEN (no EXPO_PUBLIC_
 * prefix), so it is read here on the server and never reaches the app bundle. The marker (partner ID)
 * and project ID are not secret, but they live here too so every affiliate link is built in one place.
 * Files that start with "_" are not deployed as their own endpoints.
 */
export const TOKEN = process.env.TRAVELPAYOUTS_TOKEN ?? '';
export const MARKER = process.env.TRAVELPAYOUTS_MARKER || '663034';
export const PROJECT_ID = process.env.TRAVELPAYOUTS_PROJECT_ID || '447878';

export const API = 'https://api.travelpayouts.com';

/** JSON with a CDN cache: the same answer is shared by everyone for `seconds`. */
export function json(body: unknown, seconds = 0, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': seconds ? `public, s-maxage=${seconds}, stale-while-revalidate=${seconds * 4}` : 'no-store',
      'access-control-allow-origin': '*',
    },
  });
}

/** The visitor's IP, for working out their nearest airport. */
export function clientIp(request: Request): string | undefined {
  return request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? undefined;
}

type Named = { code: string; name: string; country_code?: string; /** Airports only: the city it serves (JFK → NYC). */ city_code?: string; name_translations?: { en?: string } };

const lists = new Map<string, Promise<Map<string, Named>>>();
/** Travelpayouts' public reference lists (cities, airports, airlines, countries), kept while the function is warm. */
export function referenceList(kind: 'cities' | 'airports' | 'airlines' | 'countries'): Promise<Map<string, Named>> {
  let list = lists.get(kind);
  if (!list) {
    list = fetch(`${API}/data/en/${kind}.json`)
      .then((r) => (r.ok ? (r.json() as Promise<Named[]>) : []))
      .then((rows) => new Map(rows.filter((r) => r.code).map((r) => [r.code, r])))
      .catch(() => new Map());
    lists.set(kind, list);
    // Try again next time if it failed.
    list.then((m) => m.size === 0 && lists.delete(kind));
  }
  return list;
}

export const nameOf = (n?: Named) => n?.name_translations?.en || n?.name || '';
