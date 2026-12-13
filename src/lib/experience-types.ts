import type { Experience } from './discover';
import { COST_OPTIONS, guessCost, type CostBand } from './thing-filters';
import { ticketForExperience, type TicketKind, type TicketProduct } from './ticket-catalog';

/**
 * Experiences grouped for the Things to do page: one card per kind of experience ("Dinner cruise"), with
 * every partner product for it as an option, so three near-identical dinner cruises are one card with
 * three ways to book (Mark, 2026-12-12: he hates near-duplicates; one experience can have several offers).
 * Travellers' experiences (src/lib/plan-kind.ts EXPERIENCES) and Tiqets products land in the same groups.
 */

export type ExpSection = 'water' | 'tours' | 'food' | 'outdoors' | 'passes';

export const SECTIONS: { value: ExpSection; label: string; note: string }[] = [
  { value: 'water', label: 'On the water', note: 'Boats, cruises, wildlife and lessons in the sea' },
  { value: 'tours', label: 'Tours', note: 'Guided ways to see the city, on foot, by bike or on wheels' },
  { value: 'food', label: 'Food & drink', note: 'Tastings, food tours and cruises with a meal' },
  { value: 'outdoors', label: 'Outdoors & adventure', note: 'Up in the air and out in the hills' },
  { value: 'passes', label: 'City passes', note: 'One ticket for several attractions' },
];

type ExpType = { name: string; re: RegExp; section: ExpSection; standIn: string; time?: 'morning' | 'afternoon' | 'evening' };

// Most specific first: "Dinner cruise" before "Harbor cruise", "Jet boat" before "Boat trip".
const TYPES: ExpType[] = [
  { name: 'Whale watching', re: /\b(whales?(?!\s*sharks?)|dolphins?)\b/i, section: 'water', standIn: 'whales' },
  { name: 'Dinner cruise', re: /\bdinner cruise/i, section: 'food', standIn: 'dinner cruise', time: 'evening' },
  { name: 'Brunch cruise', re: /\bbrunch cruise/i, section: 'food', standIn: 'brunch cruise', time: 'morning' },
  { name: 'Speedboat ride', re: /\b(speed ?boat|jet ?boat)/i, section: 'water', standIn: 'speedboat' },
  { name: 'Harbor cruise', re: /\b(harbou?r|bay|sightseeing)\b.*\bcruise|\bcruise\b.*\b(harbou?r|bay)\b/i, section: 'water', standIn: 'harbor cruise' },
  { name: 'Kayaking', re: /\bkayak/i, section: 'water', standIn: 'kayaking' },
  { name: 'Surf lesson', re: /\bsurf/i, section: 'water', standIn: 'surf lesson' },
  { name: 'Paddleboarding', re: /\b(paddle ?board|sup)\b/i, section: 'water', standIn: 'paddleboard' },
  { name: 'Snorkelling', re: /\bsnorkel/i, section: 'water', standIn: 'snorkel' },
  { name: 'Scuba diving', re: /\b(scuba|dive|diving)\b/i, section: 'water', standIn: 'snorkel' },
  { name: 'Kitesurfing', re: /\bkite ?surf/i, section: 'water', standIn: 'surf lesson' },
  { name: 'Parasailing', re: /\bparasail/i, section: 'water', standIn: 'speedboat' },
  { name: 'Jet ski', re: /\bjet ?ski/i, section: 'water', standIn: 'speedboat' },
  { name: 'Fishing trip', re: /\bfishing/i, section: 'water', standIn: 'harbor cruise' },
  { name: 'Boat trip', re: /\b(boat|cruise|sail|sailing|catamaran)\b/i, section: 'water', standIn: 'harbor cruise' },
  { name: 'Trolley tour', re: /\btrolley/i, section: 'tours', standIn: 'trolley' },
  { name: 'Seal tour', re: /\b(seal tour|amphibious|duck tour)/i, section: 'tours', standIn: 'amphibious' },
  { name: 'Bike tour', re: /\b(e-?bike|bike|cycling)\b/i, section: 'tours', standIn: 'bike tour' },
  { name: 'GoCar tour', re: /\bgocar/i, section: 'tours', standIn: 'gocar' },
  { name: 'Segway tour', re: /\bsegway/i, section: 'tours', standIn: 'bike tour' },
  { name: 'Stadium tour', re: /\b(petco park|stadium|ballpark)\b/i, section: 'tours', standIn: 'stadium' },
  { name: 'Walking tour', re: /\b(walking|ghost|history) tour|\bwalking tour|\bhistory and highlights/i, section: 'tours', standIn: 'tours' },
  { name: 'Helicopter tour', re: /\bhelicopter/i, section: 'outdoors', standIn: 'helicopter' },
  { name: 'Food tour', re: /\b(food|taco|street food) tour/i, section: 'food', standIn: 'casual' },
  { name: 'Cooking class', re: /\bcooking (class|lesson)/i, section: 'food', standIn: 'cooking class' },
  { name: 'Wine tasting', re: /\bwine|winer(y|ies)|vineyard/i, section: 'food', standIn: 'wine' },
  { name: 'Brewery tour', re: /\bbrewer(y|ies)|\bbeer/i, section: 'food', standIn: 'brewery' },
  { name: 'Hot air balloon', re: /\bballoon/i, section: 'outdoors', standIn: 'balloon' },
  { name: 'Ziplining', re: /\bzip ?lin/i, section: 'outdoors', standIn: 'zipline' },
  { name: 'Rafting', re: /\brafting/i, section: 'outdoors', standIn: 'water' },
  { name: 'Horseback riding', re: /\bhorse/i, section: 'outdoors', standIn: 'hikes' },
  { name: 'Safari', re: /\b(safari|game drive)\b/i, section: 'outdoors', standIn: 'animals' },
  { name: 'Stargazing', re: /\bstargazing/i, section: 'outdoors', standIn: 'views' },
  { name: 'Live show', re: /\bshow\b/i, section: 'outdoors', standIn: 'shows' },
  { name: 'City pass', re: /\b(city ?pass|go city|explorer pass|all-inclusive pass)/i, section: 'passes', standIn: 'city pass' },
];

const BY_KIND: Record<TicketKind, ExpSection> = { entry: 'tours', cruise: 'water', tour: 'tours', thrill: 'water', pass: 'passes', show: 'outdoors' };

/** The kind of experience a name is, or a group of its own when nothing fits. */
export function experienceType(name: string, kind?: TicketKind): ExpType {
  return TYPES.find((t) => t.re.test(name)) ?? { name, re: /$^/, section: kind ? BY_KIND[kind] : 'tours', standIn: 'tours' };
}

/** One card: a kind of experience, what travellers did (if any) and every product for it. */
export type ExpGroup = {
  key: string;
  name: string;
  section: ExpSection;
  standIn: string;
  /** Usual time when travellers did it, or the type's own (a dinner cruise is an evening). */
  time?: 'morning' | 'afternoon' | 'evening';
  exp?: Experience;
  offers: TicketProduct[];
};

/**
 * Travellers' experiences and the city's partner products as one list of groups, travellers' first (most
 * done first), then partner-only ones with the most options first. Entry tickets are places, not here.
 */
export function experienceGroups(experiences: Experience[], products: TicketProduct[], cityKey: string): ExpGroup[] {
  const groups = new Map<string, ExpGroup>();
  for (const e of experiences) {
    const t = experienceType(e.name);
    const key = t.name.toLowerCase();
    const g = groups.get(key);
    if (g) {
      // Two traveller experiences in one group (a "Boat trip" and a "Harbor cruise"): keep the busier.
      if (!g.exp || e.trips.length > g.exp.trips.length) g.exp = e;
      continue;
    }
    const own = ticketForExperience(cityKey, e.name);
    groups.set(key, { key, name: t.name, section: t.section, standIn: t.standIn, time: usualTime(e) ?? t.time, exp: e, offers: own ? [own] : [] });
  }
  for (const p of products) {
    if (p.kind === 'entry') continue;
    const t = experienceType(p.title, p.kind);
    const key = t.name.toLowerCase();
    const g = groups.get(key);
    if (g) {
      if (!g.offers.some((o) => o.id === p.id)) g.offers.push(p);
    } else groups.set(key, { key, name: t.name, section: t.section, standIn: t.standIn, time: t.time, offers: [p] });
  }
  // Ones you can book tickets for (on Tiqets) first, then by how many trips had them (Mark, 2026-12-13).
  const bookable = (g: ExpGroup) => (g.offers.length ? 1 : 0);
  return [...groups.values()].sort((a, b) => bookable(b) - bookable(a) || (b.exp?.trips.length ?? 0) - (a.exp?.trips.length ?? 0) || b.offers.length - a.offers.length);
}

/** The time of day most travellers did it at. */
function usualTime(e: Experience) {
  const n = new Map<string, number>();
  for (const i of e.ideas) if (i.timeOfDay && i.timeOfDay !== 'full day') n.set(i.timeOfDay, (n.get(i.timeOfDay) ?? 0) + i.trips.length);
  const best = [...n].sort((a, b) => b[1] - a[1])[0];
  return best?.[0] as ExpGroup['time'];
}

/** Who runs it: operators travellers went with and the partners' providers, each once. */
export function operatorsOf(g: ExpGroup): string[] {
  const names = [...(g.exp?.places.filter((p) => p.operator).map((p) => p.title) ?? []), ...g.offers.map((o) => o.provider).filter((p) => p !== 'Tiqets')];
  const seen = new Set<string>();
  return names.filter((n) => {
    const k = n.toLowerCase().replace(/\s*&\s*events$/, '');
    return !seen.has(k) && !!seen.add(k);
  });
}

const SECTION_COST: Record<ExpSection, CostBand> = { water: 2, tours: 2, food: 2, outdoors: 2, passes: 3 };

/**
 * What an experience usually costs, as a price level: a guess from its name (a hot air balloon is $$$),
 * else from its kind (cruises, tours and tastings $$, city passes $$$). An estimate, said so on hover.
 */
export function experienceCost(g: Pick<ExpGroup, 'name' | 'section'>): { label: string; hint: string } {
  const band = guessCost({ title: g.name, subtype: 'tour' }) ?? SECTION_COST[g.section];
  const o = COST_OPTIONS.find((c) => c.value === band)!;
  return { label: o.label, hint: band === 0 ? 'Usually free' : `Usually ${o.hint.toLowerCase()} a person (estimate)` };
}
