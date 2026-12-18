/**
 * GET /trips/<id> (vercel.json rewrites it here).
 *
 * Like api/profile-page.ts: serves the app's own index.html, with the trip's title, dates and cover photo
 * in the <head>, so a shared trip link shows a proper preview in iMessage, WhatsApp, Facebook, X and Slack.
 * It reads the trip with the publishable key, so only trips a signed-out visitor may see (public and
 * unlisted) get a preview. Private trips, unknown ids and other pages under /trips get the plain page.
 * Unlisted trips are previewed but marked noindex, since they're only for people with the link.
 *
 * Public trips also get their day-by-day plan as plain HTML in <div id="ssr"> (hidden once JavaScript
 * runs), for search and AI crawlers that don't run JavaScript: the trip title as the h1, a h2 per day and
 * each plan's title and kind, linked to the place page when the place is in our catalog. Nothing else
 * from a plan (notes, confirmation numbers, addresses, prices, files) is ever written out.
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

type ItemRow = { day: string | null; category: string; subtype: string; title: string; place_key: string | null; idea: string | null };

async function read<T>(path: string, id: string): Promise<T | null> {
  const c = supabaseConfig();
  if (!c) return null;
  try {
    const res = await fetch(`${c.url}/rest/v1/${path}`, { headers: { apikey: c.key, Authorization: `Bearer ${c.key}`, 'x-trip-links': id.toLowerCase() } });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
const KIND: Record<string, string> = { travel: 'Getting there', stay: 'Stay', activity: 'Plan', other: 'Plan' };
const DAY = (d: string) => {
  const t = new Date(`${d}T00:00:00Z`);
  return `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][t.getUTCDay()]} ${MONTHS[t.getUTCMonth()]} ${t.getUTCDate()}`;
};

/** The day-by-day plan of a public trip as plain HTML (see the note at the top). */
async function tripBody(t: TripRow, description: string): Promise<{ body: string; ld: Record<string, unknown> } | null> {
  const items = (await read<ItemRow[]>(`itinerary_items?trip_id=eq.${t.id}&day=not.is.null&select=day,category,subtype,title,place_key,idea:details->>idea&order=day,sort_time.nullsfirst&limit=200`, t.id)) ?? [];
  const planned = items.filter((i) => i.day && i.idea !== 'true');
  // Link only places that have a page (the generated key can name a place we don't list).
  const keys = [...new Set(planned.map((i) => i.place_key).filter((k): k is string => !!k && !k.startsWith('anywhere/')))].slice(0, 80);
  const known = new Set<string>();
  if (keys.length) {
    const or = keys.map((k) => { const [c, s] = k.split('/'); return `and(city_key.eq."${c.replace(/"/g, '')}",slug.eq.${s})`; }).join(',');
    const rows = await read<{ city_key: string; slug: string }[]>(`places?select=city_key,slug&or=(${encodeURIComponent(or)})`, t.id);
    for (const r of rows ?? []) known.add(`${r.city_key}/${r.slug}`);
  }
  const href = (k: string | null) => (k && known.has(k) ? `/places/${slug(k.split('/')[0])}/${k.split('/')[1]}` : null);
  const days = new Map<string, ItemRow[]>();
  for (const i of planned) days.set(i.day as string, [...(days.get(i.day as string) ?? []), i]);
  const first = t.start_date ? Date.parse(`${t.start_date}T00:00:00Z`) : null;
  const sections = [...days].map(([d, list]) => {
    const n = first != null ? Math.round((Date.parse(`${d}T00:00:00Z`) - first) / 86_400_000) + 1 : 0;
    const head = `${n > 0 ? `Day ${n} · ` : ''}${DAY(d)}`;
    const li = list.map((i) => {
      const h = href(i.place_key);
      return `<li>${esc(KIND[i.category] ?? 'Plan')}: ${h ? `<a href="${h}">${esc(i.title)}</a>` : esc(i.title)}</li>`;
    });
    return `<h2>${esc(head)}</h2><ul>${li.join('')}</ul>`;
  });
  const cities = [...new Set([...known].map((k) => k.split('/')[0]))].slice(0, 6);
  const body = [
    `<p>Trip plan</p>`,
    `<h1>${esc(t.title)}</h1>`,
    `<p>${esc(description)}</p>`,
    ...sections,
    cities.length ? `<h2>Places on this trip</h2><ul>${cities.map((c) => `<li><a href="/places/${slug(c)}">${esc(c.replace(/\b\w/g, (x) => x.toUpperCase()))} travel guide</a></li>`).join('')}</ul>` : '',
  ].join('\n');
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Trip',
    name: t.title,
    description,
    ...(t.start_date ? { startDate: t.start_date } : {}),
    ...(t.end_date ? { endDate: t.end_date } : {}),
    ...(t.cover_url && /^https:\/\//.test(t.cover_url) ? { image: t.cover_url } : {}),
    itinerary: { '@type': 'ItemList', itemListElement: planned.slice(0, 60).map((i, n) => ({ '@type': 'ListItem', position: n + 1, name: i.title, ...(href(i.place_key) ? { url: href(i.place_key) } : {}) })) },
  };
  return { body, ld };
}

async function publicTrip(id: string): Promise<TripRow | null> {
  const c = supabaseConfig();
  if (!c || !UUID.test(id)) return null;
  try {
    const res = await fetch(
      `${c.url}/rest/v1/trips?id=eq.${id}&visibility=neq.private&archived_at=is.null&select=id,title,cover_url,start_date,end_date,visibility,destination&limit=1`,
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
  let article = '';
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
    if (t.visibility === 'public') {
      const extra = await tripBody(t, description);
      if (extra) {
        head += `\n    <script type="application/ld+json" data-page-ld>${JSON.stringify(extra.ld).replace(/</g, '\\u003c')}</script>`;
        const nav = `<nav aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li><a href="/world/trips">Trips</a></li><li><a href="/trips/${t.id}">${esc(t.title)}</a></li></ol></nav>`;
        article = `<div id="ssr">${nav}<main><article>\n${extra.body}\n</article></main></div>`;
      }
    }
  } else if (UUID.test(id)) {
    // A private (or missing) trip: nothing about it in the page.
    head = `<meta name="robots" content="noindex">`;
  }

  let out = head ? (t ? html.replace(/<title>[\s\S]*?<\/title>/i, '').replace(/\s*<meta [^>]*data-default[^>]*>/gi, '') : html).replace(/<\/head>/i, `    ${head}\n  </head>`) : html;
  if (article) out = out.replace(/<div id="root"><\/div>/i, `${article}\n    <div id="root"></div>`);
  return new Response(out, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      // Short CDN cache: a new title, cover or privacy setting shows up within minutes.
      'cache-control': 'public, s-maxage=300, stale-while-revalidate=3600',
    },
  });
}
