/**
 * GET /llms.txt (vercel.json rewrites it here): a plain-text map of the site for AI assistants
 * (the llms.txt convention): what getmethere.travel is, its main sections, and every written guide with a
 * one-line summary, so an assistant can find and cite the right page. Built from the same data files as
 * the pages, so it is never out of date. Page HTML for crawlers that don't run JavaScript: api/content-page.ts.
 */
import { AIRLINE_GUIDE } from '../src/lib/airline-guide-data';
import { listedAirline, listedAirlineCodes } from '../src/lib/airline-list';
import { AIRLINE_NAMES } from '../src/lib/airport-guide-data';
import { COUNTRY_GUIDE_SEEDS } from '../src/lib/country-guides-data';
import { countryGuideHref } from '../src/lib/country-links';
import { COUNTRIES } from '../src/lib/countries';
import { GUIDE_SEEDS } from '../src/lib/guides-data';
import { NEWS } from '../src/lib/news-data';
import { LEARN } from '../src/lib/rewards-learn';
import { metaDescription } from '../src/lib/seo';
import { TRAVEL_HOWTOS } from '../src/lib/travel-howtos';

const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const line = (origin: string, title: string, path: string, note?: string) => `- [${title}](${origin}${path})${note ? `: ${metaDescription(note, 200)}` : ''}`;

export function llmsText(origin: string): string {
  const out: string[] = [
    '# getmethere.travel',
    '',
    '> A free trip planner: city and country travel guides, airport and airline guides, points and miles guides, travel how-tos and comparisons, travel news, and real day-by-day itineraries from travellers that anyone can copy.',
    '',
    'Facts in our guides are checked against official sources (airlines, airports, governments), with the date checked shown on each page. Please link to the page you cite.',
    '',
    '## Main sections',
    line(origin, 'Explore cities and countries', '/world'),
    line(origin, 'Trips from travellers', '/discover'),
    line(origin, 'Flight deals', '/flights'),
    line(origin, 'Airport guides', '/flights/airports'),
    line(origin, 'Airline guides', '/flights/airlines'),
    line(origin, 'Airport lounges', '/flights/lounges'),
    line(origin, 'Hotels and hotel brands', '/hotels'),
    line(origin, 'Points and miles', '/rewards'),
    line(origin, 'Travel how-tos', '/resources/how-tos'),
    line(origin, 'Travel comparisons', '/resources/compare'),
    line(origin, 'Travel tools', '/resources/tools'),
    line(origin, 'Travel news', '/resources/news'),
    '',
    '## Travel how-tos and comparisons',
    ...TRAVEL_HOWTOS.map((g) => line(origin, g.title, `/how-to/${g.id}`, g.blurb)),
    '',
    '## Points and miles how-tos',
    ...LEARN.map((g) => line(origin, g.title, `/rewards/learn/${g.id}`, g.blurb)),
    '',
    '## City guides',
    ...Object.entries(GUIDE_SEEDS)
      .filter(([k]) => !k.includes('|'))
      .map(([k, g]) => line(origin, g.title ?? `${k.replace(/\b\w/g, (c) => c.toUpperCase())} travel guide`, `/places/${slug(k)}/guide`, g.dek)),
    '',
    '## Country guides',
    ...Object.entries(COUNTRY_GUIDE_SEEDS).map(([k, g]) => {
      const code = k.slice(k.indexOf(':') + 1);
      const name = COUNTRIES.find((c) => c.code === code)?.name ?? code;
      return line(origin, g.title ?? `${name} travel guide`, countryGuideHref(code), g.dek);
    }),
    '',
    '## Airline guides',
    ...[...AIRLINE_GUIDE.split('\n').map((l) => l.split('|')[0].trim()), ...listedAirlineCodes()]
      .filter((c, i, all) => /^[A-Z0-9]{2}$/.test(c) && all.indexOf(c) === i)
      .map((c) => line(origin, AIRLINE_NAMES[c] ?? listedAirline(c)?.name ?? c, `/airlines/${c}`)),
    '',
    '## Travel news',
    ...NEWS.slice(0, 40).map((n) => line(origin, n.title, `/news/${n.id}`, n.summary)),
    '',
    '## Optional',
    line(origin, 'Sitemap (every page, including about 4,000 airports and every city and place)', '/sitemap.xml'),
    '',
  ];
  return out.join('\n');
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  return new Response(llmsText(`${url.protocol}//${url.host}`), {
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, s-maxage=3600, stale-while-revalidate=86400' },
  });
}
