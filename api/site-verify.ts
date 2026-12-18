/**
 * GET /google<code>.html (rewrite in vercel.json) → /api/site-verify?f=google<code>.html
 *
 * Google Search Console's "HTML file" check. The admin pastes the file's name in Admin → Tracking (site_switches
 * key 'tracking', field gsc) and this answers with the one line the file holds, so nothing has to be uploaded.
 * Any other name is a 404. Cached for 5 minutes.
 */
import { GSC_FILE, parseSearchConsole } from '../src/lib/tracking-ids';
import { supabaseConfig } from './_profile';

const notFound = () => new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=60' } });

export async function GET(req: Request): Promise<Response> {
  const asked = new URL(req.url).searchParams.get('f') ?? '';
  if (!GSC_FILE.test(asked)) return notFound();
  const c = supabaseConfig();
  if (!c) return notFound();
  try {
    const res = await fetch(`${c.url}/rest/v1/site_switches?select=value&key=eq.tracking`, { headers: { apikey: c.key, authorization: `Bearer ${c.key}` } });
    if (!res.ok) return notFound();
    const rows = (await res.json()) as { value: { gsc?: string } }[];
    if (parseSearchConsole(rows[0]?.value?.gsc).file !== asked) return notFound();
  } catch {
    return notFound();
  }
  return new Response(`google-site-verification: ${asked}`, {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' },
  });
}
