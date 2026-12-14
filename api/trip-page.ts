/**
 * GET /trips/<id> (vercel.json rewrites it here).
 *
 * Like api/profile-page.ts: serves the app's own index.html, with the trip's title, dates and cover photo
 * in the <head>, so a shared trip link shows a proper preview in iMessage, WhatsApp, Facebook, X and Slack.
 * It reads the trip with the publishable key, so only trips a signed-out visitor may see (public and
 * unlisted) get a preview. Private trips, unknown ids and other pages under /trips get the plain page.
 * Unlisted trips are previewed but marked noindex, since they're only for people with the link.
 */
import { supabaseConfig } from './_profile';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

type TripRow = { id: string; title: string; cover_url: string | null; start_date: string | null; end_date: string | null; visibility: string; destination: string | null };

let shell: { html: string; at: number } | null = null;

/** The app's index.html from this same deployment (kept for a minute while the function is warm). */
async function appShell(origin: string): Promise<string | null> {
  if (shell && Date.now() - shell.at < 60_000) return shell.html;
  try {
    const res = await fetch(`${origin}/index.html`);
    if (!res.ok) return null;
    shell = { html: await res.text(), at: Date.now() };
    return shell.html;
  } catch {
    return null;
  }
}

async function publicTrip(id: string): Promise<TripRow | null> {
  const c = supabaseConfig();
  if (!c || !UUID.test(id)) return null;
  try {
    const res = await fetch(
      `${c.url}/rest/v1/trips?id=eq.${id}&visibility=neq.private&select=id,title,cover_url,start_date,end_date,visibility,destination&limit=1`,
      // x-trip-links: this request names the trip, so a "Link only" trip is readable (scraper-lockdown.sql).
      { headers: { apikey: c.key, Authorization: `Bearer ${c.key}`, 'x-trip-links': id.toLowerCase() } },
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as TripRow[];
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

/** "Jan 15 to Jan 18, 2027" */
function range(start: string, end: string): string {
  const s = new Date(`${start}T00:00:00Z`);
  const e = new Date(`${end}T00:00:00Z`);
  const md = (d: Date) => `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
  return `${md(s)} to ${md(e)}, ${e.getUTCFullYear()}`;
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const origin = `${url.protocol}//${url.host}`;
  const id = url.searchParams.get('id') ?? '';
  const [html, t] = await Promise.all([appShell(origin), publicTrip(id)]);
  if (!html) return Response.redirect(`${origin}/`, 302);

  let head = '';
  if (t) {
    const days = t.start_date && t.end_date ? Math.round((Date.parse(t.end_date) - Date.parse(t.start_date)) / 86_400_000) + 1 : 0;
    const when = t.start_date && t.end_date ? range(t.start_date, t.end_date) : '';
    const title = `${t.title} · getmethere.travel`;
    const description =
      [when, days ? `${days} ${days === 1 ? 'day' : 'days'}` : '', t.destination ?? ''].filter(Boolean).join(' · ') || 'A trip plan on getmethere.travel.';
    const page = `${origin}/trips/${t.id}`;
    const image = t.cover_url && /^https:\/\//.test(t.cover_url) ? t.cover_url : '';
    head = [
      `<title>${esc(title)}</title>`,
      `<meta name="description" content="${esc(description)}">`,
      t.visibility === 'public' ? `<link rel="canonical" href="${esc(page)}">` : `<meta name="robots" content="noindex">`,
      `<meta property="og:type" content="article">`,
      `<meta property="og:site_name" content="getmethere.travel">`,
      `<meta property="og:title" content="${esc(t.title)}">`,
      `<meta property="og:description" content="${esc(description)}">`,
      `<meta property="og:url" content="${esc(page)}">`,
      image ? `<meta property="og:image" content="${esc(image)}">` : '',
      image ? `<meta property="og:image:alt" content="${esc(t.title)}">` : '',
      `<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">`,
      `<meta name="twitter:title" content="${esc(t.title)}">`,
      `<meta name="twitter:description" content="${esc(description)}">`,
      image ? `<meta name="twitter:image" content="${esc(image)}">` : '',
    ]
      .filter(Boolean)
      .join('\n    ');
  } else if (UUID.test(id)) {
    // A private (or missing) trip: nothing about it in the page.
    head = `<meta name="robots" content="noindex">`;
  }

  const out = head ? (t ? html.replace(/<title>[\s\S]*?<\/title>/i, '').replace(/\s*<meta [^>]*data-default[^>]*>/gi, '') : html).replace(/<\/head>/i, `    ${head}\n  </head>`) : html;
  return new Response(out, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      // Short CDN cache: a new title, cover or privacy setting shows up within minutes.
      'cache-control': 'public, s-maxage=300, stale-while-revalidate=3600',
    },
  });
}
