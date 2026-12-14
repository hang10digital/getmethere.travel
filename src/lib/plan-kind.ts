/**
 * Places and ideas: two kinds of things people put in a trip.
 *
 * A place is a real venue with an address: Modern Times, a breakfast spot, a museum, a beach. It gets one
 * page per city, so ten travellers adding it make one listing with ten trips behind it.
 *
 * An idea is a loose plan like "Dinner in Old Town" or "Whale watching from the harbour". There are a
 * hundred ways to do it, so it never gets its own listing; Things to do groups ideas by area instead and
 * points at the real places travellers picked there.
 *
 * Titles often hold both: "Sunset at Sunset Cliffs" is something to do at a place, so it counts towards
 * Sunset Cliffs (and "Sunset" is what people do there). How we tell, in order:
 *  1. What the traveller said: an item kept as an idea (details.idea), or with a venue picked for it
 *     (details.placeName, usually from Google's suggestions).
 *  2. The title, read with a few plain-English rules (see readTitle).
 */
import type { ItemDetails, ItineraryItem } from './types';

export type PlanKind =
  /** A real venue. `doing` is what the traveller did there ("Sunset"), `area` the part of town it's in. */
  | { kind: 'place'; name: string; doing?: string; area?: string }
  /**
   * A plan that isn't one place. `what` is the plan ("Dinner"), `area` where ("Old Town"), when the title
   * says. `experience` is set for the bookable kind ("Whale watching", "Kayaking"): those are grouped by
   * what they are across the whole city, with partners' offers, rather than by area.
   */
  | { kind: 'idea'; what: string; area?: string; experience?: string };

/** Words that start a plan rather than a name: "Dinner", "Sunset", "Whale watching", "Kayak the caves". */
const PLAN_WORDS = new Set(
  (
    'breakfast brunch lunch dinner supper meal drinks drink cocktails cocktail coffee tea tapas food snacks dessert gelato ice ' +
    'picnic barbecue bbq fish seafood oysters lobster tacos pizza street wine beer craft brewery breweries mezcal sake whisky ' +
    'sunset sunrise stargazing night evening morning afternoon day weekend ' +
    'walk walking stroll wander explore exploring shopping shop browse market people ' +
    'ski skiing snowboard snowboarding sledding dogsled après apres ' +
    'snorkel snorkelling snorkeling dive diving scuba surf surfing kitesurf kitesurfing windsurf windsurfing paddle paddleboard ' +
    'sup kayak kayaking canoe canoeing raft rafting swim swimming bike biking cycle cycling ride horseback horse camel jeep quad ' +
    'hike hiking trek trekking climb climbing boat boating sail sailing cruise ferry whale whales dolphin dolphins manta ' +
    'spa massage yoga relax rest lazy beach pool hot jazz live music trad fado flamenco salsa tango comedy show ' +
    'cooking couples romantic kids family photo photography sightseeing tour helicopter balloon zipline ziplining'
  ).split(' '),
);
/** Small words that can sit lowercase inside a proper name ("Museo del Prado", "Chapel Bridge and the Old Town"). */
const NAME_WORDS = new Set('and & the of de del della di da do dos das du des la le les los las el y e a an at on in au aux van von zu'.split(' '));

/** Between what you do and where. Venue words point at a place, area words at a part of town. */
const VENUE = ['at', 'on', 'up', 'along', 'to'];
const AREA = ['in', 'around', 'through', 'across'];
const SPLIT = new RegExp(`\\s+(${[...VENUE, ...AREA, 'from'].join('|')})\\s+`, 'i');

/** "at dawn", "at low tide": a time, not a place. */
const TIMES = /^(dawn|dusk|sunset|sunrise|night|nightfall|midnight|noon|low tide|high tide|golden hour|first light|daybreak)$/i;
const lower = (w: string) => w.toLowerCase().replace(/[^\p{L}'’-]/gu, '');
const capital = (w: string) => /^[\p{Lu}\d]/u.test(w);

/** "Dinner", "Whale watching", "Mexican food", "Kayak the sea caves": a plan, not a name. */
function isPlan(phrase: string, loose: boolean): boolean {
  const words = phrase.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return false;
  const lead = PLAN_WORDS.has(lower(words[0]));
  if (words.length === 1) return lead;
  // "Sunset Cliffs", "Ski Dubai": a plan word followed by a name is a name.
  if (lead && !capital(words[1])) return true;
  if (lead) return false;
  // "El Tatio geysers": a name with a word after it is still a name.
  if (capital(words[1]) && !NAME_WORDS.has(lower(words[1]))) return false;
  // Before a preposition, a phrase with ordinary lowercase words in it ("Mexican food") is a plan too.
  return loose && words.slice(1).some((w) => !capital(w) && !NAME_WORDS.has(lower(w)));
}

/** A name, not a description: "La Jolla Cove", "the Embarcadero", "Oscar's". */
const isName = (s: string) => {
  const words = s.trim().replace(/^the\s+/i, '').split(/\s+/);
  return !!words[0] && capital(words[0]);
};
const tidyName = (s: string) => {
  const t = s.trim().replace(/[.!]+$/, '');
  return t.charAt(0).toUpperCase() + t.slice(1);
};

/**
 * Reads a plan's title. `city` is the city's name, so "Dinner in Old Town San Diego" in San Diego is in
 * "Old Town" (and "Dinner in San Diego" isn't in any one area).
 */
export function readTitle(title: string, city?: string): PlanKind {
  const k = readTitleOnly(title, city);
  if (k.kind !== 'idea') return k;
  const experience = experienceOf(title);
  return experience ? { ...k, experience } : k;
}

function readTitleOnly(title: string, city?: string): PlanKind {
  const t = title.trim();
  // Day trips are about the place you go ("Day trip to Ensenada"), as they always were.
  if (/^day\s*trip\b/i.test(t)) return { kind: 'place', name: t };
  const m = SPLIT.exec(t);
  if (!m) {
    // "Climb the Belfry", "Bike the Great Western Greenway": something to do at a named place.
    const at = /^(\S+)\s+the\s+(\p{Lu}.*)$/u.exec(t);
    if (at && PLAN_WORDS.has(lower(at[1])) && !experienceOf(t)) return { kind: 'place', name: at[2], doing: at[1] };
    return isPlan(t, false) ? { kind: 'idea', what: t } : { kind: 'place', name: t };
  }

  const head = t.slice(0, m.index).trim();
  const word = m[1].toLowerCase();
  const tail = t.slice(m.index + m[0].length).trim();
  // One word before "in" is a thing to have there: "Pintxos in Saint-Jean-de-Luz", "Fado in Alfama".
  // A possessive is a name, though: "Hodad's in Ocean Beach" is the burger place.
  const plan = isPlan(head, true) || (word === 'in' && !/\s/.test(head) && !/\p{Lu}.*['’]s$/u.test(head));

  if (!plan) {
    // "Modern Times in North Park": a place, in an area. "George's at the Cove": just a name.
    if (word === 'in' && isName(head) && isName(tail)) return withArea({ kind: 'place', name: head }, tail, city);
    // "El Tatio geysers at dawn": the place, at a time of day.
    if (VENUE.includes(word) && isName(head) && TIMES.test(tail)) return { kind: 'place', name: head, doing: tail };
    return { kind: 'place', name: t };
  }
  // "Sunset at Sunset Cliffs", "Lunch at Liberty Public Market": something to do at a place.
  if (VENUE.includes(word) && isName(tail)) {
    const inner = readTitle(tail, city);
    if (inner.kind === 'place') return { ...inner, name: tidyName(inner.name), doing: head };
  }
  // "Dinner in Old Town", "Walk around Little Italy": an idea, somewhere in town.
  if (AREA.includes(word) && isName(tail)) return withArea({ kind: 'idea', what: head }, tail, city);
  // "Whale watching from the harbour", "Drinks at the hotel".
  return { kind: 'idea', what: t };
}

/**
 * Bookable experiences, by the name they're grouped under. Many travellers' "Whale watching from the
 * harbour", "Whale and dolphin watching cruise" and "Whale watching" are one experience with many offers.
 */
const EXPERIENCES: [RegExp, string][] = [
  [/\b(whales?(?!\s*sharks?)|dolphins?)\b/i, 'Whale watching'],
  [/\bkayak/i, 'Kayaking'],
  [/\b(paddle ?board|sup)\b/i, 'Paddleboarding'],
  [/\bsurf(ing)? (lesson|class|school)|\bsurf lesson|\blearn to surf/i, 'Surf lesson'],
  [/\bsnorkel/i, 'Snorkelling'],
  [/\b(scuba|dive|diving)\b/i, 'Scuba diving'],
  [/\bkite ?surf/i, 'Kitesurfing'],
  [/\b(hot[- ]air )?balloon/i, 'Hot air balloon'],
  [/\bhelicopter/i, 'Helicopter tour'],
  [/\bzip ?lin/i, 'Ziplining'],
  [/\b(white ?water )?rafting\b/i, 'Rafting'],
  [/\bhorse(back)?\b/i, 'Horseback riding'],
  [/\bparasail/i, 'Parasailing'],
  [/\b(fishing) (trip|charter)|\bsport ?fishing/i, 'Fishing trip'],
  [/\bfood tour|\btaco tour|\bstreet food tour/i, 'Food tour'],
  [/\bcooking class|\bcooking lesson/i, 'Cooking class'],
  [/\bwine tasting|\bwine tour|\bwinery tour/i, 'Wine tasting'],
  [/\b(brewery|breweries) (tour|hopping|crawl)|\bbeer crawl|\bbrewery hopping/i, 'Brewery tour'],
  [/\bbike tour|\bcycling tour|\be-?bike tour/i, 'Bike tour'],
  [/\bwalking tour|\bghost tour|\bhistory tour/i, 'Walking tour'],
  [/\b(sunset|harbou?r|bay|dinner|brunch|boat) cruise|\bsailing\b|\bsail\b|\bboat (trip|tour|ride)|\bcatamaran/i, 'Boat trip'],
  [/\bstargazing/i, 'Stargazing'],
  [/\b(flamenco|fado|tango) show/i, 'Live show'],
  [/\bgame drive|\bsafari\b/i, 'Safari'],
  [/\bsegway/i, 'Segway tour'],
  [/\bjet ?ski/i, 'Jet ski'],
];

/**
 * Whether a place is really someone who runs experiences rather than somewhere you go: a cruise line, a
 * tour company, a surf school, a kayak outfitter. Travellers book a time with them, so Things to do lists
 * them under Experiences, not Places. Returns the experience to list them under, or undefined for a place.
 *
 * The rule (Mark, 2026-12-12): a place is somewhere you can show up at yourself, with an address and opening
 * hours (museums, the zoo, SeaWorld, beaches, parks, restaurants, venues); tickets are a button on a place.
 * An experience is something you book with an operator, usually at a set time and often moving.
 * `ticketKind` is the kind of its Tiqets product, when it has one ("cruise", "tour").
 */
export function operatorOf(name: string, doing: string[] = [], ticketKind?: string): string | undefined {
  const named = OPERATOR.test(name);
  const booked = (ticketKind === 'cruise' || ticketKind === 'tour' || ticketKind === 'thrill') && !SOMEWHERE.test(name);
  if (!named && !booked) return undefined;
  return experienceOf(name) ?? doing.map((d) => experienceOf(d)).find(Boolean) ?? (/\b(cruise|charter|sail|boat|yacht|ferry)/i.test(name) || ticketKind === 'cruise' ? 'Boat trip' : 'Tours');
}
/** Names that say it's a company that takes you somewhere, or teaches you something. */
const OPERATOR = /\b(cruises|charters?|tours|touring|excursions|expeditions|adventures|outfitters?|sportfishing|surf (school|lessons|camp)|kayaks?|kayaking|paddle ?boarding|sailing|whale watching|rentals|trolley tours?|segway|e-?bike tours?)\b/i;
/** Names that say it's somewhere you go, even if Tiqets sells a tour there. */
const SOMEWHERE = /\b(park|zoo|museum|garden|gardens|aquarium|beach|cove|pier|market|hotel|resort|monument|mission|plaza|village|island)\b/i;

/** The bookable experience an idea is, if any: "Whale and dolphin watching cruise" → "Whale watching". */
export function experienceOf(text: string): string | undefined {
  return EXPERIENCES.find(([re]) => re.test(text))?.[1];
}

function withArea<K extends PlanKind>(k: K, raw: string, city?: string): K {
  const area = areaName(raw, city);
  return area ? { ...k, area } : k;
}

/** "Old Town San Diego" in San Diego → "Old Town". The city itself isn't an area. */
export function areaName(raw: string, city?: string): string | undefined {
  let a = raw.trim().replace(/[.!]+$/, '').replace(/^the\s+/i, '');
  if (city) {
    const c = city.trim();
    const esc = c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (a.toLowerCase() === c.toLowerCase()) return undefined;
    a = a.replace(new RegExp(`(,\\s*|\\s+)${esc}$`, 'i'), '').trim();
  }
  a = a.split(',')[0].trim();
  return a ? a.charAt(0).toUpperCase() + a.slice(1) : undefined;
}

type Plan = Pick<ItineraryItem, 'category' | 'subtype' | 'title'> & { details: ItemDetails };

/** What a trip item is: a place (with its venue's name) or an idea. Hotels are always places. */
export function planKind(item: Plan, city?: string): PlanKind {
  const d = item.details;
  if (item.category !== 'activity') return { kind: 'place', name: item.title.trim() };
  const placeName = d.placeName?.trim();
  if (placeName) {
    // "Dinner in Old Town" with Café Coyote picked for it: Café Coyote, where people have dinner.
    const read = readTitle(item.title, city);
    // "Lunch at Liberty Public Market" with Liberty Public Market picked: people have lunch there.
    const same = read.kind === 'place' && read.doing && read.name.toLowerCase() === placeName.toLowerCase();
    const doing = read.kind === 'idea' ? read.what : same && read.doing ? read.doing : item.title.trim();
    return {
      kind: 'place',
      name: placeName,
      ...(doing.toLowerCase() !== placeName.toLowerCase() ? { doing } : {}),
      ...(read.area ? { area: read.area } : {}),
    };
  }
  if (d.idea) {
    const read = readTitle(item.title, city);
    return read.kind === 'idea' ? read : { kind: 'idea', what: item.title.trim() };
  }
  const read = readTitle(item.title, city);
  // Picked from Google's suggestions: a real place, even if its name reads like a plan ("Sunset Grill").
  if (d.googlePlaceId && read.kind === 'idea') return { kind: 'place', name: item.title.trim() };
  return read;
}

/**
 * For a catalog place whose name reads like a plan ("Lunch at Liberty Public Market", "Sunset at Sunset
 * Cliffs", "Top of the Rock at sunset"): the real place it's at, so the nightly job (api/promote-places.ts)
 * can fold the row into that place. Null when the name is just a name.
 *
 * `sure` is true for "<plan> at/on <Place>" and "<Place> at <time>", where the place is plainly one venue;
 * then a row may be renamed even if the real place isn't in the catalog yet. "Boat to Delos", "Walk the
 * High Line" and the like are only merged into a place that already exists.
 */
export function catalogPlaceOf(name: string, city?: string): { name: string; sure: boolean } | null {
  const k = readTitle(name, city);
  if (k.kind !== 'place' || !k.doing) return null;
  const place = k.name.trim();
  if (!place || place.toLowerCase() === name.trim().toLowerCase()) return null;
  const sure = /\s(at|on)\s/i.test(name) && !/\s(to|up|along)\s/i.test(name);
  return { name: place, sure };
}

/** The name of the real place a trip item is at, or null for an idea. */
export function itemPlaceName(item: Plan): string | null {
  const k = planKind(item);
  return k.kind === 'place' ? k.name : null;
}

/** Whether a title, as typed, reads like an idea rather than a place. For the add-plan form's nudge. */
export const looksLikeIdea = (title: string) => title.trim().length > 2 && readTitle(title).kind === 'idea';

/** The kind of venue to ask for: "Which restaurant?" */
export function venueWord(title: string, subtype: string): string {
  const t = title.toLowerCase();
  if (/\b(breakfast|brunch|coffee|cake|pastr)/.test(t)) return 'café';
  if (/\b(drinks?|cocktails?|bar|beer|brew|wine|mezcal|nightcap)/.test(t)) return t.match(/beer|brew/) ? 'brewery' : t.match(/wine/) ? 'winery or wine bar' : 'bar';
  if (subtype === 'food' || /\b(lunch|dinner|supper|meal|tacos|tapas|food|seafood|pizza)/.test(t)) return 'restaurant';
  if (subtype === 'beach' || /\b(beach|swim|surf|sunset|snorkel)/.test(t)) return 'beach or spot';
  if (subtype === 'hike' || /\b(hike|trail|walk|trek)/.test(t)) return 'trail';
  if (subtype === 'museum') return 'museum';
  if (subtype === 'nightlife') return 'bar or club';
  if (subtype === 'tour') return 'tour or place';
  return 'place';
}
