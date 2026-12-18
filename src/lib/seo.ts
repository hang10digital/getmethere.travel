/**
 * Search-engine helpers with no app imports, shared by the app (src/lib/page-meta.ts) and the server
 * functions that write HTML for crawlers (api/content-page.ts): description length, breadcrumbs and the
 * schema.org (JSON-LD) objects for each kind of page.
 */
type Json = Record<string, unknown>;

/** Where absolute URLs point when the caller doesn't say (the app passes window.location.origin). */
const DEFAULT_ORIGIN = process.env.EXPO_PUBLIC_SITE_URL ?? 'https://getmetheretravel1.vercel.app';

export const SITE = 'getmethere.travel';
export const SITE_NAME = 'getmethere.travel';
/** Google shows about 155 characters of a description; longer ones are cut mid-word in results. */
export const DESCRIPTION_MAX = 155;

/** A description cut to fit search results at a word (or sentence) boundary. */
export function metaDescription(text: string | undefined, max = DESCRIPTION_MAX): string | undefined {
  if (!text) return undefined;
  const clean = text
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  // End on a full sentence if one fits in most of the space, otherwise on a whole word.
  const stop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? '), cut.lastIndexOf('! '));
  if (stop > max * 0.6) return cut.slice(0, stop + 1);
  const space = cut.lastIndexOf(' ');
  return `${cut.slice(0, space > 0 ? space : cut.length).replace(/[,;:·–—-]+$/, '').trimEnd()}…`;
}

/** Names for the first part of an address, for breadcrumbs. */
const SECTION_NAMES: Record<string, { name: string; path?: string }> = {
  'how-to': { name: 'Travel how-tos', path: '/resources/how-tos' },
  resources: { name: 'Resources' },
  airports: { name: 'Airports' },
  airlines: { name: 'Airlines' },
  'hotel-brands': { name: 'Hotel brands' },
  lounges: { name: 'Lounges' },
  rewards: { name: 'Points & miles' },
  places: { name: 'Cities', path: '/world/cities' },
  countries: { name: 'Countries', path: '/world/countries' },
  world: { name: 'World' },
  flights: { name: 'Flights' },
  hotels: { name: 'Hotels' },
  lists: { name: 'Lists', path: '/world/lists' },
  news: { name: 'Travel news' },
  routes: { name: 'Routes' },
  discover: { name: 'Discover' },
  trips: { name: 'Trips', path: '/discover' },
  support: { name: 'Help & support' },
  legal: { name: 'Legal' },
  planners: { name: 'Travel planners' },
  questions: { name: 'Questions' },
};

const titleCase = (slug: string) => {
  const s = decodeURIComponent(slug).replace(/[-_]+/g, ' ').trim();
  return s.length <= 4 && /^[a-z0-9]+$/i.test(s) ? s.toUpperCase() : s.charAt(0).toUpperCase() + s.slice(1);
};

/** Home › Section › … › This page, from the address. The last step is the page's own title. */
export function crumbsFor(pathname: string, title: string): { name: string; path: string }[] {
  const parts = pathname.split('/').filter(Boolean);
  const out: { name: string; path: string }[] = [{ name: 'Home', path: '/' }];
  for (let i = 0; i < parts.length - 1; i++) {
    const path = `/${parts.slice(0, i + 1).join('/')}`;
    const known = i === 0 ? SECTION_NAMES[parts[0]] : undefined;
    out.push({ name: known?.name ?? titleCase(parts[i]), path: known?.path ?? path });
  }
  if (parts.length) out.push({ name: title.split(' · ')[0], path: pathname });
  return out;
}

export function breadcrumbLd(crumbs: { name: string; path: string }[], origin = DEFAULT_ORIGIN): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: `${origin}${c.path}` })),
  };
}

/** schema.org Article for a written guide or how-to. */
export function articleLd(a: { title: string; description?: string; image?: string; path: string; updated?: string; section?: string; origin?: string }): Json {
  const origin = a.origin ?? (typeof window !== 'undefined' && window.location ? window.location.origin : DEFAULT_ORIGIN);
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: a.title.slice(0, 110),
    ...(a.description ? { description: metaDescription(a.description, 300) } : {}),
    ...(a.image ? { image: [a.image] } : {}),
    ...(a.updated ? { dateModified: a.updated } : {}),
    ...(a.section ? { articleSection: a.section } : {}),
    mainEntityOfPage: { '@type': 'WebPage', '@id': `${origin}${a.path}` },
    author: { '@type': 'Organization', name: SITE_NAME, url: origin },
    publisher: { '@type': 'Organization', name: SITE_NAME, url: origin },
  };
}

/** schema.org FAQPage from question/answer pairs (answers may hold **bold** and [links](/x)). */
export function faqLd(items: { q: string; a: string }[]): Json | null {
  if (!items.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((it) => ({
      '@type': 'Question',
      name: it.q,
      acceptedAnswer: { '@type': 'Answer', text: it.a.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') },
    })),
  };
}


const MONTH_NAMES = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
/** "December 2026" or "2026-12-18" → an ISO date for schema.org, or undefined. */
export function isoDay(text: string | undefined): string | undefined {
  if (!text) return undefined;
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10);
  if (/^\d{4}-\d{2}$/.test(text)) return `${text}-01`;
  const m = /([a-z]+)\s+(\d{4})/i.exec(text);
  const i = m ? MONTH_NAMES.indexOf(m[1].toLowerCase()) : -1;
  return m && i >= 0 ? `${m[2]}-${String(i + 1).padStart(2, '0')}-01` : undefined;
}

/** The questions in a guide's FAQ blocks ({ kind: 'faq' }), for FAQPage schema. */
export function faqsIn(sections: { blocks?: { kind: string; items?: unknown }[] }[]): { q: string; a: string }[] {
  const out: { q: string; a: string }[] = [];
  for (const s of sections) for (const b of s.blocks ?? []) if (b.kind === 'faq' && Array.isArray(b.items)) out.push(...(b.items as { q: string; a: string }[]));
  return out;
}

/** A guide page's schema: an Article, plus an FAQPage when it has questions and answers. */
export function guideLd(a: Parameters<typeof articleLd>[0] & { faqs?: { q: string; a: string }[] }): Json[] {
  const faq = a.faqs?.length ? faqLd(a.faqs) : null;
  return [articleLd(a), ...(faq ? [faq] : [])];
}

/** Who we are, on every page: the site and the organisation behind it. */
export function siteLd(origin = DEFAULT_ORIGIN): Json {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${origin}/#org`,
        name: SITE_NAME,
        url: `${origin}/`,
        description: 'A free trip planner with city and country guides, airport and airline guides, points and miles guides, and real itineraries from travellers.',
      },
      { '@type': 'WebSite', '@id': `${origin}/#site`, name: SITE_NAME, url: `${origin}/`, publisher: { '@id': `${origin}/#org` }, inLanguage: 'en' },
    ],
  };
}
