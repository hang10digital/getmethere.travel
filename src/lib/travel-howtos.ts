import type { LearnGuide, Tool } from './rewards-learn';
import { isShown, withAddedSource } from './data-trust';
import { GEAR_GUIDES } from './gear-guides';
import { GEAR, type GearId } from './gear-picks';
import { PLANE_GUIDES } from './plane-guides';
import { CHECKED_HOWTOS } from './travel-howtos-checked';
import { tierOf, type Confidence } from './source-tiers';
import { MORE_COMPARES } from './travel-compare-more';
import { FOURTH_COMPARES } from './travel-compare-fourth';
import { THIRD_COMPARES } from './travel-compare-third';
import { MORE_HOWTOS } from './travel-howtos-more';
import { widgetText } from './widget-text';

/**
 * General travel how-tos (Discover → How-tos, /how-to/<id>), written by us in December 2026 and laid out
 * like the points how-tos: visual blocks (cards, steps, tables, tips) over walls of text. Ask AI matches a
 * question against `keywords` and shows the article as a card beside its answer (api/ask.ts).
 *
 * The 'compare' group (airline comparisons) is the exception to "no prices": comparing fees is the point.
 * They carry `checked` and are refreshed in the weekly slot (see project memory travel-howtos.md).
 *
 * Rules: our own words, facts checked against official pages (gov.uk, cbp.gov, tsa.gov,
 * transportation.gov, travel.state.gov, the EU's own sites), "Checked <month>" on each, and no prices:
 * fees and fares go stale. Rules that are mid-change (ETIAS, the EU261 reform) say so plainly.
 *
 * Text in blocks is plain, with **bold** and [label](/path) links.
 */

export type HowtoGroup = 'before' | 'airport' | 'trip' | 'people' | 'compare' | 'services' | 'planes' | 'gear';

export const HOWTO_GROUPS: { id: HowtoGroup; title: string; note: string }[] = [
  { id: 'before', title: 'Before you go', note: 'Insurance, documents and the paperwork worth sorting early.' },
  { id: 'airport', title: 'At the airport', note: 'Security, bags, and what you’re owed when flights go wrong.' },
  { id: 'trip', title: 'On the trip', note: 'Sleep, phones, money and staying safe while you’re away.' },
  { id: 'people', title: 'Travelling with…', note: 'Pets, babies, a wheelchair, a bump, or just yourself.' },
  { id: 'compare', title: 'Compare airlines', note: 'Fees, seats, pets, babies, status and more, airline by airline. Rechecked often.' },
  { id: 'planes', title: 'Know your plane', note: 'The 13 jets you’ll fly most: seats, layout and where to sit.' },
  { id: 'gear', title: 'Travel gear', note: 'Adapters, power banks, carry-ons, trackers and sleep kits we’d actually pack, with independent reviews.' },
  { id: 'services', title: 'Compare travel services', note: 'Hotels, cards, insurance, lounges, PreCheck and Global Entry, phones, rental cars and rail passes.' },
];

/** Groups shown as comparisons (the Compare tab) rather than how-tos. */
export const COMPARE_GROUPS: HowtoGroup[] = ['compare', 'services'];

/**
 * Topics on Resources → Compare, shown as chips (/resources/compare?topic=hotels). Each comparison sits in
 * exactly one; other tabs link to a topic's comparisons with <CompareShelf topic=…> instead of copying them.
 * A comparison not listed falls back by group: airline tables to Airlines, the rest to On the go.
 */
export type CompareTopic = 'airlines' | 'hotels' | 'cards' | 'airports' | 'on-the-go';

export const COMPARE_TOPICS: { id: CompareTopic; title: string; chip: string; note: string; ids: string[] }[] = [
  { id: 'airlines', title: 'Airlines', chip: 'Airlines', note: 'Fees, seats, food, pets, babies and status, airline by airline.', ids: [] },
  {
    id: 'hotels',
    title: 'Hotels',
    chip: 'Hotels',
    note: 'Loyalty programs, elite perks, free nights and resort fees, and where to book.',
    ids: ['hotel-programs-compared', 'hotel-elite-perks', 'hotel-award-nights', 'hotel-booking-sites'],
  },
  {
    id: 'cards',
    title: 'Cards and cover',
    chip: 'Cards & cover',
    note: 'What travel cards include, foreign fees, and the kinds of travel insurance.',
    ids: ['travel-card-perks', 'no-foreign-fee-cards', 'travel-insurance-types', 'travel-insurance-providers'],
  },
  {
    id: 'airports',
    title: 'Airports and lounges',
    chip: 'Airports & lounges',
    note: 'Lounge networks, day passes, faster security and getting into town.',
    ids: ['lounge-access-compared', 'lounge-day-passes', 'trusted-traveller-programs', 'airport-to-city'],
  },
  {
    id: 'on-the-go',
    title: 'On the go',
    chip: 'On the go',
    note: 'Phones, eSIMs, rental cars, rail passes, budget airlines, luggage and plugs.',
    ids: ['phone-plans-abroad', 'esim-providers', 'rental-car-companies', 'rail-passes', 'budget-airlines-europe-asia', 'carry-on-luggage-compared', 'adapters-and-power-banks'],
  },
];

/** The Compare topic a comparison belongs to. */
export function compareTopicOf(h: Pick<TravelHowto, 'id' | 'group'>): (typeof COMPARE_TOPICS)[number] {
  const listed = COMPARE_TOPICS.find((t) => t.ids.includes(h.id));
  if (listed) return listed;
  return COMPARE_TOPICS.find((t) => t.id === (h.group === 'compare' ? 'airlines' : 'on-the-go'))!;
}

export const isCompareTopic = (v: unknown): v is CompareTopic => typeof v === 'string' && COMPARE_TOPICS.some((t) => t.id === v);

/** A topic's comparisons, in the order its list gives (airline tables keep file order). */
export function comparesIn(topic: CompareTopic): TravelHowto[] {
  const t = COMPARE_TOPICS.find((x) => x.id === topic)!;
  const mine = TRAVEL_HOWTOS.filter((h) => COMPARE_GROUPS.includes(h.group) && compareTopicOf(h).id === topic);
  return mine.sort((a, b) => (t.ids.indexOf(a.id) + 1 || 999) - (t.ids.indexOf(b.id) + 1 || 999));
}

/** Which Resources tab an article belongs to, for back links, kickers and "more" rows. */
export function howtoTab(group: HowtoGroup): { href: '/resources/compare' | '/resources/how-tos' | '/resources/planes' | '/resources/gear'; label: string; kicker: string; more: string } {
  if (group === 'gear') return { href: '/resources/gear', label: 'Gear', kicker: 'Travel gear', more: 'More gear guides' };
  if (group === 'planes') return { href: '/resources/planes', label: 'Planes', kicker: 'Know your plane', more: 'More planes' };
  if (COMPARE_GROUPS.includes(group)) return { href: '/resources/compare', label: 'Compare', kicker: group === 'compare' ? 'Compare airlines' : 'Compare', more: 'More comparisons' };
  return { href: '/resources/how-tos', label: 'How-tos', kicker: 'Travel how-to', more: 'More how-tos' };
}

export type TravelHowto = LearnGuide & {
  group: HowtoGroup;
  /** Words and phrases a question about this topic tends to use (lower case), for Ask AI matching. */
  keywords: string[];
  /** Month the facts were last checked, shown on the page ("December 2026"). */
  checked: string;
};

// Our pages these articles link to, worded the same everywhere.
const T = {
  cards: { href: '/rewards/cards', icon: 'wallet', title: 'Travel cards', note: 'Which cards include trip cover, lounges and no foreign fees.' },
  documents: { href: '/settings/travel', icon: 'lock', title: 'Travel documents', note: 'Keep passport expiry and traveller numbers in one private place.' },
  flights: { href: '/flights/search', icon: 'plane', title: 'Flight search', note: 'Every flight on a route, with times and stops.' },
  airports: { href: '/airports', icon: 'globe', title: 'Airport guides', note: 'Terminals, security, lounges and getting into town.' },
  lounges: { href: '/flights/lounges', icon: 'luggage', title: 'Lounges', note: 'Somewhere calm to wait out a delay.' },
  currency: { href: '/how-to/currency', icon: 'shuffle', title: 'Currency converter', note: 'What a price abroad is in your own money.' },
  ask: { href: '/ask', icon: 'chat', title: 'Ask AI', note: 'Ask anything about your own trip.' },
  planner: { href: '/trips/ai', icon: 'lightbulb', title: 'AI trip planner', note: 'A whole trip drafted in a minute.' },
  trips: { href: '/trips', icon: 'calendar', title: 'My travel', note: 'Your trips, plans and saved places.' },
} satisfies Record<string, Tool>;

/** A rewritten, fully sourced article (travel-howtos-checked.ts), in the place its old text had. */
function rewritten(id: string): TravelHowto {
  const g = CHECKED_HOWTOS.find((x) => x.id === id);
  if (!g) throw new Error(`No rewritten article ${id}`);
  return g;
}

const FIRST_HOWTOS: TravelHowto[] = [
  // ---------------------------------------------------------------- Before you go
  rewritten('travel-insurance'),
  rewritten('card-trip-protection'),
  rewritten('passports-and-visas'),
  rewritten('entry-permits'),
  rewritten('travelling-with-kids'),

  // ---------------------------------------------------------------- At the airport
  rewritten('precheck-global-entry-clear'),
  rewritten('carry-on-rules'),
  rewritten('flight-delays-and-cancellations'),
  rewritten('lost-luggage'),

  // ---------------------------------------------------------------- On the trip
  rewritten('jet-lag'),
  rewritten('phones-and-esims'),
  rewritten('money-abroad'),
  rewritten('tipping'),
  rewritten('packing-light'),
  rewritten('scams-and-safety'),

  // ---------------------------------------------------------------- Compare airlines (prices allowed; refreshed weekly)
  rewritten('checked-bag-fees'),
  rewritten('legroom-by-airline'),
  rewritten('basic-economy-compared'),
  rewritten('carry-on-sizes'),
  rewritten('wifi-by-airline'),
  rewritten('sports-gear-by-airline'),
];

/** Every article: the first batch, then the second batch of how-tos and comparisons (December 2026). */
/** Every article, shown or not (data-ledger.ts lists them all for the re-check). */
export const ALL_HOWTOS: TravelHowto[] = [...FIRST_HOWTOS, ...MORE_HOWTOS, ...MORE_COMPARES, ...THIRD_COMPARES, ...FOURTH_COMPARES, ...PLANE_GUIDES, ...GEAR_GUIDES];

/**
 * How sure we are of an article (data-trust.ts): see howtoConfidence. How-tos and comparisons are only hidden
 * when unverified if HIDE_UNVERIFIED says so for their kind.
 */
export const howtoKind = (g: Pick<TravelHowto, 'group'>) => (COMPARE_GROUPS.includes(g.group) ? 'compare' : 'howto');
/**
 * An article is sourced once it lists the pages its facts were read on (`sources`, `read`), and verified when
 * every one of them is an official (tier 1) page.
 */
export const howtoConfidence = (g: Pick<TravelHowto, 'id' | 'group' | 'sources' | 'read'>): Confidence => {
  const tiers = g.read ? (g.sources ?? []).map((s) => tierOf(s.url)) : [];
  // Tier 3 pages (blogs, forums) never count on their own; they only stop an article being 'verified'.
  const own: Confidence = !tiers.some((t) => t < 3) ? 'unverified' : tiers.every((t) => t === 1) ? 'verified' : 'sourced';
  return withAddedSource(howtoKind(g), g.id, own);
};

/** The articles on the site. */
export const TRAVEL_HOWTOS: TravelHowto[] = ALL_HOWTOS.filter((g) => isShown(howtoKind(g), g.id, howtoConfidence(g)));

export const howtoById = (id: string | undefined | null) => TRAVEL_HOWTOS.find((g) => g.id === id) ?? null;
export const howtoPath = (g: { id: string }) => `/how-to/${g.id}`;

const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9.+/ -]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Single words too general to attach an article on their own ("kids", "safe"): offered to Ask AI, not shown. */
const WEAK = new Set(['kids', 'children', 'child', 'baby', 'toddler', 'infant', 'safe', 'safety', 'delay', 'delayed', 'pack', 'packing', 'suitcase', 'backpack', 'sim', 'eta', 'clear', 'currency', 'euros', 'visa', 'visas', 'passport', 'insurance', 'insured', 'policy', 'refund', 'battery', 'batteries', 'liquids', 'toiletries', 'compensation', 'theft', 'stolen', 'scam', 'scams', 'roaming', 'atm', 'cancellation', 'contactless', 'pickpocket', 'pickpockets', 'robbed', 'gratuity', 'step', 'sleep']);

/**
 * How well a question fits each article: whole keyword phrases found in it, longer phrases counting more,
 * plus title words. Best first; only articles with a real hit. Used by Ask AI to attach "our article on this".
 */
export function matchHowtos(question: string, max = 2): { howto: TravelHowto; score: number }[] {
  const q = ` ${fold(question).replace(/-/g, ' ')} `;
  if (q.trim().length < 3) return [];
  const has = (phrase: string) => q.includes(` ${fold(phrase).replace(/-/g, ' ')} `) || q.includes(` ${fold(phrase).replace(/-/g, ' ')}s `);
  return TRAVEL_HOWTOS.map((howto) => {
    let score = 0;
    // Longer phrases are more specific: "737 max" beats "737".
    for (const k of howto.keywords) if (has(k)) score += k.includes(' ') ? 3 + Math.min(2, k.trim().split(/\s+/).length - 1) : WEAK.has(k) ? 2 : 3;
    if (has(howto.title.replace(/[?,]/g, ''))) score += 4;
    return { howto, score };
  })
    .filter((m) => m.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, max);
}

/** The article as plain text for Ask AI: headings, then each block flattened, trimmed to `limit` characters. */
export function howtoText(g: LearnGuide, limit = 3200): string {
  const plain = (s: string) => s.replace(/\*\*/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
  const lines: string[] = [`${g.title}. ${g.blurb}`];
  for (const s of g.sections) {
    lines.push(`## ${s.heading}`);
    for (const b of s.blocks) {
      switch (b.kind) {
        case 'p':
          lines.push(plain(b.text));
          break;
        case 'tip':
        case 'warn':
        case 'note':
          lines.push(`${b.title}: ${plain(b.text)}`);
          break;
        case 'steps':
          b.items.forEach((it, i) => lines.push(`${i + 1}. ${it.title}: ${plain(it.text)}`));
          break;
        case 'cards':
          b.items.forEach((it) => lines.push(`- ${it.title}: ${plain(it.text)}`));
          break;
        case 'table':
          lines.push(b.head.filter(Boolean).join(' | '));
          b.rows.forEach((r) => lines.push(plain(r.join(' | '))));
          if (b.note) lines.push(plain(b.note));
          break;
        case 'compare':
          lines.push(`${b.good.title}: ${b.good.items.map(plain).join('; ')}`, `${b.poor.title}: ${b.poor.items.map(plain).join('; ')}`);
          break;
        case 'checklist':
          b.items.forEach((it) => lines.push(`- ${plain(it)}`));
          break;
        case 'faq':
          b.items.forEach((it) => lines.push(`Q: ${it.q} A: ${plain(it.a)}`));
          break;
        case 'bars': {
          const num = (v: number) => `${b.unit ?? ''}${v}${b.suffix ?? ''}`;
          b.items.forEach((it) => lines.push(`- ${it.label}: ${num(it.value)}${it.second !== undefined && b.legend ? ` (${b.legend[0]}), ${num(it.second)} (${b.legend[1]})` : ''}`));
          if (b.note) lines.push(plain(b.note));
          break;
        }
        case 'gear':
          b.ids.forEach((id) => {
            const p = id in GEAR ? GEAR[id as GearId] : undefined;
            if (p) lines.push(`- Pick: ${p.name}: ${plain(p.why)}`);
          });
          break;
        case 'widget': {
          const w = widgetText(b.id);
          if (w) lines.push(w);
          break;
        }
        default:
          break;
      }
    }
  }
  const text = lines.join('\n');
  return text.length > limit ? `${text.slice(0, limit)}…` : text;
}
