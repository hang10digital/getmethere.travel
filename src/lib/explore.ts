import { daysBetween } from './day-math';
import { itemTime } from './item-types';
import { placeOf, resolvePlace, type Place } from './geo';
import type { Continent } from './places';
import type { ItineraryItem, Trip } from './types';

export type LengthBucket = 'weekend' | 'week' | 'long';
export const LENGTHS: { value: LengthBucket; label: string }[] = [
  { value: 'weekend', label: 'Weekend (1–4 days)' },
  { value: 'week', label: 'About a week' },
  { value: 'long', label: '10+ days' },
];

export const STYLES = [
  'Family',
  'Romantic',
  'Adventure',
  'Relaxing',
  'Outdoors',
  'Beach',
  'Food',
  'Culture',
  'Nightlife',
  'Road trip',
  'Camping',
  'Ski',
  'Wildlife',
  'Festivals',
  'Wine',
  'City break',
  'Backpacking',
  'Friends',
  'Solo',
  'Cruise',
  'Train journey',
] as const;
export type Style = (typeof STYLES)[number];

/** Each style's small icon (trip cards, the Style filter). */
export const STYLE_ICONS: Record<Style, string> = {
  Family: '👨‍👩‍👧',
  Romantic: '💞',
  Adventure: '🧗',
  Relaxing: '🧘',
  Outdoors: '🥾',
  Beach: '🏖️',
  Food: '🍜',
  Culture: '🏛️',
  Nightlife: '🍸',
  'Road trip': '🚗',
  Camping: '⛺',
  Ski: '⛷️',
  Wildlife: '🦒',
  Festivals: '🎉',
  Wine: '🍷',
  'City break': '🏙️',
  Backpacking: '🎒',
  Friends: '👯',
  Solo: '🧍',
  Cruise: '🛳️',
  'Train journey': '🚆',
};

/** A trip's main style: the most telling one it has (a safari is Wildlife before Adventure or Outdoors). */
const STYLE_PRIORITY: Style[] = [
  'Ski', 'Wildlife', 'Festivals', 'Cruise', 'Train journey', 'Romantic', 'Family', 'Friends', 'Solo', 'Road trip',
  'Camping', 'Backpacking', 'Wine', 'Beach', 'Food', 'Nightlife', 'Culture', 'Adventure', 'Outdoors', 'Relaxing', 'City break',
];
export const mainStyle = (styles: readonly string[] | undefined): Style | undefined =>
  STYLE_PRIORITY.find((s) => styles?.includes(s));

/** Rough spend, from where people stay: $ hostels and camping up to $$$$ luxury hotels. */
export type Budget = 1 | 2 | 3 | 4;
export const BUDGETS: { value: Budget; label: string; hint: string }[] = [
  { value: 1, label: '$', hint: 'Hostels, camping' },
  { value: 2, label: '$$', hint: 'Rentals, small hotels' },
  { value: 3, label: '$$$', hint: 'Nice hotels' },
  { value: 4, label: '$$$$', hint: 'Luxury' },
];

export type Stops = 'one' | 'few' | 'many';
export const STOPS: { value: Stops; label: string }[] = [
  { value: 'one', label: 'One place' },
  { value: 'few', label: '2 to 3 places' },
  { value: 'many', label: '4+ places' },
];

/** When the trip happens, against today. Trips with no dates are none of these. */
export type When = 'past' | 'now' | 'upcoming';
export const WHENS: { value: When; label: string }[] = [
  { value: 'past', label: 'Past' },
  { value: 'now', label: 'Happening now' },
  { value: 'upcoming', label: 'Upcoming' },
];

/** Which of past / happening now / upcoming a trip is on `today` (YYYY-MM-DD), or undefined with no dates. */
export function tripWhen(startDate: string | null | undefined, endDate: string | null | undefined, today: string): When | undefined {
  if (!startDate) return undefined;
  const end = endDate ?? startDate;
  return end < today ? 'past' : startDate > today ? 'upcoming' : 'now';
}

/** Words in a trip's title, items and notes that say what kind of trip it is. */
const STYLE_WORDS: [Style, RegExp][] = [
  ['Family', /\b(famil(y|ies)|kids?|children|toddlers?|teens?|zoo|aquarium|theme park|disney\w*|legoland|universal studios|water ?park)\b/],
  ['Romantic', /\b(honeymoon|romantic|romance|anniversary|couples?|babymoon|proposal|wine tasting|sunset (dinner|cruise|sail))\b/],
  ['Adventure', /\b(safari|scuba|div(e|ing)|snorkel\w*|surf\w*|kayak\w*|raft\w*|zip ?line|canyon\w*|trek\w*|climb\w*|paraglid\w*|bungee|volcano|glacier walk)\b/],
  ['Relaxing', /\b(spa|onsen|hot springs?|yoga|retreat|wellness|massage|thermal baths?|hammam|all[- ]inclusive)\b/],
  ['Ski', /\b(ski(ing)?|snowboard\w*|slopes?|apr[eè]s)\b/],
  ['Wildlife', /\b(safari|wildlife|whales?|gorillas?|penguins?|game drives?|elephants?|lions?|bird ?watching|great migration|sea turtles?|orcas?|polar bears?)\b/],
  ['Festivals', /\b(festival|\w*fest|carnival|carnaval|mardi gras|coachella|burning man|new year'?s eve|nye|fiesta|grand prix|formula ?1|world cup|olympics|super bowl|day of the dead|diwali|holi|songkran|hanami)\b/],
  ['Wine', /\b(wine\w*|winer(y|ies)|vineyards?|bodegas?|champagne house|cellar door|tasting room)\b/],
  ['Backpacking', /\b(backpack\w*|hostels?|gap year|shoestring|interrail|eurail)\b/],
  ['Friends', /\b(friends|girls'? trip|guys'? trip|bachelor(ette)?|stag|hen (do|party)|reunion|squad)\b/],
  ['Solo', /\b(solo|by myself|on my own)\b/],
];

/** Kinds of trip told by the title alone (a "sunset cruise" stop doesn't make a cruise holiday). */
const TITLE_STYLES: [Style, RegExp][] = [
  ['Cruise', /\b(cruise|sailing|yacht|island hopping|gulet)\b/],
  ['Train journey', /\b(rail|train|interrail|eurail|shinkansen|orient express|by train)\b/],
];

/** Hotel names and kinds of stay, from luxury down. The first match wins. */
const LUXURY =
  /\b(four seasons|ritz[- ]carlton|st\.? regis|aman\w*|park hyatt|mandarin oriental|the peninsula|rosewood|six senses|edition|waldorf|conrad|raffles|belmond|one ?& ?only|bulgari|capella|oberoi|taj|shangri-la|cheval blanc|singita|soneva|banyan tree|the silo|ritz|como|anantara|lux\*?|nayara|crater lodge|cavo tagoo|jumeirah|burj|faena|relais|&beyond|overwater|villa|bayerischer hof|hotel du cap|le bristol|the savoy|the plaza|claridge'?s|gritti|cipriani|chateau marmont|palais)\b/;
const UPSCALE = /\b(hyatt|andaz|alila|marriott|jw|sheraton|westin|w hotel|le m[eé]ridien|hilton|curio|intercontinental|kimpton|fairmont|sofitel|pullman|mgallery|swiss[oô]tel|radisson|melia|nh collection|resort|palace|grand hotel|ryokan|boutique|suites|autograph|hoxton|design hotel)\b/;
const BASIC = /\b(hostel|capsule|camp(ing|site|ground)?|hut|refugio|bunk|guesthouse|motel|ibis|holiday inn express|hampton)\b/;

function stayBudget(i: ItineraryItem): Budget | undefined {
  if (i.category !== 'stay') return;
  const name = norm(`${i.title} ${i.details.notes ?? ''}`);
  if (i.subtype === 'hostel' || i.subtype === 'camping') return 1;
  if (i.subtype === 'rental') return /\bvilla\b/.test(name) ? 3 : 2;
  if (LUXURY.test(name)) return 4;
  if (BASIC.test(name)) return 1;
  if (UPSCALE.test(name)) return 3;
  return 2;
}

/** The trip's budget: the typical (median) stay, nudged up one when it flies business or first. */
function tripBudget(items: ItineraryItem[]): Budget | undefined {
  const stays = items.map(stayBudget).filter((b): b is Budget => !!b).sort();
  if (!stays.length) return;
  let b = stays[Math.floor((stays.length - 1) / 2)];
  const premium = items.some((i) => i.category === 'travel' && /\b(business|first) class\b/.test(norm(`${i.title} ${i.details.notes ?? ''}`)));
  if (premium && b < 4) b = (b + 1) as Budget;
  return b;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Everything the explorer can filter a trip on, worked out from its itinerary. */
export type TripFacts = {
  from?: string;
  fromCountry?: string;
  fromContinent?: Continent;
  /** Keys of where the trip starts and everything that place is in (see geo.ts). */
  fromKeys: string[];
  places: string[];
  /** Keys of every place the trip goes to, minus its home country when it goes abroad. */
  placeKeys: string[];
  countries: string[];
  continents: Continent[];
  days?: number;
  length?: LengthBucket;
  month?: string;
  styles: Style[];
  budget?: Budget;
  stops?: Stops;
  text: string;
};

const ordered = (items: ItineraryItem[]) =>
  [...items].sort((a, b) => `${a.day ?? '9999'}${itemTime(a)}`.localeCompare(`${b.day ?? '9999'}${itemTime(b)}`));

export function tripFacts(trip: Trip, items: ItineraryItem[]): TripFacts {
  const sorted = ordered(items);
  const firstLeg = sorted.find((i) => i.category === 'travel' && i.details.from);
  const from = firstLeg?.details.from?.trim();
  const fromPlace = placeOf(from);
  const fromCountry = fromPlace?.country;

  // Where the trip goes: every destination and location, minus the home city it starts and ends in.
  const places: string[] = [];
  for (const i of sorted) {
    const p = (i.category === 'travel' ? i.details.to : i.details.location)?.trim();
    if (p && p !== from && !places.includes(p)) places.push(p);
  }
  const infos = places.map((p) => placeOf(p) ?? ({ keys: [] } as Partial<Place> & { keys: string[] }));
  // Leave out the home country, unless the whole trip is at home (e.g. Chicago to New York).
  const abroad = infos.some((i) => i.country && i.country !== fromCountry);
  const visited = abroad ? infos.filter((i) => i.country !== fromCountry) : infos;
  const countries = [...new Set(visited.map((i) => i.country).filter((c): c is string => !!c))];
  const continents = [...new Set(visited.map((i) => i.continent).filter((c): c is Continent => !!c))];
  const homeKeys = abroad && fromPlace ? new Set(fromPlace.keys.filter((k) => k.startsWith('n:') || k.startsWith('k:'))) : new Set<string>();
  const placeKeys = [...new Set(infos.flatMap((i) => i.keys))].filter((k) => !homeKeys.has(k) || continents.some((c) => k === `k:${c}`));

  const days = trip.startDate && trip.endDate ? daysBetween(trip.startDate, trip.endDate).length : undefined;
  const length: LengthBucket | undefined = days === undefined ? undefined : days <= 4 ? 'weekend' : days <= 9 ? 'week' : 'long';
  const month = trip.startDate ? MONTHS[Number(trip.startDate.slice(5, 7)) - 1] : undefined;

  const styles = new Set<Style>();
  for (const i of items) {
    if (i.category === 'activity') {
      if (i.subtype === 'hike') styles.add('Outdoors');
      if (i.subtype === 'beach') styles.add('Beach');
      if (i.subtype === 'food') styles.add('Food');
      if (i.subtype === 'museum' || i.subtype === 'tour') styles.add('Culture');
      if (i.subtype === 'nightlife') styles.add('Nightlife');
    }
    if (i.category === 'stay' && i.subtype === 'camping') styles.add('Camping');
    if ((i.category === 'travel' && i.subtype === 'car') || (i.category === 'other' && i.subtype === 'car-rental')) {
      styles.add('Road trip');
    }
  }

  const text = [trip.title, ...places, ...countries, ...continents, ...items.map((i) => i.title)]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  // What the trip is like, from its words: "Honeymoon in Bali" is romantic, "Tokyo with kids" is for families.
  const words = norm([trip.title, ...items.map((i) => `${i.title} ${i.details.notes ?? ''}`)].join(' '));
  for (const [style, re] of STYLE_WORDS) if (re.test(words)) styles.add(style);
  if (items.some((i) => i.category === 'activity' && i.subtype === 'hike')) styles.add('Adventure');
  const title = norm(trip.title);
  for (const [style, re] of TITLE_STYLES) if (re.test(title)) styles.add(style);
  // Two or more train legs: a trip by rail.
  if (items.filter((i) => i.category === 'travel' && i.subtype === 'train').length >= 2) styles.add('Train journey');

  // How many places it goes: count cities (or, for places we don't know, the names typed).
  const stopKeys = new Set(infos.map((i, n) => i.keys.find((k) => k.startsWith('c:')) ?? `x:${norm(places[n])}`));
  const stops: Stops | undefined = !stopKeys.size ? undefined : stopKeys.size === 1 ? 'one' : stopKeys.size <= 3 ? 'few' : 'many';
  const budget = tripBudget(items);
  // A short stay in one city with no beach or outdoors to it; a cheap trip to many places.
  if (stops === 'one' && days !== undefined && days <= 4 && !styles.has('Beach') && !styles.has('Outdoors') && !styles.has('Camping') && !styles.has('Ski')) styles.add('City break');
  if (budget === 1 && stops === 'many') styles.add('Backpacking');

  return { from, fromCountry, fromContinent: fromPlace?.continent, fromKeys: fromPlace?.keys ?? [], places, placeKeys, countries, continents, days, length, month, styles: STYLES.filter((st) => styles.has(st)), budget, stops, text };
}

export type Filters = {
  /** Where the trip goes: a city, country, continent, or anything in the trip ("food", "Bondi"). */
  to: string;
  /** Where the trip starts: a city, airport code, country or continent. */
  from: string;
  /** Plain keyword search: every word must be in the trip's title, places or plan names. */
  q?: string;
  /** Each filter matches any of its picks; an empty list means no filter. */
  length: LengthBucket[];
  month: string[];
  style: Style[];
  budget: Budget[];
  stops: Stops[];
  /** Past, happening now, upcoming (any of the picks). Optional so older saved filters still work. */
  when?: When[];
};

export const EMPTY_FILTERS: Filters = { to: '', from: '', length: [], month: [], style: [], budget: [], stops: [] };

export const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/** Filters worked out once per search, so each trip is a cheap check. */
export type Query = { filters: Filters; from?: Place; fromText: string; to?: Place; toText: string; toWords: string[]; qWords: string[] };

export function compile(filters: Filters): Query {
  const fromText = norm(filters.from);
  const toText = norm(filters.to);
  return {
    filters,
    from: resolvePlace(filters.from),
    fromText,
    to: resolvePlace(filters.to),
    toText,
    toWords: toText.split(/[\s,]+/).filter(Boolean),
    qWords: norm(filters.q ?? '').split(/[\s,]+/).filter(Boolean),
  };
}

/** "SAN", "San Diego", "California", "United States" or "North America" each match a trip leaving San Diego. */
export function matchesFrom(f: TripFacts, q: Pick<Query, 'from' | 'fromText'>): boolean {
  if (!q.fromText) return true;
  if (q.from) return f.fromKeys.includes(q.from.key);
  // Not a place we know: compare the words.
  return [f.from, f.fromCountry, f.fromContinent].some((v) => v && norm(v).startsWith(q.fromText.split(',')[0].trim()));
}

/** A place ("Bavaria", "MUC", "Asia") matches trips that go there; anything else ("food", "Bondi") searches the trip's words. */
function matchesTo(f: TripFacts, q: Query): boolean {
  if (!q.toText) return true;
  const text = norm(f.text);
  if (q.to) return f.placeKeys.includes(q.to.key) || text.includes(norm(q.to.name));
  return q.toWords.every((w) => text.includes(w));
}

export function matches(f: TripFacts, q: Query): boolean {
  const { filters } = q;
  if (!matchesTo(f, q)) return false;
  if (q.qWords.length) {
    const text = norm(f.text);
    if (!q.qWords.every((w) => text.includes(w))) return false;
  }
  if (!matchesFrom(f, q)) return false;
  const any = <T,>(picked: T[], value: T | undefined) => !picked.length || (value !== undefined && picked.includes(value));
  if (!any(filters.length, f.length)) return false;
  if (!any(filters.month, f.month)) return false;
  if (filters.style.length && !filters.style.some((st) => f.styles.includes(st))) return false;
  if (!any(filters.budget, f.budget)) return false;
  if (!any(filters.stops, f.stops)) return false;
  return true;
}

/** The options that actually occur in a set of trips, most common first. */
export function optionsFrom(values: (string | undefined)[]): string[] {
  const counts = new Map<string, number>();
  for (const v of values) if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([v]) => v);
}

export const MONTH_ORDER = MONTHS;
