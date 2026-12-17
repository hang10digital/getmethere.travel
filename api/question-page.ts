/**
 * GET /questions/<id> (vercel.json rewrites it here).
 *
 * The app's own index.html with the question in the <head>: title, description, link previews and
 * schema.org QAPage data (the question and its answers as text), so Google and AI crawlers can read and show
 * traveller Q&A without running the app. Read with the publishable key through qa_get, so only what a
 * signed-out visitor sees (no held or hidden posts).
 */
import { supabaseConfig } from './_profile';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

type Q = {
  id: string;
  body: string;
  cityName: string;
  aboutName: string;
  createdAt: string;
  answers: { body: string; score: number; createdAt: string }[];
};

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

async function publicQuestion(id: string): Promise<Q | null> {
  const c = supabaseConfig();
  if (!c || !UUID.test(id)) return null;
  try {
    const res = await fetch(`${c.url}/rest/v1/rpc/qa_get`, {
      method: 'POST',
      headers: { apikey: c.key, Authorization: `Bearer ${c.key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ p_id: id }),
    });
    if (!res.ok) return null;
    const q = (await res.json()) as Q | null;
    return q?.id ? q : null;
  } catch {
    return null;
  }
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const origin = `${url.protocol}//${url.host}`;
  const id = url.searchParams.get('id') ?? '';
  const [html, q] = await Promise.all([appShell(origin), publicQuestion(id)]);
  if (!html) return Response.redirect(`${origin}/`, 302);
  if (!q) return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, s-maxage=120' } });

  const where = q.aboutName && q.aboutName !== q.cityName ? `${q.aboutName}, ${q.cityName}` : q.cityName;
  const title = `${q.body.slice(0, 90)} · ${where}`;
  const best = [...q.answers].sort((a, b) => b.score - a.score);
  const description = best[0]?.body.slice(0, 160) ?? `A traveller’s question about ${where}. Answers from people who’ve been.`;
  const pageUrl = `${origin}/questions/${q.id}`;
  const answer = (a: Q['answers'][number]) => ({ '@type': 'Answer', text: a.body, upvoteCount: Math.max(0, a.score), dateCreated: a.createdAt, url: pageUrl });
  const data = {
    '@context': 'https://schema.org',
    '@type': 'QAPage',
    mainEntity: {
      '@type': 'Question',
      name: q.body,
      text: q.body,
      dateCreated: q.createdAt,
      answerCount: q.answers.length,
      ...(best[0] && best[0].score > 0 ? { acceptedAnswer: answer(best[0]) } : {}),
      suggestedAnswer: best.filter((a) => !(best[0] && best[0].score > 0 && a === best[0])).slice(0, 10).map(answer),
    },
  };
  const head = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}">`,
    `<link rel="canonical" href="${esc(pageUrl)}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="getmethere.travel">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:url" content="${esc(pageUrl)}">`,
    `<meta name="twitter:card" content="summary">`,
    `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`,
  ].join('\n    ');
  const out = html.replace(/<title>[\s\S]*?<\/title>/i, '').replace(/\s*<meta [^>]*data-default[^>]*>/gi, '').replace(/<\/head>/i, `    ${head}\n  </head>`);
  return new Response(out, {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, s-maxage=300, stale-while-revalidate=3600' },
  });
}
