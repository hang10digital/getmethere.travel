/**
 * Automatic links in article text: the first time a page names an airline, an airport or a rewards
 * program that has its own page with us, that name links to it (good for readers, and internal links
 * are how search engines and AI assistants find and rank the rest of the site).
 *
 * Pure and API-safe: the app's article text (Rich in article-ui.tsx) and the crawler copy of the same
 * pages (api/content-page.ts) both use it, so the two link the same words.
 *
 * Rules: whole words only, case as written, never inside an existing link, bold text or [[...]] term,
 * never a link to the page you're on, and each name only once per page. Ambiguous one-word names
 * ("Frontier", "Norwegian", "Emirates") are left out.
 */
import { AIRLINE_GUIDE } from './airline-guide-data';
import { listedAirline, listedAirlineCodes } from './airline-list';
import { AIRLINE_NAMES, GUIDE_NAMES } from './airport-guide-data';
import { REWARDS } from './rewards-data';

/** Names that are also ordinary words or places. */
const SKIP = new Set(['Azul', 'Frontier', 'Norwegian', 'Emirates', 'Spirit', 'Copa', 'Allegiant', 'Breeze', 'Avelo', 'Flair', 'Level', 'Sun Country', 'Air', 'Rex', 'Swiss', 'Condor', 'Peach', 'Viva', 'Wingo']);

let terms: Map<string, string> | null = null;
let pattern: RegExp | null = null;

/** name → href, built once. */
function allTerms(): Map<string, string> {
  if (terms) return terms;
  const out = new Map<string, string>();
  const add = (name: string | undefined, href: string) => {
    const n = name?.trim();
    if (!n || n.length < 4 || SKIP.has(n) || out.has(n)) return;
    out.set(n, href);
  };
  for (const line of AIRLINE_GUIDE.split('\n')) {
    const code = line.split('|')[0]?.trim();
    if (code) add(AIRLINE_NAMES[code], `/airlines/${code}`);
  }
  for (const code of listedAirlineCodes()) add(listedAirline(code)?.name, `/airlines/${code}`);
  for (const [code, name] of Object.entries(GUIDE_NAMES)) add(name, `/airports/${code}`);
  for (const p of REWARDS) add(p.name, `/rewards/${p.id}`);
  terms = out;
  return out;
}

function termPattern(): RegExp {
  if (pattern) return pattern;
  const names = [...allTerms().keys()].sort((a, b) => b.length - a.length);
  const alt = names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  // Not after a letter/digit or "-", not before a letter/digit or "-" (so "Air France-KLM" stays whole).
  pattern = new RegExp(`(?<![\\p{L}\\p{N}-])(${alt})(?![\\p{L}\\p{N}-])`, 'gu');
  return pattern;
}

/**
 * Which names are already linked on this page: name → the text that links it. Keyed by text rather
 * than "first come" so the same paragraph keeps its link when it draws again.
 */
export type LinkClaims = Map<string, string>;

const PROTECTED = /(\*\*[^*]+\*\*|\[\[[^\]]+\]\]|\[[^\]]+\]\([^)]+\))/g;

/** Text with markdown links added for names that have pages (see the rules at the top). */
export function autoLink(text: string, claims: LinkClaims, self?: string): string {
  if (!text) return text;
  const map = allTerms();
  const here = self?.toLowerCase().replace(/\/+$/, '');
  // Hrefs this text already links by hand count as linked.
  for (const m of text.matchAll(/\]\(([^)]+)\)/g)) for (const [n, h] of map) if (h === m[1] && !claims.has(n)) claims.set(n, text);
  return text
    .split(PROTECTED)
    .map((part, i) => {
      if (i % 2 === 1) return part;
      return part.replace(termPattern(), (name: string) => {
        const href = map.get(name);
        if (!href || href.toLowerCase() === here) return name;
        const owner = claims.get(name);
        if (owner !== undefined && owner !== text) return name;
        claims.set(name, text);
        return `[${name}](${href})`;
      });
    })
    .join('');
}
