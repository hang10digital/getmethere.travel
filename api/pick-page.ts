/**
 * GET /pick/<id> (vercel.json rewrites it here).
 *
 * Like api/trip-page.ts: the app's own index.html with the poll's question in the <head>, so a "Help us
 * pick" link shows a proper preview (both options' photos, drawn by api/pick-card.ts) in iMessage, WhatsApp,
 * Instagram DMs, Facebook and X. Polls are only ever reachable by their link, so they're never indexed.
 */
import { publicPoll, UUID } from './_poll';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

let shell: { html: string; at: number } | null = null;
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
  const id = url.searchParams.get('id') ?? '';
  const [html, p] = await Promise.all([appShell(origin), UUID.test(id) ? publicPoll(id) : Promise.resolve(null)]);
  if (!html) return Response.redirect(`${origin}/`, 302);

  let head = `<meta name="robots" content="noindex">`;
  if (p) {
    const title = `${p.asked_by ? `${p.asked_by} asks` : 'Help us pick'}: ${p.question}`;
    const description = `${p.options.map((o) => o.title).join(' or ')}? Tap to vote.`;
    const image = `${origin}/api/pick-card?id=${p.id}`;
    head = [
      `<title>${esc(title)}</title>`,
      `<meta name="description" content="${esc(description)}">`,
      `<meta name="robots" content="noindex">`,
      `<meta property="og:type" content="website">`,
      `<meta property="og:site_name" content="getmethere.travel">`,
      `<meta property="og:title" content="${esc(title)}">`,
      `<meta property="og:description" content="${esc(description)}">`,
      `<meta property="og:url" content="${esc(`${origin}/pick/${p.id}`)}">`,
      `<meta property="og:image" content="${esc(image)}">`,
      `<meta property="og:image:width" content="1200">`,
      `<meta property="og:image:height" content="630">`,
      `<meta name="twitter:card" content="summary_large_image">`,
      `<meta name="twitter:title" content="${esc(title)}">`,
      `<meta name="twitter:description" content="${esc(description)}">`,
      `<meta name="twitter:image" content="${esc(image)}">`,
    ].join('\n    ');
  }
  const out = (p ? html.replace(/<title>[\s\S]*?<\/title>/i, '').replace(/\s*<meta [^>]*data-default[^>]*>/gi, '') : html).replace(/<\/head>/i, `    ${head}\n  </head>`);
  return new Response(out, {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, s-maxage=120, stale-while-revalidate=600' },
  });
}
