/**
 * GET /u/<handle> and /people/<id> (vercel.json rewrites them here).
 *
 * The site is a single-page app, so link previews (Instagram, iMessage, WhatsApp, X, Slack, Facebook)
 * would only ever see the generic page. This serves the same index.html with the traveller's name, a short
 * description and their card picture (api/profile-card.ts) in the <head>; the app then loads as usual.
 * Profiles that aren't set to Public get the plain page, marked noindex, so nothing private is shown.
 */
import { publicProfile } from './_profile';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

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

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const origin = `${url.protocol}//${url.host}`;
  const who = url.searchParams.get('u') ?? url.searchParams.get('id') ?? '';
  const [html, p] = await Promise.all([appShell(origin), publicProfile(who).catch(() => null)]);
  if (!html) return Response.redirect(`${origin}/`, 302);

  let head: string;
  if (p) {
    const countries = p.countries_visited?.length ?? 0;
    const facts = [
      countries ? `${countries} ${countries === 1 ? 'country' : 'countries'}` : '',
      p.trips.length ? `${p.trips.length} ${p.trips.length === 1 ? 'trip' : 'trips'}` : '',
      p.home_city ? `based in ${p.home_city}` : '',
    ].filter(Boolean);
    const title = `${p.name}${p.username ? ` (@${p.username})` : ''} on getmethere.travel`;
    const description = [p.bio?.trim(), facts.length ? `${facts.join(' · ')}.` : ''].filter(Boolean).join(' ') || `${p.name}’s trips and travel map.`;
    const page = `${origin}${p.username ? `/u/${p.username}` : `/people/${p.id}`}`;
    const image = `${origin}/api/profile-card?u=${encodeURIComponent(p.username ?? p.id)}`;
    head = [
      `<title>${esc(title)}</title>`,
      `<meta name="description" content="${esc(description)}">`,
      `<link rel="canonical" href="${esc(page)}">`,
      `<meta property="og:type" content="profile">`,
      `<meta property="og:site_name" content="getmethere.travel">`,
      `<meta property="og:title" content="${esc(title)}">`,
      `<meta property="og:description" content="${esc(description)}">`,
      `<meta property="og:url" content="${esc(page)}">`,
      `<meta property="og:image" content="${esc(image)}">`,
      `<meta property="og:image:width" content="1200">`,
      `<meta property="og:image:height" content="630">`,
      `<meta property="og:image:alt" content="${esc(`${p.name}’s travel profile`)}">`,
      p.username ? `<meta property="profile:username" content="${esc(p.username)}">` : '',
      `<meta name="twitter:card" content="summary_large_image">`,
      `<meta name="twitter:title" content="${esc(title)}">`,
      `<meta name="twitter:description" content="${esc(description)}">`,
      `<meta name="twitter:image" content="${esc(image)}">`,
    ]
      .filter(Boolean)
      .join('\n    ');
  } else {
    head = `<meta name="robots" content="noindex">`;
  }

  const out = (p ? html.replace(/<title>[\s\S]*?<\/title>/i, '').replace(/\s*<meta [^>]*data-default[^>]*>/gi, '') : html).replace(/<\/head>/i, `    ${head}\n  </head>`);
  return new Response(out, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      // Short CDN cache: a new name, photo or privacy setting shows up within minutes.
      'cache-control': 'public, s-maxage=300, stale-while-revalidate=3600',
    },
  });
}
