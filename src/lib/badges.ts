import {
  CELEBRATION_WORDS,
  DESERTS,
  EXPERIENCES,
  FAMILY_WORDS,
  FAMOUS_DRIVES,
  GREAT_RAILWAYS,
  HIGH_CITIES,
  HIGH_SIGHTS,
  HIGH_SPEED,
  LANDLOCKED,
  LEFT_DRIVING,
  LOW_PLACES,
  MEGA_HUBS,
  MONARCHIES,
  NATURAL_WONDERS,
  PARK_NAMES,
  STEAM_TRAINS,
  UNUSUAL_STAYS,
  WORK_WORDS,
} from './badge-data';
import type { GlyphName } from './badge-glyphs';
import { CAPITALS, ICONS, MEGACITIES, WONDERS } from './capitals-data';
import { COUNTRIES, countryByCode, countryByName } from './countries';
import { tripFacts } from './explore';
import { norm, placeOf } from './geo';
import type { Continent } from './places';
import { airportByCode } from './flight-times';
import { hotelBrandOf, subBrandOf } from './hotel-brands';
import { airportCoords, flightsOf, isUnCountry, nightsAway, pastTrips, UN_COUNTRIES, type FlightLegStat } from './travel-stats';
import type { ItineraryItem, Trip, User } from './types';
import './geo-now';

/**
 * Travel badges: things people earn from where they've been, worked out from their trips (no table of
 * awards, so nothing to keep in sync and nothing to run). The same rules as the profile's travel numbers
 * (travel-stats.ts): only trips that have ended count, plus the countries ticked on the profile, and
 * visitors see badges from the trips they can already see.
 *
 * There are 250 badges, each about one thing and each with its own medallion. Most have levels (10
 * countries, then 25, then 50...) from bronze to diamond; a level is not a badge of its own. A level's
 * "earned" date is when the trip that got you there ended; levels reached from profile countries alone have
 * no date.
 *
 * Every badge is worked out from data we really have: plan types (train, drive, lounge...), where plans
 * are (cities, states, airports and their coordinates), dates, who is on a trip, the words in a plan's
 * name for kinds of things to do (src/lib/badge-data.ts), hotel brands from stay names (hotel-brands.ts),
 * plans marked as paid with points or a free night, and a few friends-and-sharing counts from the database
 * (socialOf). Road and rail distances are the straight line
 * between stops plus a fifth for the bends, so they read "about".
 */

export type BadgeGroup = 'countries' | 'flying' | 'ways' | 'road' | 'trips' | 'company' | 'places' | 'experiences' | 'points' | 'collections' | 'community';
export const BADGE_GROUPS: { id: BadgeGroup; title: string; blurb: string }[] = [
  { id: 'countries', title: 'Countries and the globe', blurb: 'How much of the world you’ve seen, and how far out' },
  { id: 'flying', title: 'In the air', blurb: 'Distance, flights, airports, airlines and lounges' },
  { id: 'ways', title: 'Trains, boats and buses', blurb: 'Every other way of getting there' },
  { id: 'road', title: 'Road trips', blurb: 'Drives, distance, state lines and national parks' },
  { id: 'trips', title: 'Trips and timing', blurb: 'How often, how long and when' },
  { id: 'company', title: 'Travel company', blurb: 'Who you go with, or going alone' },
  { id: 'places', title: 'Cities and stays', blurb: 'Where you went once you got there' },
  { id: 'experiences', title: 'Things you’ve done', blurb: 'Castles, dives, shows, slopes and more' },
  { id: 'points', title: 'Points and miles', blurb: 'Award flights and nights on points' },
  { id: 'collections', title: 'Collections', blurb: 'Every country in a region' },
  { id: 'community', title: 'Friends and sharing', blurb: 'Bringing people along, and sharing what you know' },
];

/** Five finishes, from first steps to the rarest. The UI turns them into quiet colours. */
export type Metal = 0 | 1 | 2 | 3 | 4;
export const METAL_NAMES = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond'] as const;

/** A line glyph (badge-glyphs.ts), or `map:` and country codes for a small map of those countries. */
export type BadgeIcon = GlyphName | `map:${string}`;

type Tier = { at: number; name: string; metal?: Metal };
type Unit = 'count' | 'km' | 'm';
type Track = {
  id: string;
  group: BadgeGroup;
  icon: BadgeIcon;
  /** What the track counts, for the page ("Countries visited"). */
  title: string;
  /** How a level is described: "Visit 25 countries". */
  goal: (at: number, km: (km: number) => string) => string;
  tiers: Tier[];
  value: (m: Metrics) => number;
  /** Progress reads as "12 of 25" (default), as a distance, or as a height in metres. */
  unit?: Unit;
};

export type Badge = {
  /** Unique per level: `countries-25`. */
  key: string;
  trackId: string;
  name: string;
  goal: string;
  metal: Metal;
  level: number;
  levels: number;
  icon: BadgeIcon;
  group: BadgeGroup;
  earned: boolean;
  /** When the trip that earned it ended (YYYY-MM-DD); undefined for profile-only or not yet earned. */
  earnedOn?: string;
};

export type BadgeTrack = {
  id: string;
  title: string;
  group: BadgeGroup;
  icon: BadgeIcon;
  value: number;
  unit: Unit;
  badges: Badge[];
  /** The highest level reached, if any. */
  top?: Badge;
  /** The next level to earn, if any. */
  next?: Badge;
  /** The number the next level needs. */
  nextAt?: number;
};

export type BadgeReport = {
  tracks: BadgeTrack[];
  /** Every level earned. */
  earned: Badge[];
  /** Badges (tracks) with at least one level earned, of `total`. */
  badgesEarned: number;
  /** How many badges there are (250); levels don't count as badges of their own. */
  total: number;
  /** Earned levels, most recent first (profile-only ones last). */
  recent: Badge[];
  /** Points from earned levels (rarer finishes are worth more) and the traveller rank they reach. */
  points: number;
  rank: Rank;
};

/**
 * A traveller's level (1 to 50) and the rank it sits in (ten named ranks of five levels each: levels 1 to 5
 * are Newcomer, 46 to 50 Legend). `at` is the points level `level` starts at; `next` is the level after
 * (none at level 50, which is maxed out).
 */
export type Rank = {
  level: number;
  /** The rank, 1 to 10. */
  tier: number;
  /** Which of the rank's five levels this is, 1 to 5. */
  step: number;
  name: string;
  at: number;
  next?: { level: number; name: string; at: number };
};

/** Points per level by finish: bronze 1, silver 2, gold 3, platinum 5, diamond 8. */
const METAL_POINTS = [1, 2, 3, 5, 8];

/**
 * Ten ranks of five levels each, 50 levels in all. A rank starts at `at` points (the same thresholds the
 * 11-rank ladder used, one rank fewer); its five levels are spread evenly up to the next rank. Level 50
 * (2,040 points, about five-sixths of all 250 badges' 2,447) is maxed out. The first levels come quickly.
 */
export const RANKS: { name: string; at: number }[] = [
  { name: 'Newcomer', at: 0 },
  { name: 'Stroller', at: 10 },
  { name: 'Rover', at: 50 },
  { name: 'Pathfinder', at: 120 },
  { name: 'Trailblazer', at: 225 },
  { name: 'Navigator', at: 360 },
  { name: 'Jet-setter', at: 535 },
  { name: 'Nomad', at: 780 },
  { name: 'Odyssey', at: 1110 },
  { name: 'Legend', at: 1560 },
];
/** Where the five levels of Legend would end, to space them out. */
const RANKS_END = 2160;
export const LEVELS_PER_RANK = 5;
export const MAX_LEVEL = RANKS.length * LEVELS_PER_RANK;

/** Every level's starting points: LEVELS[0] is level 1. Rounded to 5 above 50 points. */
export const LEVELS: { level: number; tier: number; step: number; name: string; at: number }[] = RANKS.flatMap((r, i) => {
  const end = RANKS[i + 1]?.at ?? RANKS_END;
  return Array.from({ length: LEVELS_PER_RANK }, (_, j) => {
    const raw = r.at + ((end - r.at) * j) / LEVELS_PER_RANK;
    return { level: i * LEVELS_PER_RANK + j + 1, tier: i + 1, step: j + 1, name: r.name, at: raw > 50 ? Math.round(raw / 5) * 5 : Math.round(raw) };
  });
});

export function rankFor(points: number): Rank {
  let i = 0;
  while (i + 1 < LEVELS.length && points >= LEVELS[i + 1].at) i++;
  const l = LEVELS[i];
  const n = LEVELS[i + 1];
  return { level: l.level, tier: l.tier, step: l.step, name: l.name, at: l.at, next: n ? { level: n.level, name: n.name, at: n.at } : undefined };
}

/** The levels of one rank (1 to 10): from level, to level, and the points it starts at. */
export const rankSpan = (tier: number) => ({
  from: (tier - 1) * LEVELS_PER_RANK + 1,
  to: tier * LEVELS_PER_RANK,
  at: RANKS[tier - 1].at,
});

/** How far through the current rank's five levels, 0 to 1 (1 at level 50). */
export function rankBandProgress(r: Rank, points: number): number {
  if (!r.next) return 1;
  const start = RANKS[r.tier - 1].at;
  const end = RANKS[r.tier]?.at ?? RANKS_END;
  return Math.max(0, Math.min(1, (points - start) / (end - start)));
}

/** How far to the next rank, 0 to 1. */
export const rankProgress = (r: Rank, points: number) => (r.next ? Math.min(1, (points - r.at) / (r.next.at - r.at)) : 1);

// ---------------------------------------------------------------------------------------------------------
// What each trip adds, worked out once, then added up trip by trip so every level knows when it was reached.

type TripStat = {
  start: string;
  end: string;
  year: string;
  countries: string[];
  continents: string[];
  cities: string[];
  /** States and provinces (r:US-CA) of the trip's places. */
  regions: string[];
  places: string[];
  legs: FlightLegStat[];
  /** Coordinates of everywhere the trip went (airports flown through and the cities' airports). */
  points: [number, number][];
  nights: number;
  months: number[];
  people: number;
  /** Everyone else on the trip who was going. */
  companions: string[];
  /** The traveller made the trip (rather than joining someone else's). */
  owned: boolean;
  newYear: boolean;
  christmas: boolean;
  leapDay: boolean;
  /** Solstices and equinoxes the trip spans (0 March, 1 June, 2 September, 3 December). */
  turns: number[];
  /** Travel and activity plans by kind: train legs, ferries, hikes, hotels... */
  kinds: Record<string, number>;
  cruise: boolean;
  roadTrip: boolean;
  carFree: boolean;
  redEyes: number;
  sleepers: number;
  lounges: number;
  connections: number;
  driveKm: number;
  driveDays: number;
  trainKm: number;
  stateLines: number;
  borderDrives: number;
  borderTrains: number;
  abroad: boolean;
  islands: string[];
  /** Days between making the trip and leaving. */
  leadDays: number;
  /** Wonders and famous sights found in the trip's plans, by name. */
  sights: string[];
  deserts: string[];
  parks: string[];
  /** Highest point reached, in metres (high cities and peaks). */
  altitude: number;
  family: boolean;
  /** Plans matched to each kind of thing to do (EXPERIENCES), by place. */
  experiences: Record<string, string[]>;
  /** Flights marked as paid with miles, nights paid with points or a free night certificate, and the points used. */
  awardFlights: number;
  pointsNights: number;
  freeNights: number;
  pointsSpent: number;
  /** Hotels: the brands stayed with (sub-brand, else the group), nights at luxury brands, and each stay by place. */
  hotelBrands: string[];
  luxuryNights: number;
  stays: string[];
  /** Stays at resorts and at "collection" brands (Autograph, Curio...), and kinds of unusual stay, by place or kind. */
  resorts: string[];
  collection: string[];
  unusual: string[];
  /** UTC offsets of the airports the trip went through, and the biggest clock change on one flight (hours). */
  zones: string[];
  jetLag: number;
  lowPlace: boolean;
  naturalWonders: string[];
  railways: string[];
  highSpeed: number;
  steam: number;
  borderBoats: number;
  famousDrives: string[];
  /** Countries driven in where they drive on the left. */
  leftCountries: string[];
  holidays: string[];
  /** Left in winter (December to February) for the tropics or the south. */
  winterSun: boolean;
  /** Every night of the trip has a stay. */
  allNights: boolean;
  celebration: boolean;
  work: boolean;
  domestic: boolean;
};

const MI = 1.609344;
/** Roads and rails bend: straight-line distance plus a fifth. */
const BENDS = 1.2;

/** City keys (as placeOf gives them: c:CC:name) for capitals and megacities. */
const cityKeys = (list: string) => new Set(list.split(',').map((e) => `c:${e.slice(0, 2)}:${norm(e.slice(3))}`));
const CAPITAL_KEYS = cityKeys(CAPITALS);
const MEGACITY_KEYS = cityKeys(MEGACITIES);
const HIGH_CITY_M = new Map(HIGH_CITIES.map(([e, m]) => [`c:${e.slice(0, 2)}:${norm(e.slice(3))}`, m]));
/** City-states: visiting the country is visiting the capital. */
const CITY_STATES = ['SG', 'MC', 'SM', 'VA', 'LU', 'DJ', 'KW'];
const PARK_RE = new RegExp(`\\b(${PARK_NAMES.split(',').join('|')})\\b`);

/** Sovereign island nations (UN members on islands, including shared islands like Ireland or Haiti). */
const ISLANDS = new Set(
  'AG BS BB BH CV KM CU CY DM DO FJ GD HT IS ID IE JP JM KI MG MV MT MH MU FM NR NZ PW PG PH KN LC VC WS ST SC SG SB LK TO TT TV VU GB TL'.split(' '),
);
const parse = (d: string) => Date.parse(`${d}T00:00:00Z`);
const toRad = (d: number) => (d * Math.PI) / 180;
/** Great-circle kilometres. */
function gc(p: [number, number], q: [number, number]): number {
  const h = Math.sin(toRad(q[0] - p[0]) / 2) ** 2 + Math.cos(toRad(p[0])) * Math.cos(toRad(q[0])) * Math.sin(toRad(q[1] - p[1]) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(Math.min(1, h)));
}
/** Where a typed place is: the coordinates of its (or its city's) airport. */
function coordsOf(text: string | undefined): [number, number] | null {
  const place = placeOf(text);
  if (!place) return null;
  for (const k of place.keys) if (k.startsWith('a:')) {
    const c = airportCoords(k.slice(2));
    if (c) return c;
  }
  return null;
}
const regionOf = (text: string | undefined) => placeOf(text)?.keys.find((k) => k.startsWith('r:'));
const countryOf = (text: string | undefined) => placeOf(text)?.keys.find((k) => k.startsWith('n:'));

/** What a plan is called and where it is, lower case, for matching words. */
const planText = (i: ItineraryItem) => `${i.title} ${i.details.placeName ?? ''}`.toLowerCase();
/** A stay's hotel name: the place it's at, else the plan's title. */
const stayName = (i: ItineraryItem) => (i.details.placeName || i.title).trim();
/** One key per real place, so two plans at the same place count once. */
const planKey = (i: ItineraryItem) => i.details.googlePlaceId ?? (i.details.placeName ?? i.title).trim().toLowerCase();

/** Wonders and icons named in a trip's plans (the title, the place, or where it is). */
function sightsIn(text: string): string[] {
  return [...WONDERS, ...ICONS].filter((w) => w.match.test(text)).map((w) => w.name);
}

/** National parks named in plans: "Zion", or anything called "... National Park". */
function parksIn(items: ItineraryItem[]): string[] {
  const out = new Set<string>();
  for (const i of items) {
    const text = norm(planText(i));
    const named = text.match(/([a-z' -]{3,40}?) national park/);
    if (named) out.add(named[1].trim().split(' ').slice(-3).join(' '));
    else {
      const known = text.match(PARK_RE);
      if (known) out.add(known[1].replace(/ national$/, ''));
    }
  }
  return [...out];
}

/** The trip spans this month-day in any of its years. */
function spans(start: string, end: string, md: string): boolean {
  return [...new Set([start.slice(0, 4), end.slice(0, 4)])].some((y) => `${y}-${md}` >= start && `${y}-${md}` <= end);
}
const TURNS = ['03-20', '06-21', '09-22', '12-21'];

/** Holidays a trip can be away on (Christmas and New Year have badges of their own). */
const HOLIDAYS: { name: string; on: (year: number) => string }[] = [
  { name: 'Valentine’s Day', on: () => '02-14' },
  { name: 'St Patrick’s Day', on: () => '03-17' },
  { name: 'Fourth of July', on: () => '07-04' },
  { name: 'Halloween', on: () => '10-31' },
  // The fourth Thursday of November.
  { name: 'Thanksgiving', on: (y) => `11-${String(22 + ((11 - new Date(Date.UTC(y, 10, 1)).getUTCDay()) % 7)).padStart(2, '0')}` },
];
function holidaysIn(start: string, end: string): string[] {
  const years = [...new Set([start.slice(0, 4), end.slice(0, 4)])].map(Number);
  return HOLIDAYS.filter((h) => years.some((y) => `${y}-${h.on(y)}` >= start && `${y}-${h.on(y)}` <= end)).map((h) => h.name);
}

/** A time zone's offset from UTC on a day, as text ("+9", "-3.5"), or null when the browser can't tell. */
const zoneCache = new Map<string, string | null>();
function utcOffset(tz: string | undefined, day: string): string | null {
  if (!tz) return null;
  const key = `${tz}|${day.slice(0, 7)}`;
  if (zoneCache.has(key)) return zoneCache.get(key)!;
  let out: string | null = null;
  try {
    const part = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'longOffset' })
      .formatToParts(new Date(`${day.slice(0, 7)}-15T12:00:00Z`))
      .find((p) => p.type === 'timeZoneName')?.value;
    const m = part?.match(/GMT([+-])(\d{2}):(\d{2})/);
    out = m ? `${m[1] === '-' ? '-' : '+'}${Number(m[2]) + Number(m[3]) / 60}` : part === 'GMT' ? '+0' : null;
  } catch {
    out = null;
  }
  zoneCache.set(key, out);
  return out;
}
const MEGA_HUB_SET = new Set(MEGA_HUBS.split(' '));
const LEFT_SET = new Set(LEFT_DRIVING.split(' '));

function tripStat(t: Trip, items: ItineraryItem[], home: string | undefined, me: string): TripStat {
  const facts = tripFacts(t, items);
  const countries = [...new Set(facts.countries.map((n) => countryByName(n)?.code).filter((c): c is string => !!c))];
  const cities: string[] = [];
  const regions = new Set<string>();
  const points: [number, number][] = [];
  for (const text of facts.places) {
    const place = placeOf(text);
    if (!place) continue;
    if (place.kind === 'city' && !cities.includes(place.key)) cities.push(place.key);
    for (const k of place.keys) if (k.startsWith('r:')) regions.add(k);
    const at = place.keys.filter((k) => k.startsWith('a:')).map((k) => airportCoords(k.slice(2))).find((c) => !!c);
    if (at) points.push(at);
  }
  const legs = flightsOf(items);
  for (const l of legs) for (const c of [airportCoords(l.from), airportCoords(l.to)]) if (c) points.push(c);
  // Plans that happened: on a day, not a loose idea.
  const done = items.filter((i) => i.day && !i.details.idea);
  const places = done.filter((i) => i.category === 'activity' || i.category === 'stay').map(planKey);
  const kinds: Record<string, number> = {};
  for (const i of done) kinds[`${i.category}:${i.subtype}`] = (kinds[`${i.category}:${i.subtype}`] ?? 0) + 1;
  // Members who said no don't count; older trips without RSVPs count everyone.
  const everyone = t.members ? t.members.filter((m) => m.rsvp !== 'no' && m.rsvp !== 'invited').map((m) => m.userId) : [...(t.memberIds ?? [])];
  const people = [t.ownerId, ...everyone];
  const companions = people.filter((p) => p !== me);
  const start = t.startDate!;
  const end = t.endDate ?? start;
  const months = new Set<number>();
  for (let d = parse(start); d <= parse(end) && months.size < 12; d += 86_400_000 * 7) months.add(new Date(d).getUTCMonth());
  months.add(Number(end.slice(5, 7)) - 1);

  // Ground travel: distances, days on the road, lines and borders crossed.
  const ground = (sub: string) => done.filter((i) => i.category === 'travel' && i.subtype === sub);
  const legKm = (i: ItineraryItem) => {
    const a = coordsOf(i.details.from);
    const b = coordsOf(i.details.to);
    return a && b ? gc(a, b) * BENDS : 0;
  };
  const crosses = (i: ItineraryItem, of: (s?: string) => string | undefined) => {
    const a = of(i.details.from);
    const b = of(i.details.to);
    return !!a && !!b && a !== b;
  };
  const drives = ground('car');
  const trains = ground('train');
  const rental = (kinds['other:car-rental'] ?? 0) >= 1;
  const roadTrip = drives.length >= 2 || rental;
  const flights = kinds['travel:flight'] ?? 0;
  const transit = (kinds['travel:train'] ?? 0) + (kinds['travel:bus'] ?? 0) + (kinds['travel:ferry'] ?? 0);

  const actText = done.filter((i) => i.category === 'activity' || i.category === 'other').map((i) => ({ i, text: planText(i) }));
  const allText = done.filter((i) => i.category !== 'travel').map((i) => `${planText(i)} ${(i.details.location ?? '').toLowerCase()}`).join(' | ');
  const experiences: Record<string, string[]> = {};
  for (const e of EXPERIENCES) {
    const hits = actText.filter(({ text }) => e.match.test(text) && !(e.not && e.not.test(text))).map(({ i }) => planKey(i));
    if (hits.length) experiences[e.id] = [...new Set(hits)];
  }
  // Points and miles: the traveller's own plans (everyone's, or theirs on a split group plan) marked as paid that way.
  const mine = done.filter((i) => !i.details.who?.length || i.details.who.includes(me));
  const nightsOf = (i: ItineraryItem) => (i.details.endDay && i.day ? Math.max(1, Math.round((parse(i.details.endDay) - parse(i.day)) / 86_400_000)) : 1);
  const paid = (how: 'points' | 'free-night', cat: string) => mine.filter((i) => i.details.paidWith === how && i.category === cat);
  const stayPlans = done.filter((i) => i.category === 'stay');
  const brandOf = (i: ItineraryItem) => {
    const name = stayName(i);
    const group = hotelBrandOf(name);
    return group ? { group, sub: subBrandOf(name, group) } : null;
  };
  const branded = stayPlans.map((i) => ({ i, b: brandOf(i) })).filter((x) => !!x.b);
  // Every night of the trip covered by a stay (check-in on or before it, check-out after it).
  let allNights = false;
  if (end > start) {
    allNights = true;
    for (let d = parse(start); d < parse(end); d += 86_400_000) {
      const day = new Date(d).toISOString().slice(0, 10);
      if (!stayPlans.some((i) => i.day! <= day && (i.details.endDay ?? i.day!) > day)) {
        allNights = false;
        break;
      }
    }
  }
  // Clocks: the UTC offset of every airport the trip flew through or stayed near.
  const codes = new Set<string>();
  for (const l of legs) for (const c of [l.from, l.to]) if (c) codes.add(c);
  for (const text of facts.places) for (const k of placeOf(text)?.keys ?? []) if (k.startsWith('a:')) codes.add(k.slice(2));
  const zoneOf = (code: string | undefined, day?: string) => (code ? utcOffset(airportByCode(code)?.tz, day ?? start) : null);
  const zones = [...new Set([...codes].map((c) => zoneOf(c)).filter((z): z is string => !!z))];
  const jetLag = Math.max(
    0,
    ...legs.map((l) => {
      const a = zoneOf(l.from, l.day);
      const b = zoneOf(l.to, l.day);
      if (!a || !b) return 0;
      // The body clock's shift: 17 hours ahead feels like 7 behind.
      const d = Math.abs(Number(a) - Number(b));
      return d > 12 ? 24 - d : d;
    }),
  );
  const everyText = [t.title, ...done.map((i) => `${planText(i)} ${(i.details.location ?? '').toLowerCase()}`)].join(' | ').toLowerCase();
  const trainText = trains.map(planText);
  const countryCode = (text?: string) => countryOf(text)?.slice(2);
  const leftCountries = new Set<string>();
  for (const i of drives) for (const c of [countryCode(i.details.from), countryCode(i.details.to)]) if (c && LEFT_SET.has(c)) leftCountries.add(c);
  for (const i of done.filter((x) => x.subtype === 'car-rental')) {
    const c = countryCode(i.details.location);
    if (c && LEFT_SET.has(c)) leftCountries.add(c);
  }
  const sunMonth = ['12', '01', '02'].includes(start.slice(5, 7));
  const altitude = Math.max(
    0,
    ...cities.map((c) => HIGH_CITY_M.get(c) ?? 0),
    ...HIGH_SIGHTS.filter((s) => s.match.test(allText)).map((s) => s.m),
  );
  return {
    start,
    end,
    year: start.slice(0, 4),
    countries,
    continents: [...new Set(countries.map((c) => countryByCode(c)?.continent).filter((c): c is Continent => !!c))],
    cities,
    regions: [...regions],
    places: [...new Set(places)],
    legs,
    points,
    nights: Math.max(0, Math.round((parse(end) - parse(start)) / 86_400_000)),
    months: [...months],
    people: people.length,
    companions,
    owned: t.ownerId === me,
    newYear: start.slice(0, 4) !== end.slice(0, 4),
    christmas: spans(start, end, '12-25'),
    leapDay: [...new Set([start.slice(0, 4), end.slice(0, 4)])].some((y) => Number(y) % 4 === 0 && `${y}-02-29` >= start && `${y}-02-29` <= end),
    turns: TURNS.map((md, k) => (spans(start, end, md) ? k : -1)).filter((k) => k >= 0),
    kinds,
    cruise: items.some((i) => /\bcruise/i.test(`${i.title} ${i.details.placeName ?? ''}`) && (i.category === 'travel' || i.category === 'stay')),
    roadTrip,
    carFree: transit > 0 && !flights && !drives.length && !rental,
    redEyes: done.filter((i) => i.category === 'travel' && i.subtype === 'flight' && i.time && (i.time >= '21:00' || i.time < '03:00') && i.details.endDay && i.details.endDay > i.day!).length,
    sleepers: trains.filter((i) => i.details.endDay && i.details.endDay > i.day!).length,
    lounges: done.filter((i) => (i.category === 'other' && i.subtype === 'lounge') || i.details.loungeId).length,
    connections: done.reduce((s, i) => s + (i.category === 'travel' && i.subtype === 'flight' && i.details.legs && i.details.legs.length > 1 ? i.details.legs.length - 1 : 0), 0),
    driveKm: drives.reduce((s, i) => s + legKm(i), 0),
    driveDays: new Set(drives.map((i) => i.day)).size,
    trainKm: trains.reduce((s, i) => s + legKm(i), 0),
    stateLines: drives.filter((i) => crosses(i, regionOf)).length,
    borderDrives: drives.filter((i) => crosses(i, countryOf)).length,
    borderTrains: trains.filter((i) => crosses(i, countryOf)).length,
    abroad: !!home && countries.some((c) => c !== home),
    islands: countries.filter((c) => ISLANDS.has(c)),
    sights: sightsIn(allText),
    deserts: DESERTS.filter((d) => d.match.test(allText)).map((d) => d.name),
    parks: roadTrip ? parksIn(done.filter((i) => i.category !== 'travel')) : [],
    altitude,
    family: FAMILY_WORDS.test(norm([t.title, ...done.map((i) => i.title)].join(' '))),
    experiences,
    leadDays: Math.round((parse(start) - Date.parse(t.createdAt.slice(0, 10) + 'T00:00:00Z')) / 86_400_000),
    awardFlights: paid('points', 'travel').filter((i) => i.subtype === 'flight').length,
    pointsNights: paid('points', 'stay').reduce((x, i) => x + nightsOf(i), 0),
    freeNights: paid('free-night', 'stay').reduce((x, i) => x + nightsOf(i), 0),
    pointsSpent: mine.reduce((x, i) => x + (i.details.paidWith === 'points' ? Math.max(0, i.details.pointsUsed ?? 0) : 0), 0),
    resorts: [...new Set(stayPlans.filter((i) => /\bresorts?\b/i.test(stayName(i)) || brandOf(i)?.sub?.kind === 'Resorts').map(planKey))],
    collection: [...new Set(branded.filter(({ b }) => b!.sub?.kind === 'Collection').map(({ i }) => planKey(i)))],
    unusual: UNUSUAL_STAYS.filter((u) => stayPlans.some((i) => u.match.test(stayName(i).toLowerCase()))).map((u) => u.name),
    zones,
    jetLag,
    lowPlace: LOW_PLACES.test(everyText),
    naturalWonders: NATURAL_WONDERS.filter((w) => w.match.test(everyText)).map((w) => w.name),
    railways: GREAT_RAILWAYS.filter((r) => trainText.some((x) => r.match.test(x)) || r.match.test(everyText)).map((r) => r.name),
    highSpeed: trainText.filter((x) => HIGH_SPEED.test(x)).length,
    steam: done.filter((i) => (i.category === 'travel' || i.category === 'activity') && STEAM_TRAINS.test(planText(i))).length,
    borderBoats: ground('ferry').filter((i) => crosses(i, countryOf)).length,
    famousDrives: roadTrip || drives.length ? FAMOUS_DRIVES.filter((r) => r.match.test(everyText)).map((r) => r.name) : [],
    leftCountries: [...leftCountries],
    holidays: holidaysIn(start, end),
    winterSun: sunMonth && points.some((p) => p[0] < 23.44),
    allNights,
    celebration: CELEBRATION_WORDS.test(norm([t.title, ...done.map((i) => i.title)].join(' '))),
    work: WORK_WORDS.test(norm([t.title, ...done.map((i) => i.title)].join(' '))),
    domestic: !!home && countries.length > 0 && countries.every((c) => c === home),
    hotelBrands: [...new Set(branded.map(({ b }) => (b!.sub ? `${b!.group.id}/${b!.sub.slug}` : b!.group.id)))],
    luxuryNights: branded.filter(({ b }) => b!.sub?.kind === 'Luxury').reduce((x, { i }) => x + nightsOf(i), 0),
    stays: [...new Set(stayPlans.map(planKey))],
  };
}

type Metrics = {
  countries: Set<string>;
  un: number;
  continents: Set<Continent>;
  byContinent: Map<Continent, number>;
  km: number;
  flights: number;
  airports: number;
  airlines: number;
  longestFlightKm: number;
  routeRepeat: number;
  equator: number;
  dateLine: number;
  shortHops: number;
  flightsOneTrip: number;
  connections: number;
  lounges: number;
  roundTheWorldTrip: number;
  furthest: number;
  altitude: number;
  deserts: number;
  trips: number;
  nights: number;
  longestTrip: number;
  tripsInYear: number;
  years: number;
  months: number;
  weekends: number;
  dayTrips: number;
  backToBack: number;
  turns: number;
  newYear: number;
  christmas: number;
  leapDay: number;
  countriesOneTrip: number;
  continentsOneTrip: number;
  countriesOneYear: number;
  cities: number;
  citiesOneTrip: number;
  favouriteCity: number;
  usStates: number;
  places: number;
  hemispheres: number;
  north: number;
  south: number;
  tropics: number;
  islands: number;
  kind: (k: string) => number;
  modes: number;
  modesOneTrip: number;
  cruises: number;
  roadTrips: number;
  carFree: number;
  redEyes: number;
  sleepers: number;
  driveKm: number;
  longestDriveKm: number;
  driveDays: number;
  trainKm: number;
  stateLines: number;
  borderDrives: number;
  borderTrains: number;
  parks: number;
  abroad: number;
  streak: number;
  planAhead: number;
  lastMinute: number;
  biggestGroup: number;
  buddies: number;
  solo: number;
  couples: number;
  joined: number;
  family: number;
  sameFriend: number;
  capitals: number;
  megacities: number;
  wonders: number;
  icons: number;
  experience: (id: string) => number;
  awardFlights: number;
  pointsNights: number;
  freeNights: number;
  pointsSpent: number;
  hotelBrands: number;
  luxuryNights: number;
  hotelHopper: number;
  sameHotel: number;
  resorts: number;
  collection: number;
  unusual: number;
  landlocked: number;
  monarchies: number;
  letters: number;
  zones: number;
  jetLag: number;
  lowPlace: number;
  canada: number;
  australia: number;
  newCountryYears: number;
  domestic: number;
  naturalWonders: number;
  dreams: number;
  alliances: number;
  megaHubs: number;
  dawn: number;
  flightsOneYear: number;
  railways: number;
  highSpeed: number;
  steam: number;
  borderBoats: number;
  famousDrives: number;
  leftCountries: number;
  holidays: number;
  winterSun: number;
  allNights: number;
  celebrations: number;
  work: number;
  profileDone: number;
  social: Social;
};

/** What a traveller says about themselves that a few badges read: dream places, and a filled-in profile. */
type About = { dreams: string[]; profileDone: boolean; homeNorth: boolean };
const NO_ABOUT: About = { dreams: [], profileDone: false, homeNorth: true };

/**
 * Friends and sharing numbers (not tied to trips having ended). Most come from the trips and lists the
 * viewer can already see; `SocialCounts` are the few that need other people's rows (social-badges SQL).
 */
export type Social = {
  /** Different people who said they're going (or maybe) on trips you made. */
  hosted: number;
  /** Travel friends. */
  crew: number;
  /** Likes and copies of your public trips, plus saves and trip adds of your public lists and sample days. */
  inspiration: number;
  /** Your votes on places and neighbourhoods in your home city. */
  homeVotes: number;
  /** Group polls settled on trips you made, plus trips where the group filled in when they can go. */
  decided: number;
  /** Journal notes you wrote and showed on a trip. */
  stories: number;
  /** 👍/👎 on plans in other people's trips, messages in trip chats, places and things you saved. */
  votesCast: number;
  chat: number;
  saved: number;
  /** Files added to plans, booking emails read into trips, trip to-dos ticked off, place photos accepted. */
  files: number;
  imports: number;
  todos: number;
  photos: number;
  lists: number;
  listPlaces: number;
  publicTrips: number;
  copied: number;
  helped: number;
  mostPlans: number;
};
const NO_SOCIAL: Social = { hosted: 0, crew: 0, inspiration: 0, homeVotes: 0, decided: 0, stories: 0, votesCast: 0, chat: 0, saved: 0, files: 0, imports: 0, todos: 0, photos: 0, lists: 0, listPlaces: 0, publicTrips: 0, copied: 0, helped: 0, mostPlans: 0 };

/** What social_badge_counts() returns (supabase/migrations/20270103100000_social_badges.sql). */
export type SocialCounts = {
  crew: number;
  saves: number;
  homeVotes: number;
  grids: number;
  stories: number;
  votesCast: number;
  chat: number;
  saved: number;
  files: number;
  imports: number;
  todos: number;
  photos: number;
};

/**
 * Friends and sharing numbers from someone's trips and public lists, plus `counts` from the database
 * (missing until social-badges.sql has run: those badges then just show no progress). `items` are the plans
 * of the trips passed (the ones the viewer may see).
 */
export function socialOf(
  userId: string,
  trips: Trip[],
  counts: SocialCounts | null | undefined,
  lists: { ownerId: string; visibility: string; items?: unknown[] }[],
  items: ItineraryItem[] = [],
): Social {
  const made = trips.filter((t) => t.ownerId === userId);
  const own = made.filter((t) => t.visibility === 'public');
  const owners = new Map(trips.map((t) => [t.id, t.ownerId]));
  const perTrip = new Map<string, number>();
  for (const i of items) if (owners.get(i.tripId) === userId && !i.details.idea) perTrip.set(i.tripId, (perTrip.get(i.tripId) ?? 0) + 1);
  const publicLists = lists.filter((l) => l.ownerId === userId && l.visibility === 'public');
  // Everyone who said yes (or maybe) to one of your trips, counted once however many trips they came on.
  const guests = new Set<string>();
  for (const t of made) for (const m of t.members ?? []) if (m.userId !== userId && (m.rsvp === 'going' || m.rsvp === 'maybe')) guests.add(m.userId);
  // Polls settled: option sets with a pick, on your trips with at least one other person going.
  const group = new Set(made.filter((t) => (t.members ?? []).some((m) => m.userId !== userId && m.rsvp === 'going')).map((t) => t.id));
  const picks = new Set(items.filter((i) => group.has(i.tripId) && i.details.choice && i.details.picked).map((i) => `${i.tripId}|${i.details.choice}`));
  return {
    hosted: guests.size,
    crew: counts?.crew ?? 0,
    inspiration: own.reduce((s, t) => s + (t.likes ?? 0) + (t.copies ?? 0), 0) + (counts?.saves ?? 0),
    homeVotes: counts?.homeVotes ?? 0,
    decided: picks.size + (counts?.grids ?? 0),
    stories: counts?.stories ?? 0,
    votesCast: counts?.votesCast ?? 0,
    chat: counts?.chat ?? 0,
    saved: counts?.saved ?? 0,
    files: counts?.files ?? 0,
    imports: counts?.imports ?? 0,
    todos: counts?.todos ?? 0,
    photos: counts?.photos ?? 0,
    lists: publicLists.length,
    listPlaces: publicLists.reduce((s, l) => s + (l.items?.length ?? 0), 0),
    publicTrips: own.length,
    copied: made.filter((t) => t.copiedFromId).length,
    helped: items.filter((i) => i.createdBy === userId && owners.has(i.tripId) && owners.get(i.tripId) !== userId).length,
    mostPlans: Math.max(0, ...perTrip.values()),
  };
}

/** The ways of getting around counted for "Every way there". */
const MODES = ['travel:flight', 'travel:train', 'travel:bus', 'travel:car', 'travel:ferry', 'activity:hike'];

function metrics(profileCountries: string[], stats: TripStat[], trips: Trip[], social: Social, home: [number, number] | null, about: About = NO_ABOUT): Metrics {
  const countries = new Set(profileCountries);
  for (const s of stats) for (const c of s.countries) countries.add(c);
  const continents = new Set<Continent>();
  const byContinent = new Map<Continent, number>();
  for (const c of countries) {
    const info = countryByCode(c);
    if (!info) continue;
    continents.add(info.continent);
    if (isUnCountry(c)) byContinent.set(info.continent, (byContinent.get(info.continent) ?? 0) + 1);
  }
  const legs = stats.flatMap((s) => s.legs);
  const routes = new Map<string, number>();
  let equator = 0;
  let dateLine = 0;
  for (const l of legs) {
    if (!l.from || !l.to) continue;
    const key = [l.from, l.to].sort().join('-');
    routes.set(key, (routes.get(key) ?? 0) + 1);
    const a = airportCoords(l.from);
    const b = airportCoords(l.to);
    if (!a || !b) continue;
    if (Math.sign(a[0]) !== Math.sign(b[0])) equator++;
    // The short way round crosses 180° when the two longitudes are more than half the world apart.
    if (Math.abs(a[1] - b[1]) > 180) dateLine = 1;
  }
  const points = stats.flatMap((s) => s.points);
  // Hemisphere quarters visited: north-east, north-west, south-east, south-west.
  const quarters = new Set(points.map((p) => `${p[0] >= 0 ? 'N' : 'S'}${p[1] >= 0 ? 'E' : 'W'}`));
  const perYear = new Map<string, TripStat[]>();
  for (const s of stats) perYear.set(s.year, [...(perYear.get(s.year) ?? []), s]);
  const yearCountries = [...perYear.values()].map((ss) => new Set(ss.flatMap((s) => s.countries)).size);
  const byStart = [...stats].sort((a, b) => a.start.localeCompare(b.start));
  let backToBack = 0;
  for (let k = 1; k < byStart.length; k++) {
    const gap = (parse(byStart[k].start) - parse(byStart[k - 1].end)) / 86_400_000;
    if (gap >= 0 && gap <= 3) backToBack++;
  }
  const max = (f: (s: TripStat) => number) => Math.max(0, ...stats.map(f));
  const count = (f: (s: TripStat) => boolean) => stats.filter(f).length;
  const sum = (f: (s: TripStat) => number) => stats.reduce((x, s) => x + f(s), 0);
  const distinct = (f: (s: TripStat) => string[]) => new Set(stats.flatMap(f)).size;
  const south = Math.max(0, ...points.map((p) => -p[0]));
  return {
    countries,
    un: [...countries].filter(isUnCountry).length,
    continents,
    byContinent,
    km: legs.reduce((s, l) => s + (l.km ?? 0), 0),
    flights: legs.length,
    airports: new Set(legs.flatMap((l) => [l.from, l.to]).filter(Boolean)).size,
    airlines: new Set(legs.map((l) => l.airline).filter(Boolean)).size,
    longestFlightKm: Math.max(0, ...legs.map((l) => l.km ?? 0)),
    routeRepeat: Math.max(0, ...routes.values()),
    equator,
    dateLine,
    shortHops: legs.filter((l) => l.km !== null && l.km < 400).length,
    flightsOneTrip: max((s) => s.legs.length),
    connections: sum((s) => s.connections),
    lounges: sum((s) => s.lounges),
    roundTheWorldTrip: stats.some((s) => s.legs.reduce((x, l) => x + (l.km ?? 0), 0) >= 40_075) ? 1 : 0,
    furthest: home ? Math.max(0, ...points.map((p) => gc(home, p))) : 0,
    altitude: max((s) => s.altitude),
    deserts: distinct((s) => s.deserts),
    trips: stats.length,
    nights: nightsAway(trips),
    longestTrip: max((s) => s.nights),
    tripsInYear: Math.max(0, ...[...perYear.values()].map((ss) => ss.length)),
    years: perYear.size,
    months: new Set(stats.flatMap((s) => s.months)).size,
    weekends: count((s) => s.nights >= 1 && s.nights <= 3),
    dayTrips: count((s) => s.nights === 0),
    backToBack,
    turns: new Set(stats.flatMap((s) => s.turns)).size,
    newYear: count((s) => s.newYear),
    christmas: count((s) => s.christmas),
    leapDay: stats.some((s) => s.leapDay) ? 1 : 0,
    countriesOneTrip: max((s) => s.countries.length),
    continentsOneTrip: max((s) => s.continents.length),
    countriesOneYear: Math.max(0, ...yearCountries),
    cities: distinct((s) => s.cities),
    citiesOneTrip: max((s) => s.cities.length),
    favouriteCity: Math.max(0, ...countBy(stats.flatMap((s) => s.cities)).values()),
    usStates: distinct((s) => s.regions.filter((r) => r.startsWith('r:US-') && r !== 'r:US-DC')),
    places: distinct((s) => s.places),
    hemispheres: quarters.size,
    north: Math.max(0, ...points.map((p) => p[0])),
    // Antarctica counts as 60° south even when the trip's places have no airport to measure.
    south: continents.has('Antarctica') ? Math.max(south, 60) : south,
    tropics: points.some((p) => Math.abs(p[0]) <= 23.44) ? 1 : 0,
    islands: new Set([...countries].filter((c) => ISLANDS.has(c))).size,
    kind: (k) => sum((s) => s.kinds[k] ?? 0),
    modes: MODES.filter((k) => stats.some((s) => s.kinds[k])).length,
    modesOneTrip: max((s) => MODES.filter((k) => s.kinds[k]).length),
    cruises: count((s) => s.cruise),
    roadTrips: count((s) => s.roadTrip),
    carFree: count((s) => s.carFree),
    redEyes: sum((s) => s.redEyes),
    sleepers: sum((s) => s.sleepers),
    driveKm: sum((s) => s.driveKm),
    longestDriveKm: max((s) => s.driveKm),
    driveDays: max((s) => s.driveDays),
    trainKm: sum((s) => s.trainKm),
    stateLines: sum((s) => s.stateLines),
    borderDrives: sum((s) => s.borderDrives),
    borderTrains: sum((s) => s.borderTrains),
    parks: distinct((s) => s.parks),
    abroad: count((s) => s.abroad),
    streak: longestRun([...perYear.keys()].map(Number)),
    planAhead: count((s) => s.leadDays >= 180),
    lastMinute: count((s) => s.leadDays >= 0 && s.leadDays <= 7),
    biggestGroup: max((s) => s.people - 1),
    buddies: distinct((s) => s.companions),
    solo: count((s) => s.people === 1),
    couples: count((s) => s.people === 2),
    joined: count((s) => !s.owned),
    family: count((s) => s.family),
    sameFriend: Math.max(0, ...countBy(stats.flatMap((s) => s.companions)).values()),
    capitals:
      new Set(stats.flatMap((s) => s.cities).filter((k) => CAPITAL_KEYS.has(k) && !CITY_STATES.includes(k.slice(2, 4)))).size +
      CITY_STATES.filter((c) => countries.has(c)).length,
    megacities: new Set(stats.flatMap((s) => s.cities).filter((k) => MEGACITY_KEYS.has(k))).size,
    wonders: WONDERS.filter((w) => stats.some((s) => s.sights.includes(w.name))).length,
    icons: ICONS.filter((w) => stats.some((s) => s.sights.includes(w.name))).length,
    experience: (id) => distinct((s) => s.experiences[id] ?? []),
    awardFlights: sum((s) => s.awardFlights),
    pointsNights: sum((s) => s.pointsNights),
    freeNights: sum((s) => s.freeNights),
    pointsSpent: sum((s) => s.pointsSpent),
    hotelBrands: distinct((s) => s.hotelBrands),
    luxuryNights: sum((s) => s.luxuryNights),
    hotelHopper: max((s) => s.stays.length),
    sameHotel: Math.max(0, ...countBy(stats.flatMap((s) => s.stays)).values()),
    resorts: distinct((s) => s.resorts),
    collection: distinct((s) => s.collection),
    unusual: distinct((s) => s.unusual),
    landlocked: LANDLOCKED.split(' ').filter((c) => countries.has(c)).length,
    monarchies: MONARCHIES.split(' ').filter((c) => countries.has(c)).length,
    letters: new Set([...countries].map((c) => countryByCode(c)?.name.charAt(0).toUpperCase()).filter(Boolean)).size,
    zones: distinct((s) => s.zones),
    jetLag: max((s) => s.jetLag),
    lowPlace: stats.some((s) => s.lowPlace) ? 1 : 0,
    canada: distinct((s) => s.regions.filter((r) => r.startsWith('r:CA-'))),
    australia: distinct((s) => s.regions.filter((r) => r.startsWith('r:AU-'))),
    newCountryYears: newCountryRun(stats),
    domestic: count((s) => s.domestic),
    naturalWonders: distinct((s) => s.naturalWonders),
    dreams: dreamsReached(about.dreams, countries, new Set(stats.flatMap((s) => [...s.cities, ...s.regions]))),
    alliances: new Set(legs.map((l) => l.alliance).filter(Boolean)).size,
    megaHubs: new Set(legs.flatMap((l) => [l.from, l.to]).filter((c): c is string => !!c && MEGA_HUB_SET.has(c))).size,
    dawn: legs.filter((l) => !!l.time && l.time >= '04:00' && l.time < '07:00').length,
    flightsOneYear: Math.max(0, ...countBy(legs.map((l) => l.year).filter(Boolean)).values()),
    railways: distinct((s) => s.railways),
    highSpeed: sum((s) => s.highSpeed),
    steam: sum((s) => s.steam),
    borderBoats: sum((s) => s.borderBoats),
    famousDrives: distinct((s) => s.famousDrives),
    leftCountries: distinct((s) => s.leftCountries),
    holidays: distinct((s) => s.holidays),
    winterSun: about.homeNorth ? count((s) => s.winterSun) : 0,
    allNights: count((s) => s.allNights),
    celebrations: count((s) => s.celebration),
    work: count((s) => s.work),
    profileDone: about.profileDone ? 1 : 0,
    social,
  };
}

/** The longest run of years in a row that each brought at least one country not seen in an earlier year. */
function newCountryRun(stats: TripStat[]): number {
  const seen = new Set<string>();
  const fresh = new Set<number>();
  const byYear = new Map<string, TripStat[]>();
  for (const s of stats) byYear.set(s.year, [...(byYear.get(s.year) ?? []), s]);
  for (const y of [...byYear.keys()].sort()) {
    const here = new Set(byYear.get(y)!.flatMap((s) => s.countries));
    if ([...here].some((c) => !seen.has(c))) fresh.add(Number(y));
    for (const c of here) seen.add(c);
  }
  return longestRun([...fresh]);
}

/** Dream destinations from the profile that the traveller has now been to (a country, a city or a state). */
function dreamsReached(dreams: string[], countries: Set<string>, places: Set<string>): number {
  return dreams.filter((d) => {
    const p = placeOf(d);
    if (!p) return false;
    if (p.kind === 'country') return countries.has(p.key.slice(2));
    return places.has(p.key);
  }).length;
}

/** The longest run of consecutive years. */
function longestRun(years: number[]): number {
  const set = new Set(years);
  let best = 0;
  for (const y of set) {
    if (set.has(y - 1)) continue;
    let n = 1;
    while (set.has(y + n)) n++;
    best = Math.max(best, n);
  }
  return best;
}

function countBy(values: string[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const v of values) m.set(v, (m.get(v) ?? 0) + 1);
  return m;
}

// ---------------------------------------------------------------------------------------------------------
// The catalogue: 250 badges. Each is about one thing (no two count the same), most with levels.

const n = (x: number) => x.toLocaleString('en-US');
const pl = (x: number, one: string, many = `${one}s`) => `${n(x)} ${x === 1 ? one : many}`;
const once = (name: string, metal: Metal): Tier[] => [{ at: 1, name, metal }];
const mi = (x: number) => Math.round(x * MI);
const metres = (m: number) => `${n(m)} m (${n(Math.round((m * 3.28084) / 100) * 100)} ft)`;

/** Every UN country on a continent, from the same list the map and the "of 195" count use. */
const UN_BY_CONTINENT = (c: Continent) => COUNTRIES.filter((x) => x.continent === c && isUnCountry(x.code)).length;
/** A continent's medallion is a small map of it (without far-flung Russia and Greenland in Europe's). */
const continentMap = (c: Continent): BadgeIcon =>
  `map:${COUNTRIES.filter((x) => x.continent === c && !['RU', 'GL'].includes(x.code)).map((x) => x.code).join(' ')}`;

function continentTrack(id: string, c: Continent, word: string, steps: [number, string][], allName: string): Track {
  const all = UN_BY_CONTINENT(c);
  const tiers: Tier[] = steps.filter(([at]) => at < all).map(([at, name]) => ({ at, name }));
  tiers.push({ at: all, name: allName });
  return {
    id,
    group: 'countries',
    icon: continentMap(c),
    title: `Countries in ${c}`,
    goal: (at) => (at === all ? `Visit every country in ${c} (${all})` : `Visit ${pl(at, `${word} country`, `${word} countries`)}`),
    tiers,
    value: (m) => m.byContinent.get(c) ?? 0,
  };
}

/** Sets of countries to complete. Only UN countries, so every set can be finished. */
const SETS: { id: string; name: string; region: string; codes: string }[] = [
  { id: 'nordics', name: 'Nordic set', region: 'the Nordics', codes: 'DK FI IS NO SE' },
  { id: 'british-isles', name: 'British Isles', region: 'the British Isles', codes: 'GB IE' },
  { id: 'benelux', name: 'Benelux', region: 'Belgium, the Netherlands and Luxembourg', codes: 'BE NL LU' },
  { id: 'iberia', name: 'Iberian', region: 'Spain and Portugal', codes: 'ES PT' },
  { id: 'alpine', name: 'Alpine', region: 'the Alpine countries', codes: 'AT CH DE FR IT LI SI' },
  { id: 'baltics', name: 'Baltic trio', region: 'the Baltic states', codes: 'EE LV LT' },
  { id: 'visegrad', name: 'Visegrád four', region: 'Czechia, Hungary, Poland and Slovakia', codes: 'CZ HU PL SK' },
  { id: 'balkans', name: 'Balkan run', region: 'the western Balkans', codes: 'AL BA HR ME MK RS' },
  { id: 'microstates', name: 'Tiny nations', region: 'Europe’s microstates', codes: 'AD LI MC MT SM VA' },
  { id: 'mediterranean', name: 'Mediterranean', region: 'the big Mediterranean five', codes: 'ES FR IT GR TR' },
  { id: 'caucasus', name: 'Caucasus', region: 'the Caucasus', codes: 'AM AZ GE' },
  { id: 'stans', name: 'Silk Road', region: 'the five Central Asian “stans”', codes: 'KZ KG TJ TM UZ' },
  { id: 'gulf', name: 'Gulf states', region: 'the Gulf states', codes: 'AE BH KW OM QA SA' },
  { id: 'levant', name: 'Levant', region: 'the Levant', codes: 'IL JO LB PS SY' },
  { id: 'south-asia', name: 'Subcontinent', region: 'South Asia', codes: 'BD BT IN LK MV NP PK' },
  { id: 'east-asia', name: 'East Asia', region: 'East Asia', codes: 'CN JP KR MN' },
  { id: 'asean', name: 'Southeast Asia', region: 'all ten ASEAN countries', codes: 'BN ID KH LA MM MY PH SG TH VN' },
  { id: 'down-under', name: 'Down Under', region: 'Australia and New Zealand', codes: 'AU NZ' },
  { id: 'pacific', name: 'Island hopper', region: 'the South Pacific', codes: 'FJ TO VU WS' },
  { id: 'north-africa', name: 'Maghreb and Nile', region: 'North Africa', codes: 'DZ EG LY MA TN' },
  { id: 'east-africa', name: 'Safari circuit', region: 'East Africa', codes: 'KE RW TZ UG' },
  { id: 'southern-africa', name: 'Southern Africa', region: 'southern Africa', codes: 'BW MZ NA ZA ZM ZW' },
  { id: 'north-america', name: 'North American trio', region: 'Canada, Mexico and the USA', codes: 'CA MX US' },
  { id: 'central-america', name: 'Isthmus', region: 'Central America', codes: 'BZ CR GT HN NI PA SV' },
  { id: 'caribbean', name: 'Caribbean', region: 'the Greater Antilles', codes: 'CU DO HT JM' },
  { id: 'andes', name: 'Andes', region: 'the Andean countries', codes: 'AR BO CL CO EC PE' },
  { id: 'southern-cone', name: 'Southern Cone', region: 'the Southern Cone', codes: 'AR CL PY UY' },
  { id: 'g7', name: 'G7', region: 'the G7', codes: 'CA DE FR GB IT JP US' },
  { id: 'indochina', name: 'Indochina', region: 'Cambodia, Laos and Vietnam', codes: 'KH LA VN' },
  { id: 'himalayas', name: 'Himalayas', region: 'the Himalayan countries', codes: 'BT CN IN NP PK' },
  { id: 'guianas', name: 'The Guianas', region: 'Guyana and Suriname', codes: 'GY SR' },
  { id: 'horn-of-africa', name: 'Horn of Africa', region: 'the Horn of Africa', codes: 'DJ ER ET SO' },
  { id: 'west-africa', name: 'West African coast', region: 'the West African coast', codes: 'BJ CI GH GM GN LR NG SL SN TG' },
  { id: 'lesser-antilles', name: 'Lesser Antilles', region: 'the island nations of the Lesser Antilles', codes: 'AG BB DM GD KN LC TT VC' },
  { id: 'danube', name: 'Danube', region: 'the Danube’s countries', codes: 'AT BG DE HR HU MD RO RS SK UA' },
  { id: 'black-sea', name: 'Black Sea', region: 'the Black Sea’s shores', codes: 'BG GE RO RU TR UA' },
  { id: 'amazon', name: 'Amazon basin', region: 'the Amazon’s countries', codes: 'BO BR CO EC GY PE SR VE' },
  { id: 'micronesia', name: 'Micronesia', region: 'Micronesia', codes: 'FM KI MH NR PW' },
  { id: 'brics', name: 'BRICS', region: 'the original BRICS', codes: 'BR CN IN RU ZA' },
];

/** Sets whose countries are too small for the map: a glyph instead. */
const SET_GLYPHS: Record<string, GlyphName> = { microstates: 'crown', pacific: 'shell', 'lesser-antilles': 'cloud-sun', micronesia: 'droplet' };

/** A track that counts one kind of plan (train legs, hikes, hotel stays...). */
function kindTrack(id: string, group: BadgeGroup, icon: BadgeIcon, title: string, kind: string, goal: (at: number) => string, tiers: [number, string][]): Track {
  return { id, group, icon, title, goal, tiers: tiers.map(([at, name]) => ({ at, name })), value: (m) => m.kind(kind) };
}

/** A simple counting track. */
function countTrack(id: string, group: BadgeGroup, icon: BadgeIcon, title: string, value: (m: Metrics) => number, goal: (at: number) => string, tiers: [number, string][]): Track {
  return { id, group, icon, title, goal, tiers: tiers.map(([at, name]) => ({ at, name })), value };
}

/** A track in kilometres (shown in the viewer's miles or km). */
function kmTrack(id: string, group: BadgeGroup, icon: BadgeIcon, title: string, value: (m: Metrics) => number, goal: (at: number, km: (km: number) => string) => string, tiers: [number, string][]): Track {
  return { id, group, icon, title, unit: 'km', goal, tiers: tiers.map(([at, name]) => ({ at, name })), value };
}

/** A kind of thing to do, matched by the words in plans (EXPERIENCES in badge-data.ts). */
function expTrack(id: string, icon: GlyphName, title: string, goal: (at: number) => string, tiers: [number, string][]): Track {
  return countTrack(id, 'experiences', icon, title, (m) => m.experience(id), goal, tiers);
}

const deg = (x: number) => `${x}°`;

const TRACKS: Track[] = [
  // Countries and the globe
  {
    id: 'countries',
    group: 'countries',
    icon: 'globe',
    title: 'Countries visited',
    goal: (at) => (at === UN_COUNTRIES ? 'Visit every country in the world' : `Visit ${pl(at, 'country', 'countries')}`),
    tiers: [
      { at: 1, name: 'First stamp' },
      { at: 3, name: 'Border crosser' },
      { at: 5, name: 'Wanderer' },
      { at: 10, name: 'Explorer' },
      { at: 15, name: 'Adventurer' },
      { at: 25, name: 'Globetrotter' },
      { at: 40, name: 'Seasoned traveller' },
      { at: 50, name: 'Fifty nations' },
      { at: 75, name: 'Voyager' },
      { at: 100, name: 'Centurion' },
      { at: 125, name: 'Cartographer' },
      { at: 150, name: 'World citizen' },
      { at: UN_COUNTRIES, name: 'Every country' },
    ],
    value: (m) => m.un,
  },
  {
    id: 'continents',
    group: 'countries',
    icon: 'compass',
    title: 'Continents',
    goal: (at) => (at === 7 ? 'Set foot on all seven continents, Antarctica too' : `Visit ${at} continents`),
    tiers: [
      { at: 2, name: 'Two continents' },
      { at: 3, name: 'Three continents' },
      { at: 4, name: 'Four continents' },
      { at: 5, name: 'Five continents' },
      { at: 6, name: 'Six continents' },
      { at: 7, name: 'All seven' },
    ],
    value: (m) => m.continents.size,
  },
  continentTrack('europe', 'Europe', 'European', [[1, 'Bonjour, Europe'], [5, 'Grand tour'], [10, 'Eurail pass'], [20, 'Continental'], [30, 'Old world hand']], 'All of Europe'),
  continentTrack('asia', 'Asia', 'Asian', [[1, 'Hello, Asia'], [5, 'Silk route'], [10, 'Monsoon season'], [20, 'Far and wide'], [35, 'Asia hand']], 'All of Asia'),
  continentTrack('africa', 'Africa', 'African', [[1, 'Hello, Africa'], [3, 'Safari ready'], [10, 'Across the Sahara'], [20, 'Great Rift'], [35, 'Africa hand']], 'All of Africa'),
  continentTrack('north-america', 'North America', 'North American', [[1, 'Hello, North America'], [3, 'Good neighbour'], [6, 'Island time'], [12, 'Caribbean crossing'], [18, 'Americas hand']], 'All of North America'),
  continentTrack('south-america', 'South America', 'South American', [[1, 'Hola, South America'], [3, 'Andean'], [6, 'Amazonian'], [9, 'Patagonian']], 'All of South America'),
  continentTrack('oceania', 'Oceania', 'Pacific', [[1, 'G’day, Oceania'], [3, 'South Seas'], [6, 'Reef diver'], [10, 'Pacific hand']], 'All of Oceania'),
  countTrack('countries-one-trip', 'countries', 'route', 'Countries in one trip', (m) => m.countriesOneTrip, (at) => `Visit ${at} countries on one trip`, [[2, 'Two-stamp trip'], [3, 'Border hopper'], [5, 'Grand circuit'], [10, 'Overland epic']]),
  countTrack('continents-one-trip', 'countries', 'orbit', 'Continents in one trip', (m) => m.continentsOneTrip, (at) => `Visit ${at} continents on one trip`, [[2, 'Intercontinental'], [3, 'Three-continent trip'], [4, 'Globe spanner']]),
  countTrack('countries-one-year', 'countries', 'calendar-range', 'Countries in one year', (m) => m.countriesOneYear, (at) => `Visit ${at} countries in one year`, [[3, 'Good year'], [5, 'Big year'], [10, 'Banner year'], [20, 'Year of the passport']]),
  countTrack('hemispheres', 'countries', 'equator', 'Hemispheres', (m) => m.hemispheres, (at) => (at === 4 ? 'Visit all four quarters of the globe (north and south, east and west)' : `Visit ${at} of the globe’s four quarters (north-east, north-west, south-east, south-west)`), [[2, 'Two halves'], [3, 'Three quarters'], [4, 'Four quarters']]),
  countTrack('islands', 'countries', 'island', 'Island nations', (m) => m.islands, (at) => `Visit ${pl(at, 'island nation')}`, [[1, 'Island life'], [3, 'Island chain'], [5, 'Archipelago'], [10, 'Castaway'], [20, 'Island collector']]),
  countTrack('north', 'countries', 'arrow-up', 'Farthest north', (m) => m.north, (at) => (at === 66.56 ? 'Cross the Arctic Circle (66.5° north)' : `Go ${deg(at)} north or further`), [[40, 'Northbound'], [50, 'Northern lights'], [60, 'Land of the midnight sun'], [66.56, 'Arctic Circle']]),
  countTrack('south', 'countries', 'arrow-down', 'Farthest south', (m) => m.south, (at) => (at === 23 ? 'Go south of the Tropic of Capricorn' : at === 60 ? 'Reach Antarctica (60° south)' : `Go ${deg(at)} south or further`), [[23, 'Below Capricorn'], [34, 'Southern skies'], [42, 'Roaring forties'], [50, 'Furious fifties'], [60, 'The white continent']]),
  { id: 'tropics', group: 'countries', icon: 'sun', title: 'The tropics', goal: () => 'Go somewhere between the Tropics of Cancer and Capricorn', tiers: once('Tropical', 0), value: (m) => m.tropics },
  countTrack('deserts', 'countries', 'thermometer-sun', 'Deserts', (m) => m.deserts, (at) => (at === 1 ? 'Go into a named desert (Sahara, Mojave, Atacama...)' : `Go into ${at} different deserts`), [[1, 'Sand between toes'], [3, 'Dune walker'], [5, 'Desert fox']]),
  {
    id: 'altitude',
    group: 'countries',
    icon: 'mountain-snow',
    title: 'Highest place',
    unit: 'm',
    goal: (at) => `Stay in a city or reach a peak ${metres(at)} up`,
    tiers: [
      { at: 1500, name: 'Mile high' },
      { at: 2500, name: 'Thin air' },
      { at: 3300, name: 'Altiplano' },
      { at: 3600, name: 'Roof of the world' },
      { at: 4500, name: 'Above the clouds' },
    ],
    value: (m) => m.altitude,
  },
  kmTrack('furthest', 'countries', 'radar', 'Furthest from home', (m) => m.furthest, (at, km) => (at === 18_000 ? `Go to the other side of the world (${km(at)} from your home airport)` : `Go ${km(at)} from your home airport`), [[mi(1_000), 'Far from home'], [5_000, 'Long way from home'], [10_000, 'Distant shores'], [15_000, 'Ends of the earth'], [18_000, 'Antipodean']]),

  // In the air
  kmTrack('distance', 'flying', 'plane', 'Distance flown', (m) => m.km, (at, km) =>
    at === 40_075 ? `Fly the length of the Equator (${km(at)})` : at === 384_400 ? `Fly as far as the Moon (${km(at)})` : at === 768_800 ? `Fly to the Moon and back (${km(at)})` : `Fly ${km(at)}`,
  [[mi(1_000), 'Off the ground'], [mi(10_000), 'Frequent flyer'], [40_075, 'Around the world'], [mi(100_000), 'Six figures'], [384_400, 'To the Moon'], [768_800, 'There and back'], [mi(1_000_000), 'Million miler']]),
  countTrack('flights', 'flying', 'plane-takeoff', 'Flights taken', (m) => m.flights, (at) => `Take ${pl(at, 'flight')}`, [[1, 'Wheels up'], [5, 'Window seat'], [10, 'Boarding group one'], [25, 'Elite'], [50, 'Road warrior'], [100, 'Hundred flights'], [250, 'Sky dweller'], [500, 'Captain'], [1000, 'Thousand flights']]),
  countTrack('airports', 'flying', 'plane-landing', 'Airports', (m) => m.airports, (at) => `Fly through ${pl(at, 'different airport')}`, [[5, 'Terminal tourist'], [10, 'Gate hopper'], [25, 'Runway regular'], [50, 'Hub collector'], [100, 'Airport atlas'], [250, 'Gate to gate']]),
  countTrack('airlines', 'flying', 'tickets-plane', 'Airlines', (m) => m.airlines, (at) => `Fly with ${pl(at, 'different airline')}`, [[3, 'Open-minded flyer'], [5, 'Alliance shopper'], [10, 'Airline sampler'], [25, 'Livery spotter'], [50, 'Tail-fin collector']]),
  kmTrack('longest-flight', 'flying', 'timer', 'Longest flight', (m) => m.longestFlightKm, (at, km) => `Take a single flight of ${km(at)} or more`, [[mi(1_000), 'Cross-country'], [mi(3_000), 'Long haul'], [mi(6_000), 'Ultra long haul'], [mi(8_000), 'Half a world away']]),
  countTrack('route', 'flying', 'repeat', 'Favourite route', (m) => m.routeRepeat, (at) => `Fly the same route ${at} times`, [[3, 'Regular'], [5, 'Commuter'], [10, 'Know the crew'], [25, 'Own the route']]),
  countTrack('flights-one-trip', 'flying', 'send', 'Flights in one trip', (m) => m.flightsOneTrip, (at) => `Take ${at} flights on one trip`, [[4, 'Hopscotch'], [6, 'Multi-city'], [10, 'Air pass'], [16, 'Round the houses']]),
  countTrack('connections', 'flying', 'waypoints', 'Connections', (m) => m.connections, (at) => `Make ${pl(at, 'flight connection')}`, [[1, 'Making the connection'], [5, 'Hub and spoke'], [15, 'Transfer desk'], [40, 'Minimum connection time']]),
  countTrack('short-hops', 'flying', 'rabbit', 'Short hops', (m) => m.shortHops, (at) => `Take ${pl(at, 'flight')} under ${n(400)} km (250 miles)`, [[1, 'Puddle jumper'], [5, 'Hop, skip'], [15, 'Up and down']]),
  countTrack('red-eyes', 'flying', 'moon-star', 'Red-eyes', (m) => m.redEyes, (at) => `Take ${pl(at, 'overnight flight')}`, [[1, 'Red-eye'], [5, 'Sleeps on planes'], [15, 'Night owl']]),
  countTrack('equator', 'flying', 'arrow-down-up', 'Equator crossings', (m) => m.equator, (at) => (at === 1 ? 'Fly across the Equator' : `Fly across the Equator ${at} times`), [[1, 'Line crosser'], [5, 'Shellback'], [15, 'Golden shellback']]),
  { id: 'date-line', group: 'flying', icon: 'calendar-clock', title: 'Date line', goal: () => 'Fly across the International Date Line', tiers: once('Time traveller', 2), value: (m) => m.dateLine },
  { id: 'round-the-world', group: 'flying', icon: 'earth', title: 'Round the world trip', goal: () => 'Fly the Equator’s length on a single trip', tiers: once('Phileas Fogg', 4), value: (m) => m.roundTheWorldTrip },
  countTrack('lounges', 'flying', 'sofa', 'Lounge visits', (m) => m.lounges, (at) => `Use an airport lounge ${pl(at, 'time')} (add it to your trip)`, [[1, 'Lounge access'], [5, 'Lounge lizard'], [15, 'Priority guest'], [40, 'Club regular']]),

  // Trains, boats and buses
  kindTrack('trains', 'ways', 'train-front', 'Train journeys', 'travel:train', (at) => `Take ${pl(at, 'train journey')}`, [[1, 'All aboard'], [5, 'Rail fan'], [10, 'Season ticket'], [25, 'Interrailer'], [50, 'Rail legend']]),
  kmTrack('train-distance', 'ways', 'train-track', 'Distance by rail', (m) => m.trainKm, (at, km) => `Travel about ${km(at)} by train`, [[mi(250), 'Rolling'], [mi(1_000), 'Long way by rail'], [mi(5_000), 'Transcontinental'], [mi(10_000), 'Trans-Siberian']]),
  countTrack('sleeper-trains', 'ways', 'bed-single', 'Sleeper trains', (m) => m.sleepers, (at) => `Take ${pl(at, 'overnight train')}`, [[1, 'Night train'], [3, 'Couchette'], [10, 'Orient Express']]),
  countTrack('border-trains', 'ways', 'train-front-tunnel', 'Trains across borders', (m) => m.borderTrains, (at) => `Take ${pl(at, 'train')} from one country to another`, [[1, 'Through the tunnel'], [5, 'Border by rail'], [15, 'Eurostar regular']]),
  kindTrack('boats', 'ways', 'ship', 'Boats and ferries', 'travel:ferry', (at) => (at === 1 ? 'Take a boat or ferry' : `Take ${n(at)} boats or ferries`), [[1, 'Sea legs'], [5, 'Deckhand'], [10, 'Island ferry'], [25, 'Old salt']]),
  countTrack('cruises', 'ways', 'ship-wheel', 'Cruises', (m) => m.cruises, (at) => `Go on ${pl(at, 'cruise')}`, [[1, 'Set sail'], [3, 'Captain’s table'], [10, 'Seven seas']]),
  kindTrack('buses', 'ways', 'bus', 'Bus and coach', 'travel:bus', (at) => `Take ${pl(at, 'bus or coach journey', 'bus or coach journeys')}`, [[1, 'Back seat'], [5, 'Coach class'], [10, 'Backpacker'], [25, 'Overland']]),
  countTrack('car-free', 'ways', 'tram-front', 'Car-free trips', (m) => m.carFree, (at) => `Take ${pl(at, 'trip')} by train, bus or boat only (no flights, no driving)`, [[1, 'Slow traveller'], [3, 'Low carbon'], [10, 'Public transport pro']]),
  kindTrack('hikes', 'ways', 'footprints', 'Hikes and walks', 'activity:hike', (at) => `Go on ${pl(at, 'hike')}`, [[1, 'Trailhead'], [5, 'Day hiker'], [10, 'Trail regular'], [25, 'Mountain goat'], [50, 'Summit seeker']]),
  countTrack('modes', 'ways', 'shuffle', 'Every way there', (m) => m.modes, (at) => (at === MODES.length ? 'Travel by plane, train, bus, car, boat and on foot' : `Travel ${at} different ways (plane, train, bus, car, boat, on foot)`), [[3, 'Mixed transport'], [4, 'Four ways'], [6, 'Planes, trains and automobiles']]),
  countTrack('modes-one-trip', 'ways', 'blend', 'Multimodal', (m) => m.modesOneTrip, (at) => `Travel ${at} different ways on one trip`, [[3, 'Connections'], [4, 'Every way at once']]),

  // Road trips
  countTrack('road-trips', 'road', 'car', 'Road trips', (m) => m.roadTrips, (at) => `Take ${pl(at, 'road trip')} (two or more drives, or a hire car)`, [[1, 'Road tripper'], [5, 'Route 66'], [10, 'Mile muncher'], [25, 'King of the road']]),
  kmTrack('drive-distance', 'road', 'gauge', 'Distance driven', (m) => m.driveKm, (at, km) => `Drive about ${km(at)} on your trips`, [[mi(100), 'Behind the wheel'], [mi(1_000), 'Scenic route'], [mi(5_000), 'Open road'], [mi(10_000), 'Highway regular'], [mi(25_000), 'Around the world by road']]),
  kmTrack('longest-drive', 'road', 'milestone', 'Longest road trip', (m) => m.longestDriveKm, (at, km) => (at === mi(2_800) ? `Drive coast to coast: about ${km(at)} on one trip` : `Drive about ${km(at)} on one trip`), [[mi(300), 'Day drive'], [mi(1_000), 'Long haul driver'], [mi(2_000), 'Across the map'], [mi(2_800), 'Coast to coast']]),
  countTrack('state-lines', 'road', 'signpost', 'State lines', (m) => m.stateLines, (at) => (at === 1 ? 'Drive across a state or province line' : `Drive across ${at} state or province lines`), [[1, 'Welcome to...'], [5, 'State hopper'], [15, 'Interstate'], [40, 'Line after line']]),
  countTrack('border-drives', 'road', 'car-front', 'Borders by car', (m) => m.borderDrives, (at) => (at === 1 ? 'Drive from one country into another' : `Drive across a border ${at} times`), [[1, 'Passports, please'], [3, 'Border run'], [10, 'Overlander']]),
  countTrack('driving-days', 'road', 'fuel', 'Days on the road', (m) => m.driveDays, (at) => `Drive on ${at} different days of one trip`, [[2, 'Two-day drive'], [4, 'Long drive'], [7, 'A week on the road'], [14, 'Life on the road']]),
  countTrack('national-parks', 'road', 'trees', 'National parks', (m) => m.parks, (at) => (at === 1 ? 'Visit a national park on a road trip' : `Visit ${at} national parks on road trips`), [[1, 'Park pass'], [5, 'Ranger'], [10, 'Junior naturalist'], [25, 'Park passport']]),

  // Trips and timing
  countTrack('trips', 'trips', 'luggage', 'Trips taken', (m) => m.trips, (at) => `Take ${pl(at, 'trip')}`, [[1, 'Bon voyage'], [3, 'Getting the habit'], [5, 'Packing pro'], [10, 'Ten trips'], [25, 'Always going'], [50, 'Fifty trips'], [100, 'Hundred trips']]),
  countTrack('nights', 'trips', 'moon', 'Nights away', (m) => m.nights, (at) => `Spend ${pl(at, 'night')} away`, [[7, 'A week away'], [30, 'A month away'], [100, 'Hundred nights'], [365, 'A year away'], [1000, 'Thousand nights']]),
  countTrack('longest-trip', 'trips', 'hourglass', 'Longest trip', (m) => m.longestTrip, (at) => `Take a trip of ${pl(at, 'night')} or more`, [[7, 'Full week'], [14, 'Fortnight'], [30, 'Month-long'], [90, 'Season away'], [180, 'Gap year']]),
  countTrack('trips-one-year', 'trips', 'calendar-check', 'Trips in one year', (m) => m.tripsInYear, (at) => `Take ${at} trips in one year`, [[3, 'Busy year'], [6, 'Every other month'], [12, 'Monthly'], [24, 'Never home']]),
  countTrack('years', 'trips', 'history', 'Years of travel', (m) => m.years, (at) => `Travel in ${at} different years`, [[2, 'Back again'], [5, 'Five years on the road'], [10, 'A decade of trips'], [20, 'Lifelong traveller']]),
  countTrack('streak', 'trips', 'flame', 'Travel streak', (m) => m.streak, (at) => `Travel ${at} years in a row`, [[2, 'Two in a row'], [3, 'Hat trick'], [5, 'Five-year streak'], [10, 'Unbroken decade']]),
  countTrack('months', 'trips', 'calendar-days', 'All year round', (m) => m.months, (at) => (at === 12 ? 'Be away in every month of the year' : `Be away in ${at} different months`), [[4, 'Four months'], [8, 'Most of the year'], [12, 'Every month']]),
  countTrack('turns', 'trips', 'sun-moon', 'Solstices and equinoxes', (m) => m.turns, (at) => (at === 4 ? 'Be away on both solstices and both equinoxes' : `Be away on ${at} of the year’s solstices and equinoxes`), [[1, 'Turning point'], [2, 'Half the calendar'], [4, 'All four seasons']]),
  countTrack('weekends', 'trips', 'sunset', 'Getaways', (m) => m.weekends, (at) => `Take ${pl(at, 'short getaway')} (one to three nights)`, [[1, 'Weekender'], [5, 'Long weekends'], [15, 'Escape artist']]),
  countTrack('day-trips', 'trips', 'sunrise', 'Day trips', (m) => m.dayTrips, (at) => `Take ${pl(at, 'day trip')} (there and back the same day)`, [[1, 'Day tripper'], [5, 'Back by dinner'], [15, 'Same-day return']]),
  countTrack('back-to-back', 'trips', 'refresh-cw', 'Back to back', (m) => m.backToBack, (at) => `Leave again within three days of getting home, ${pl(at, 'time')}`, [[1, 'Quick turnaround'], [3, 'Barely unpacked'], [10, 'Suitcase never empty']]),
  countTrack('abroad', 'trips', 'stamp', 'Trips abroad', (m) => m.abroad, (at) => `Take ${pl(at, 'trip')} outside your home country`, [[1, 'Over the border'], [5, 'Passport holder'], [10, 'Frequent stamper'], [25, 'Abroad again'], [50, 'Expat at heart']]),
  countTrack('christmas', 'trips', 'gift', 'Christmas away', (m) => m.christmas, (at) => (at === 1 ? 'Be away on Christmas Day' : `Be away on Christmas Day ${at} times`), [[1, 'Home for the holidays? No'], [3, 'Christmas abroad'], [5, 'Sleigh rider']]),
  countTrack('new-year', 'trips', 'sparkles', 'New Year away', (m) => m.newYear, (at) => (at === 1 ? 'Be away over New Year' : `Be away over New Year ${at} times`), [[1, 'Auld lang syne'], [3, 'Countdown somewhere new'], [5, 'Fireworks everywhere']]),
  { id: 'leap-day', group: 'trips', icon: 'calendar-plus', title: 'Leap day', goal: () => 'Be away on 29 February', tiers: once('Once every four years', 3), value: (m) => m.leapDay },
  countTrack('plan-ahead', 'trips', 'notebook-pen', 'Planned ahead', (m) => m.planAhead, (at) => (at === 1 ? 'Start planning a trip six months before you go' : `Start planning ${at} trips six months ahead`), [[1, 'Early bird'], [3, 'Always prepared'], [10, 'Master planner']]),
  countTrack('last-minute', 'trips', 'zap', 'Spontaneous trips', (m) => m.lastMinute, (at) => (at === 1 ? 'Plan a trip a week or less before you go' : `Take ${at} trips planned a week or less ahead`), [[1, 'Spur of the moment'], [3, 'Bags by the door'], [10, 'Why not?']]),

  // Travel company
  countTrack('group-size', 'company', 'users', 'Biggest group', (m) => m.biggestGroup, (at) => `Take a trip with ${pl(at, 'other person', 'other people')}`, [[3, 'Crew of four'], [5, 'Squad of six'], [10, 'Tour bus'], [20, 'Wedding party']]),
  countTrack('buddies', 'company', 'handshake', 'Travel buddies', (m) => m.buddies, (at) => `Travel with ${pl(at, 'different person', 'different people')}`, [[1, 'Travel buddy'], [5, 'Friends everywhere'], [10, 'Popular companion'], [25, 'Social butterfly']]),
  countTrack('same-friend', 'company', 'infinity', 'Ride or die', (m) => m.sameFriend, (at) => `Take ${at} trips with the same person`, [[3, 'Usual suspects'], [5, 'Partner in travel'], [10, 'Ride or die']]),
  countTrack('couples', 'company', 'user-plus', 'Trips for two', (m) => m.couples, (at) => `Take ${pl(at, 'trip')} with one other person`, [[1, 'Plus one'], [5, 'Dynamic duo'], [15, 'Two of a kind'], [30, 'Better together']]),
  countTrack('solo', 'company', 'user', 'Solo trips', (m) => m.solo, (at) => `Take ${pl(at, 'trip')} on your own`, [[1, 'Solo'], [5, 'Lone wanderer'], [10, 'Own company']]),
  countTrack('family', 'company', 'baby', 'Family trips', (m) => m.family, (at) => `Take ${pl(at, 'family trip')} (family or kids named in the trip)`, [[1, 'Family holiday'], [5, 'Are we there yet?'], [10, 'Family tradition']]),
  countTrack('joined', 'company', 'user-check', 'Friends’ trips joined', (m) => m.joined, (at) => `Go on ${pl(at, 'trip')} someone else planned`, [[1, 'Along for the ride'], [5, 'Always invited'], [10, 'Favourite guest']]),

  // Cities and stays
  countTrack('cities', 'places', 'building', 'Cities', (m) => m.cities, (at) => `Visit ${pl(at, 'city', 'cities')}`, [[1, 'City break'], [5, 'Urban explorer'], [10, 'City collector'], [25, 'Skyline spotter'], [50, 'Metropolitan'], [100, 'Hundred cities'], [250, 'Atlas']]),
  countTrack('cities-one-trip', 'places', 'map-pinned', 'Cities in one trip', (m) => m.citiesOneTrip, (at) => `Visit ${at} cities on one trip`, [[3, 'City hopper'], [5, 'Whirlwind'], [8, 'Whistle-stop tour']]),
  countTrack('favourite-city', 'places', 'house-heart', 'Favourite city', (m) => m.favouriteCity, (at) => `Go back to the same city on ${at} trips`, [[2, 'Return visit'], [3, 'Familiar streets'], [5, 'Second home'], [10, 'Honorary local']]),
  countTrack('capitals', 'places', 'landmark', 'Capital cities', (m) => m.capitals, (at) => (at === CAPITAL_KEYS.size ? 'Visit every capital city in the world' : `Visit ${pl(at, 'capital city', 'capital cities')}`), [[1, 'Capital idea'], [5, 'Seat of power'], [10, 'Embassy row'], [25, 'Diplomat'], [50, 'Ambassador'], [100, 'Head of state'], [CAPITAL_KEYS.size, 'Every capital']]),
  countTrack('megacities', 'places', 'building-2', 'Megacities', (m) => m.megacities, (at) => `Visit ${pl(at, 'megacity', 'megacities')} (10 million people or more)`, [[1, 'Big city lights'], [5, 'Concrete jungle'], [10, 'Megalopolis'], [20, 'Urban giant']]),
  countTrack('us-states', 'places', 'flag', 'US states', (m) => m.usStates, (at) => (at === 50 ? 'Visit all 50 US states' : `Visit ${at} US states`), [[5, 'Five states'], [10, 'Ten states'], [25, 'Halfway across America'], [50, 'All fifty']]),
  countTrack('places', 'places', 'map-pin', 'Places visited', (m) => m.places, (at) => `Visit ${pl(at, 'place')} (stays and things to do)`, [[10, 'Out and about'], [50, 'Sightseer'], [100, 'Hundred places'], [250, 'Local knowledge'], [500, 'Field guide'], [1000, 'Thousand places']]),
  countTrack('wonders', 'places', 'star', 'Wonders of the world', (m) => m.wonders, (at) => (at === WONDERS.length ? `See all ${WONDERS.length} wonders (the New Seven Wonders and the Great Pyramid)` : at === 1 ? 'See a wonder of the world' : `See ${at} wonders of the world`), [[1, 'Wonderstruck'], [3, 'Wonder wanderer'], [5, 'Marvel'], [WONDERS.length, 'All the wonders']]),
  countTrack('icons', 'places', 'camera', 'World-famous sights', (m) => m.icons, (at) => `See ${pl(at, 'world-famous sight')} (Eiffel Tower, Uluru, Angkor Wat...)`, [[1, 'Postcard moment'], [5, 'Bucket list'], [10, 'Landmark hunter'], [20, 'Seen it all']]),
  kindTrack('hotels', 'places', 'hotel', 'Hotel stays', 'stay:hotel', (at) => `Stay in ${pl(at, 'hotel')}`, [[1, 'Checked in'], [5, 'Room service'], [25, 'Hotel regular'], [50, 'Concierge knows you'], [100, 'Hundred hotels']]),
  countTrack('hotel-brands', 'places', 'layers', 'Hotel brands', (m) => m.hotelBrands, (at) => `Stay with ${pl(at, 'different hotel brand')} (W, Hampton, Park Hyatt...)`, [[3, 'Brand sampler'], [10, 'Brand explorer'], [25, 'Logo collector'], [50, 'Brand connoisseur']]),
  countTrack('luxury-nights', 'places', 'concierge-bell', 'Luxury nights', (m) => m.luxuryNights, (at) => (at === 1 ? 'Spend a night at a luxury hotel brand' : `Spend ${at} nights at luxury hotel brands`), [[1, 'Turndown service'], [5, 'Five-star habit'], [15, 'Suite life'], [40, 'Palace guest']]),
  countTrack('hotel-hopper', 'places', 'door-closed', 'Hotel hopper', (m) => m.hotelHopper, (at) => `Stay in ${at} different places on one trip`, [[3, 'Three beds, one trip'], [5, 'Hotel hopper'], [8, 'New bed every night']]),
  countTrack('same-hotel', 'places', 'bookmark-check', 'Same hotel again', (m) => m.sameHotel, (at) => `Stay at the same place on ${at} different trips`, [[2, 'Welcome back'], [3, 'The usual room'], [5, 'They know your name']]),
  kindTrack('rentals', 'places', 'house', 'Rentals', 'stay:rental', (at) => `Stay in ${pl(at, 'rental')}`, [[1, 'Home away from home'], [5, 'Live like a local'], [15, 'Keys in the lockbox']]),
  kindTrack('hostels', 'places', 'bed-double', 'Hostels', 'stay:hostel', (at) => `Stay in ${pl(at, 'hostel')}`, [[1, 'Bunk bed'], [5, 'Common room'], [15, 'Hostel hero']]),
  kindTrack('camping', 'places', 'tent', 'Camping', 'stay:camping', (at) => `Camp ${pl(at, 'time')}`, [[1, 'Under the stars'], [5, 'Happy camper'], [15, 'Wild at heart']]),
  kindTrack('museums', 'places', 'museum', 'Museums', 'activity:museum', (at) => `Visit ${pl(at, 'museum')}`, [[1, 'Culture vulture'], [10, 'Gallery hopper'], [25, 'Curator'], [50, 'Hall of fame']]),
  kindTrack('beaches', 'places', 'umbrella', 'Beaches', 'activity:beach', (at) => `Spend a day at ${pl(at, 'beach', 'beaches')}`, [[1, 'Toes in the sand'], [10, 'Beach bum'], [25, 'Sun seeker']]),
  kindTrack('food', 'places', 'utensils', 'Food and drink', 'activity:food', (at) => `Go to ${pl(at, 'food or drink spot', 'food or drink spots')}`, [[5, 'Taste tester'], [25, 'Foodie'], [50, 'Gourmand'], [100, 'Critic']]),
  kindTrack('tours', 'places', 'flag-triangle-right', 'Tours', 'activity:tour', (at) => `Go on ${pl(at, 'tour')}`, [[1, 'Follow the umbrella'], [5, 'Guided'], [15, 'Tour regular']]),
  kindTrack('nightlife', 'places', 'martini', 'Nights out', 'activity:nightlife', (at) => `Have ${pl(at, 'night out', 'nights out')}`, [[1, 'Night out'], [5, 'Last call'], [15, 'Till sunrise']]),

  // Things you've done (plans named for them: "Sunset kayak", "Château de Chambord", "Snorkel at Hanauma Bay")
  expTrack('theme-parks', 'ferris-wheel', 'Theme parks', (at) => `Go to ${pl(at, 'theme park')}`, [[1, 'Thrill seeker'], [3, 'Fast pass'], [10, 'Coaster king']]),
  expTrack('wineries', 'wine', 'Wineries', (at) => (at === 1 ? 'Visit a winery or vineyard' : `Visit ${n(at)} wineries or vineyards`), [[1, 'Cheers'], [5, 'Sommelier in training'], [15, 'Grand cru']]),
  expTrack('hot-springs', 'bath', 'Hot springs and spas', (at) => `Soak in ${pl(at, 'hot spring, onsen or spa', 'hot springs, onsens or spas')}`, [[1, 'Soak'], [5, 'Onsen etiquette'], [15, 'Thermal explorer']]),
  expTrack('castles', 'castle', 'Castles and palaces', (at) => `Visit ${pl(at, 'castle or palace', 'castles or palaces')}`, [[1, 'King of the castle'], [5, 'Royal tour'], [15, 'Court historian']]),
  expTrack('volcanoes', 'mountain', 'Volcanoes', (at) => `Visit ${pl(at, 'volcano', 'volcanoes')}`, [[1, 'Ring of fire'], [3, 'Lava watcher'], [10, 'Volcanologist']]),
  expTrack('waterfalls', 'droplets', 'Waterfalls', (at) => `See ${pl(at, 'waterfall')}`, [[1, 'Chasing waterfalls'], [5, 'Mist on your face'], [15, 'Cascade collector']]),
  expTrack('markets', 'store', 'Markets', (at) => `Wander ${pl(at, 'market')}`, [[1, 'Market stroll'], [5, 'Haggler'], [15, 'Bazaar regular']]),
  expTrack('shows', 'drama', 'Shows and concerts', (at) => `See ${pl(at, 'show, concert or play', 'shows, concerts or plays')}`, [[1, 'Curtain up'], [5, 'Encore'], [15, 'Front row']]),
  expTrack('sports', 'trophy', 'Live sport', (at) => `See ${pl(at, 'game or race', 'games or races')} at the stadium`, [[1, 'Game day'], [5, 'Season fan'], [15, 'Stadium hopper']]),
  expTrack('gardens', 'flower-2', 'Gardens', (at) => `Visit ${pl(at, 'garden')}`, [[1, 'Stop and smell the roses'], [5, 'Green fingers'], [15, 'Botanist']]),
  expTrack('zoos', 'panda', 'Zoos and aquariums', (at) => `Visit ${pl(at, 'zoo or aquarium', 'zoos or aquariums')}`, [[1, 'Animal lover'], [5, 'Zookeeper'], [10, 'Noah’s ark']]),
  expTrack('wildlife', 'binoculars', 'Wildlife in the wild', (at) => `Go on ${pl(at, 'safari or wildlife trip', 'safaris or wildlife trips')} (whales, penguins, game drives...)`, [[1, 'Spotted'], [5, 'Big five'], [15, 'Wildlife photographer']]),
  expTrack('diving', 'fish', 'Diving and snorkelling', (at) => `Go diving or snorkelling ${pl(at, 'time')}`, [[1, 'Under the sea'], [5, 'Reef explorer'], [15, 'Deep blue']]),
  expTrack('surf', 'waves', 'Surfing', (at) => `Go surfing ${pl(at, 'time')}`, [[1, 'Hang ten'], [5, 'Wave catcher'], [15, 'Big wave']]),
  expTrack('paddling', 'sailboat', 'Kayaks and rafts', (at) => `Go kayaking, canoeing, paddleboarding or rafting ${pl(at, 'time')}`, [[1, 'Paddle out'], [5, 'River runner'], [15, 'Whitewater']]),
  expTrack('ski', 'snowflake', 'Skiing and snowboarding', (at) => `Hit the slopes ${pl(at, 'time')}`, [[1, 'First tracks'], [5, 'Black run'], [15, 'Powder hound']]),
  expTrack('sacred', 'church', 'Temples and cathedrals', (at) => `Visit ${pl(at, 'temple, church or mosque', 'temples, churches or mosques')}`, [[1, 'Pilgrim'], [10, 'Seeker'], [25, 'Sacred journeys']]),
  expTrack('festivals', 'party-popper', 'Festivals', (at) => `Go to ${pl(at, 'festival or carnival', 'festivals or carnivals')}`, [[1, 'Festival goer'], [3, 'Wristband collector'], [10, 'Carnival king']]),
  expTrack('cooking', 'chef-hat', 'Cooking classes', (at) => `Take ${pl(at, 'cooking class', 'cooking classes')}`, [[1, 'Apron on'], [3, 'Sous chef'], [5, 'Chef’s table']]),
  expTrack('scenic-flights', 'helicopter', 'Scenic flights', (at) => (at === 1 ? 'Take a scenic flight by helicopter, seaplane or balloon' : `Take ${pl(at, 'scenic flight')} by helicopter, seaplane or balloon`), [[1, 'Up and away'], [3, 'Bird’s-eye view'], [10, 'Sky high']]),
  expTrack('cable-cars', 'cable-car', 'Cable cars and funiculars', (at) => (at === 1 ? 'Ride a cable car or funicular' : `Ride ${pl(at, 'cable car or funicular', 'cable cars or funiculars')}`), [[1, 'Going up'], [5, 'Cable rider'], [15, 'Summit shuttle']]),
  expTrack('cycling', 'bike', 'Bike rides', (at) => (at === 1 ? 'Go on a bike ride' : `Go on ${pl(at, 'bike ride')}`), [[1, 'On two wheels'], [5, 'Pedal power'], [15, 'Saddle sore']]),
  expTrack('coffee', 'coffee', 'Coffee and tea', (at) => (at === 1 ? 'Stop at a coffee or tea spot' : `Stop at ${pl(at, 'coffee or tea spot')}`), [[5, 'Coffee break'], [25, 'Caffeinated'], [50, 'Bean counter']]),
  expTrack('breweries', 'beer', 'Breweries and distilleries', (at) => (at === 1 ? 'Visit a brewery or distillery' : `Visit ${pl(at, 'brewery or distillery', 'breweries or distilleries')}`), [[1, 'First pour'], [10, 'Hop head'], [25, 'Master distiller']]),
  expTrack('bookshops', 'book-marked', 'Bookshops and libraries', (at) => (at === 1 ? 'Browse a bookshop or library' : `Browse ${pl(at, 'bookshop or library', 'bookshops or libraries')}`), [[1, 'Bookworm'], [5, 'Shelf browser'], [15, 'Well read']]),
  expTrack('caves', 'flashlight', 'Caves', (at) => (at === 1 ? 'Go into a cave' : `Go into ${pl(at, 'cave')}`), [[1, 'Into the dark'], [5, 'Spelunker'], [10, 'Cave dweller']]),
  expTrack('glaciers', 'thermometer-snowflake', 'Glaciers', (at) => (at === 1 ? 'See a glacier' : `See ${pl(at, 'glacier')}`), [[1, 'Ice age'], [3, 'Glacier walker'], [8, 'Frozen giants']]),
  expTrack('canyons', 'stone', 'Canyons and gorges', (at) => (at === 1 ? 'See a canyon or gorge' : `See ${pl(at, 'canyon or gorge', 'canyons or gorges')}`), [[1, 'Deep end'], [5, 'Gorge-ous'], [10, 'Canyon country']]),
  expTrack('lighthouses', 'lighthouse', 'Lighthouses', (at) => (at === 1 ? 'Visit a lighthouse' : `Visit ${pl(at, 'lighthouse')}`), [[1, 'Guiding light'], [5, 'Keeper'], [15, 'Lighthouse hunter']]),
  expTrack('viewpoints', 'eye', 'Viewpoints', (at) => (at === 1 ? 'Take in a viewpoint or observation deck' : `Take in ${pl(at, 'viewpoint or observation deck', 'viewpoints or observation decks')}`), [[1, 'Room with a view'], [10, 'Lookout'], [25, 'View hunter']]),
  expTrack('ruins', 'amphora', 'Ancient ruins', (at) => (at === 1 ? 'Explore an ancient site' : `Explore ${pl(at, 'ancient site')}`), [[1, 'Ancient history'], [10, 'Ruin hunter'], [25, 'Archaeologist']]),
  expTrack('street-art', 'spray-can', 'Street art', (at) => (at === 1 ? 'Seek out a street art spot' : `Seek out ${pl(at, 'street art spot')}`), [[1, 'Wall gazer'], [5, 'Street art fan'], [15, 'Mural hunter']]),
  expTrack('golf', 'land-plot', 'Golf', (at) => (at === 1 ? 'Play a round of golf' : `Play ${pl(at, 'round of golf', 'rounds of golf')}`), [[1, 'Tee off'], [5, 'Fairway finder'], [15, 'Course collector']]),
  expTrack('climbing', 'hand-grab', 'Climbing', (at) => (at === 1 ? 'Go climbing once' : `Go climbing ${at} times`), [[1, 'On the rocks'], [5, 'Rope team'], [15, 'Wall crawler']]),
  expTrack('adrenaline', 'wind', 'Adrenaline', (at) => (at === 1 ? 'Do a jump, zip line or skydive' : `Do ${pl(at, 'jump, zip line or skydive', 'jumps, zip lines or skydives')}`), [[1, 'Leap of faith'], [5, 'Daredevil'], [15, 'Adrenaline junkie']]),
  expTrack('horses', 'paw-print', 'Horse riding', (at) => (at === 1 ? 'Go horse riding once' : `Go horse riding ${at} times`), [[1, 'Saddle up'], [5, 'Trail rider'], [15, 'Horse whisperer']]),
  expTrack('fishing', 'fish-symbol', 'Fishing', (at) => (at === 1 ? 'Go fishing once' : `Go fishing ${at} times`), [[1, 'Gone fishing'], [5, 'Reel deal'], [15, 'Patient angler']]),
  expTrack('sailing', 'anchor', 'Sailing and boat trips', (at) => (at === 1 ? 'Go on a sailing or boat trip' : `Go on ${pl(at, 'sailing or boat trip')}`), [[1, 'Anchors aweigh'], [5, 'Crew member'], [15, 'Skipper']]),
  expTrack('northern-lights', 'sparkle', 'Northern lights', (at) => (at === 1 ? 'Go aurora hunting once' : `Go aurora hunting ${at} times`), [[1, 'Lights in the sky'], [3, 'Aurora chaser']]),
  expTrack('stargazing', 'telescope', 'Stargazing', (at) => (at === 1 ? 'Go stargazing once' : `Go stargazing ${at} times`), [[1, 'Star struck'], [3, 'Dark skies'], [10, 'Star chaser']]),
  expTrack('workshops', 'palette', 'Classes and workshops', (at) => (at === 1 ? 'Take a class or workshop' : `Take ${pl(at, 'class or workshop', 'classes or workshops')}`), [[1, 'Learn something'], [5, 'Hands on'], [15, 'Lifelong learner']]),
  expTrack('snow-days', 'dog', 'Snow days', (at) => (at === 1 ? 'Have a snow day (sledding, dog sledding, snowshoes...)' : `Have ${pl(at, 'snow day (sledding, dog sledding, snowshoes...)', 'snow days (sledding, dog sledding, snowshoes...)')}`), [[1, 'Snow day'], [5, 'Winter wonderland'], [15, 'Snow globe']]),
  expTrack('jungle', 'leafy-green', 'Jungles and rainforests', (at) => (at === 1 ? 'Explore a jungle or rainforest' : `Explore ${pl(at, 'jungle or rainforest', 'jungles or rainforests')}`), [[1, 'Into the jungle'], [3, 'Canopy walker'], [10, 'Rainforest ranger']]),
  expTrack('island-days', 'sun-medium', 'Island days', (at) => (at === 1 ? 'Visit an island' : `Visit ${pl(at, 'island')}`), [[1, 'Day on an island'], [10, 'Island regular'], [25, 'Barefoot regular']]),
  expTrack('volunteering', 'hand-heart', 'Volunteering', (at) => (at === 1 ? 'Give back once' : `Give back ${at} times`), [[1, 'Giving back'], [3, 'Good deeds'], [10, 'Changemaker']]),
  expTrack('shopping', 'shopping-bag', 'Shopping', (at) => (at === 1 ? 'Go on a shopping trip' : `Go on ${pl(at, 'shopping trip')}`), [[1, 'Retail therapy'], [10, 'Shop around'], [25, 'Born to shop']]),
  expTrack('karaoke', 'mic-vocal', 'Karaoke', (at) => (at === 1 ? 'Sing karaoke once' : `Sing karaoke ${at} times`), [[1, 'Mic drop'], [5, 'Power ballad']]),
  expTrack('wild-swimming', 'waves-ladder', 'Wild swimming', (at) => (at === 1 ? 'Swim in a cenote, rock pool or swimming hole' : `Swim in ${pl(at, 'cenote, rock pool or swimming hole', 'cenotes, rock pools or swimming holes')}`), [[1, 'Take the plunge'], [5, 'Wild swimmer'], [15, 'Water baby']]),
  expTrack('off-road', 'truck', 'Off-road', (at) => (at === 1 ? 'Go off-road once' : `Go off-road ${at} times`), [[1, 'Off the tarmac'], [5, 'Dust trail'], [15, 'Four-wheel drive']]),
  expTrack('tastings', 'candy', 'Tastings', (at) => (at === 1 ? 'Go to a chocolate, cheese or olive oil tasting' : `Go to ${pl(at, 'chocolate, cheese or olive oil tasting')}`), [[1, 'Sweet tooth'], [5, 'Taste buds'], [15, 'Connoisseur']]),
  expTrack('farms', 'wheat', 'Farms and orchards', (at) => (at === 1 ? 'Visit a farm, orchard or plantation' : `Visit ${pl(at, 'farm, orchard or plantation', 'farms, orchards or plantations')}`), [[1, 'Farm fresh'], [5, 'Pick your own'], [15, 'Country life']]),
  expTrack('race-day', 'medal', 'Races run', (at) => (at === 1 ? 'Run a race abroad (marathon, 10k, parkrun...)' : `Run ${pl(at, 'race abroad (marathon, 10k, parkrun...)', 'races abroad (marathon, 10k, parkrun...)')}`), [[1, 'Race day'], [5, 'Finisher'], [15, 'Running tourist']]),
  expTrack('wellness', 'flower', 'Wellness', (at) => (at === 1 ? 'Do a yoga, meditation or retreat session' : `Do ${pl(at, 'yoga, meditation or retreat session')}`), [[1, 'Deep breath'], [5, 'Zen mode'], [15, 'Inner peace']]),
  expTrack('film-locations', 'clapperboard', 'Film locations', (at) => (at === 1 ? 'Visit a film location or studio' : `Visit ${pl(at, 'film location or studio', 'film locations or studios')}`), [[1, 'On location'], [5, 'Set jetter'], [10, 'Movie buff']]),
  expTrack('ghost-tours', 'ghost', 'Spooky places', (at) => (at === 1 ? 'Visit a haunted place, crypt or catacomb' : `Visit ${pl(at, 'haunted place, crypt or catacomb', 'haunted places, crypts or catacombs')}`), [[1, 'Spooked'], [5, 'Ghost hunter'], [10, 'Things that go bump']]),
  expTrack('bridges', 'bridge', 'Famous bridges', (at) => (at === 1 ? 'Cross a bridge you set out to see' : `Cross ${pl(at, 'bridge you set out to see', 'bridges you set out to see')}`), [[1, 'Over troubled water'], [5, 'Bridge walker'], [15, 'Span collector']]),
  expTrack('cemeteries', 'tombstone', 'Cemeteries', (at) => (at === 1 ? 'Visit a famous cemetery' : `Visit ${pl(at, 'famous cemetery', 'famous cemeteries')}`), [[1, 'Rest in peace'], [5, 'Grave matters']]),
  expTrack('golden-hours', 'haze', 'Sunrise and sunset', (at) => (at === 1 ? 'Plan a sunrise or a sunset' : `Plan ${at} sunrises or sunsets`), [[1, 'Golden hour'], [10, 'Chasing light'], [25, 'Sun worshipper']]),
  expTrack('lakes', 'bird', 'Lakes', (at) => (at === 1 ? 'Spend time at a lake' : `Spend time at ${at} lakes`), [[1, 'Lakeside'], [5, 'Lake hopper'], [15, 'Land of lakes']]),
  expTrack('city-parks', 'tree-deciduous', 'City parks', (at) => (at === 1 ? 'Spend time in a city park' : `Spend time in ${pl(at, 'city park')}`), [[1, 'Walk in the park'], [10, 'Green space'], [25, 'Park life']]),

  // Collections
  ...SETS.map((s): Track => {
    const codes = s.codes.split(' ').filter((c) => countryByCode(c));
    return {
      id: `set-${s.id}`,
      group: 'collections',
      icon: SET_GLYPHS[s.id] ?? `map:${codes.join(' ')}`,
      title: s.name,
      // A region that is just its countries ("Spain and Portugal") reads as "Visit Spain and Portugal";
      // a named region lists its countries after a colon.
      goal: () =>
        /^[A-Z][^,]* and |^[A-Z].*, .* and /.test(s.region)
          ? `Visit ${s.region}`
          : `Visit every country in ${s.region}: ${codes.map((c) => countryByCode(c)!.name).join(', ')}`,
      // Bigger sets are harder: two countries is bronze, seven or more is gold.
      tiers: [{ at: codes.length, name: s.name, metal: codes.length <= 2 ? 0 : codes.length <= 4 ? 1 : codes.length <= 6 ? 2 : 3 }],
      value: (m) => codes.filter((c) => m.countries.has(c)).length,
    };
  }),

  // More of the world
  countTrack('landlocked', 'countries', 'lock', 'Landlocked countries', (m) => m.landlocked, (at) => (at === 1 ? 'Visit a country with no coastline' : `Visit ${at} countries with no coastline`), [[1, 'No coastline'], [5, 'Inland explorer'], [15, 'Far from the sea'], [30, 'Landlocked legend']]),
  countTrack('monarchies', 'countries', 'scroll', 'Kingdoms', (m) => m.monarchies, (at) => (at === 1 ? 'Visit a country with a king, queen or emir' : `Visit ${at} countries with a king, queen or emir`), [[1, 'Royal visit'], [10, 'Court circuit'], [25, 'Crown jewels'], [40, 'Many crowns']]),
  countTrack('alphabet', 'countries', 'case-upper', 'Country alphabet', (m) => m.letters, (at) => (at === 24 ? 'Visit a country for every letter that starts one (A to Z, no W or X)' : `Visit countries starting with ${at} different letters`), [[5, 'ABC'], [10, 'Spelling bee'], [18, 'Alphabet soup'], [24, 'A to Z']]),
  countTrack('time-zones', 'countries', 'clock', 'Time zones', (m) => m.zones, (at) => `Be in ${at} different time zones`, [[3, 'Time shifter'], [6, 'Zone hopper'], [12, 'Half the clock'], [18, 'Around the clock']]),
  { id: 'low-place', group: 'countries', icon: 'arrow-down-to-line', title: 'Below sea level', goal: () => 'Go below sea level (the Dead Sea, Death Valley...)', tiers: once('Below sea level', 2), value: (m) => m.lowPlace },
  countTrack('canada', 'countries', 'leaf', 'Canadian provinces', (m) => m.canada, (at) => (at === 13 ? 'Visit every Canadian province and territory' : `Visit ${at} Canadian provinces or territories`), [[3, 'True north'], [7, 'Sea to sea'], [13, 'All of Canada']]),
  countTrack('australia', 'countries', 'sun-dim', 'Australian states', (m) => m.australia, (at) => (at === 8 ? 'Visit every Australian state and territory' : `Visit ${at} Australian states or territories`), [[2, 'G’day'], [4, 'Outback bound'], [8, 'All of Australia']]),
  countTrack('new-country-years', 'countries', 'calendar-heart', 'Somewhere new every year', (m) => m.newCountryYears, (at) => `Visit a country you’d never been to, ${at} years in a row`, [[2, 'Fresh stamps'], [5, 'Always somewhere new'], [10, 'Decade of discovery']]),
  countTrack('dreams', 'countries', 'cloud-moon', 'Dream destinations', (m) => m.dreams, (at) => (at === 1 ? 'Go to one of the dream destinations on your profile' : `Go to ${at} of the dream destinations on your profile`), [[1, 'Dream come true'], [3, 'Wish granted'], [5, 'Living the dream']]),
  countTrack('natural-wonders', 'places', 'tree-pine', 'Natural wonders', (m) => m.naturalWonders, (at) => (at === 1 ? 'See a natural wonder of the world (Grand Canyon, Iguazu, Ha Long Bay...)' : `See ${at} natural wonders of the world`), [[1, 'Force of nature'], [4, 'Nature’s greatest'], [8, 'Wonders of nature']]),

  // More flying
  countTrack('jet-lag', 'flying', 'clock-alert', 'Jet lag', (m) => m.jetLag, (at) => `Fly somewhere that puts your body clock ${at} hours out`, [[5, 'Jet lag'], [8, 'Body clock reset'], [11, 'Upside-down day']]),
  countTrack('alliances', 'flying', 'link', 'Airline alliances', (m) => m.alliances, (at) => (at === 3 ? 'Fly with all three alliances: Star Alliance, oneworld and SkyTeam' : `Fly with airlines from ${at} alliances`), [[2, 'Alliance hopper'], [3, 'All three alliances']]),
  countTrack('mega-hubs', 'flying', 'tower-control', 'Mega hubs', (m) => m.megaHubs, (at) => (at === 10 ? 'Fly through all ten of the world’s busiest airports' : `Fly through ${at} of the world’s ten busiest airports`), [[3, 'Hub regular'], [6, 'Big hubs'], [10, 'Busiest ten']]),
  countTrack('dawn', 'flying', 'alarm-clock', 'Dawn departures', (m) => m.dawn, (at) => (at === 1 ? 'Take a flight that leaves before 7 am' : `Take ${at} flights that leave before 7 am`), [[1, 'Dawn patrol'], [10, 'First flight out'], [25, 'Before the sun']]),
  countTrack('flights-one-year', 'flying', 'calendar-sync', 'Flights in one year', (m) => m.flightsOneYear, (at) => `Take ${at} flights in one year`, [[12, 'Monthly flyer'], [24, 'Twice a month'], [50, 'Weekly flyer'], [100, 'Lives in the air']]),

  // More ways of getting there
  countTrack('great-railways', 'ways', 'ticket', 'Great railway journeys', (m) => m.railways, (at) => (at === 1 ? 'Ride one of the world’s great trains (Glacier Express, The Ghan...)' : `Ride ${at} of the world’s great trains`), [[1, 'Grand departure'], [3, 'Grand tour by rail'], [6, 'Legendary lines']]),
  countTrack('high-speed', 'ways', 'rocket', 'High-speed trains', (m) => m.highSpeed, (at) => (at === 1 ? 'Ride a high-speed train (Shinkansen, TGV, Eurostar...)' : `Ride ${at} high-speed trains`), [[1, 'Bullet train'], [5, 'Top speed'], [15, 'High-speed regular']]),
  countTrack('steam', 'ways', 'cloud', 'Steam and heritage trains', (m) => m.steam, (at) => (at === 1 ? 'Ride a steam or heritage train' : `Ride ${at} steam or heritage trains`), [[1, 'Full steam'], [3, 'Heritage line'], [6, 'Steam buff']]),
  countTrack('border-boats', 'ways', 'life-buoy', 'Borders by boat', (m) => m.borderBoats, (at) => (at === 1 ? 'Take a boat from one country to another' : `Take boats between countries ${at} times`), [[1, 'Sea border'], [3, 'Ferry hopper'], [10, 'Port to port']]),

  // More road trips
  countTrack('famous-drives', 'road', 'map', 'Famous drives', (m) => m.famousDrives, (at) => (at === 1 ? 'Drive one of the world’s famous roads (Route 66, Ring Road...)' : `Drive ${at} of the world’s famous roads`), [[1, 'Windows down'], [3, 'Great drives'], [6, 'Legendary roads']]),
  countTrack('left-driving', 'road', 'arrow-left-right', 'Driving on the left', (m) => m.leftCountries, (at) => (at === 1 ? 'Drive in a country that drives on the left' : `Drive in ${at} countries that drive on the left`), [[1, 'Wrong side of the road'], [3, 'Keep left'], [6, 'Left-hand regular']]),

  // More trips
  countTrack('domestic', 'trips', 'signpost-big', 'Trips at home', (m) => m.domestic, (at) => `Take ${pl(at, 'trip')} in your home country`, [[1, 'Close to home'], [10, 'Know your own country'], [25, 'Home ground'], [50, 'Homegrown traveller']]),
  countTrack('holidays', 'trips', 'calendar-fold', 'Holidays away', (m) => m.holidays, (at) => (at === 5 ? 'Be away on Valentine’s, St Patrick’s, the Fourth of July, Halloween and Thanksgiving' : (at === 1 ? 'Be away on a holiday (Valentine’s, Halloween...)' : `Be away on ${at} different holidays (Valentine’s, Halloween...)`)), [[1, 'Holiday away'], [3, 'Holiday hopper'], [5, 'Every holiday away']]),
  countTrack('winter-sun', 'trips', 'sun-snow', 'Winter sun', (m) => m.winterSun, (at) => (at === 1 ? 'Leave in winter (December to February) for the tropics or the south' : `Head for winter sun ${at} times`), [[1, 'Winter sun'], [5, 'Snowbird'], [10, 'Endless summer']]),
  countTrack('all-nights', 'trips', 'clipboard-check', 'Every night sorted', (m) => m.allNights, (at) => (at === 1 ? 'Take a trip with a place to stay on every night' : `Take ${at} trips with a place to stay on every night`), [[1, 'Every night sorted'], [10, 'Well organised'], [25, 'Nothing left to chance']]),
  countTrack('celebrations', 'trips', 'cake', 'Celebration trips', (m) => m.celebrations, (at) => (at === 1 ? 'Take a trip for a big occasion (honeymoon, birthday, wedding...)' : `Take ${at} trips for big occasions`), [[1, 'Something to celebrate'], [3, 'Cheers to that'], [10, 'Life of the party']]),
  countTrack('work-trips', 'trips', 'briefcase', 'Work trips', (m) => m.work, (at) => (at === 1 ? 'Take a work trip (a conference, client visit or offsite)' : `Take ${at} work trips`), [[1, 'On the clock'], [10, 'Expense report'], [25, 'Corporate nomad']]),

  // More stays
  countTrack('resorts', 'places', 'tree-palm', 'Resorts', (m) => m.resorts, (at) => `Stay at ${pl(at, 'resort')}`, [[1, 'Resort life'], [5, 'Poolside'], [15, 'All-inclusive']]),
  countTrack('collection-hotels', 'places', 'album', 'Collection hotels', (m) => m.collection, (at) => (at === 1 ? 'Stay at a one-off hotel from a collection brand (Autograph, Curio...)' : `Stay at ${at} collection-brand hotels`), [[1, 'One of a kind'], [5, 'Boutique taste'], [15, 'Collector’s edition']]),
  countTrack('unusual-stays', 'places', 'tent-tree', 'Unusual stays', (m) => m.unusual, (at) => (at === 1 ? 'Sleep somewhere unusual (a treehouse, igloo, ryokan, houseboat...)' : `Sleep in ${at} different kinds of unusual stay`), [[1, 'Unusual stay'], [3, 'Odd places to sleep'], [6, 'Slept everywhere']]),

  // Points and miles (plans marked "Paid with points" or "Free night" on their price)
  countTrack('award-flights', 'points', 'award', 'Award flights', (m) => m.awardFlights, (at) => (at === 1 ? 'Fly on a ticket paid with miles' : `Fly ${at} flights paid with miles`), [[1, 'First award seat'], [5, 'Miles at work'], [15, 'Award regular'], [40, 'Sweet spot hunter']]),
  countTrack('points-nights', 'points', 'key-round', 'Nights on points', (m) => m.pointsNights, (at) => (at === 1 ? 'Stay a night paid with points' : `Stay ${at} nights paid with points`), [[1, 'Night on points'], [10, 'Points sleeper'], [30, 'Month on points'], [100, 'Points resident']]),
  countTrack('free-nights', 'points', 'gem', 'Free night certificates', (m) => m.freeNights, (at) => (at === 1 ? 'Use a free night certificate' : `Use ${at} free night certificates`), [[1, 'On the house'], [3, 'Anniversary perk'], [10, 'Certificate collector']]),
  countTrack('points-spent', 'points', 'coins', 'Points redeemed', (m) => m.pointsSpent, (at) => `Redeem ${n(at)} points or miles on trips`, [[25_000, 'Cashing in'], [100_000, 'Six-figure redemption'], [500_000, 'Half a million points'], [1_000_000, 'Points millionaire']]),

  // Friends and sharing
  countTrack('trip-host', 'community', 'door-open', 'Trip host', (m) => m.social.hosted, (at) => (at === 1 ? 'Have a friend say yes to a trip you planned' : `Have ${at} different friends say yes to trips you planned`), [[1, 'Host'], [5, 'Open house'], [10, 'Full table'], [20, 'Grand host']]),
  countTrack('travel-crew', 'community', 'users-round', 'Travel crew', (m) => m.social.crew, (at) => `Have ${pl(at, 'travel friend')}`, [[3, 'Small crew'], [10, 'Good company'], [25, 'Big crew'], [50, 'Friends worldwide']]),
  countTrack('inspiration', 'community', 'lightbulb', 'Inspiration', (m) => m.social.inspiration, (at) => `Get ${pl(at, 'like, save or copy', 'likes, saves or copies')} on what you share`, [[5, 'Inspiration'], [25, 'Trendsetter'], [100, 'Blueprint'], [500, 'Travel muse'], [1000, 'Travel guru']]),
  countTrack('local-expert', 'community', 'map-pin-house', 'Local expert', (m) => m.social.homeVotes, (at) => `Vote on ${pl(at, 'place')} in your home city`, [[5, 'Local'], [25, 'Local insider'], [100, 'Local expert']]),
  countTrack('group-decider', 'community', 'vote', 'Group decider', (m) => m.social.decided, (at) => (at === 1 ? 'Settle a group poll or date grid on a trip you planned' : `Settle ${at} group polls or date grids on trips you planned`), [[1, 'Tie breaker'], [5, 'Consensus builder'], [15, 'Group decider']]),
  countTrack('storyteller', 'community', 'book-open', 'Storyteller', (m) => m.social.stories, (at) => `Show ${pl(at, 'journal note')} on your trips`, [[1, 'Storyteller'], [10, 'Travel diarist'], [50, 'Travel writer']]),
  countTrack('your-say', 'community', 'thumbs-up', 'Your say', (m) => m.social.votesCast, (at) => `Vote 👍 or 👎 on ${pl(at, 'plan')} in friends’ trips`, [[1, 'Your say'], [25, 'Voice of the group'], [100, 'Every vote counts']]),
  countTrack('group-chat', 'community', 'messages-square', 'Group chat', (m) => m.social.chat, (at) => `Send ${pl(at, 'message')} in trip chats`, [[10, 'Chatty'], [100, 'Group chat regular'], [500, 'Chief chatter']]),
  countTrack('wish-list', 'community', 'bookmark', 'Wish list', (m) => m.social.saved, (at) => `Save ${pl(at, 'place, list or city', 'places, lists or cities')} for later`, [[10, 'Saved for later'], [50, 'Wish list'], [200, 'Dream board']]),
  countTrack('paper-trail', 'community', 'paperclip', 'Paper trail', (m) => m.social.files, (at) => `Add ${pl(at, 'ticket or file', 'tickets or files')} to your plans`, [[1, 'Paper trail'], [25, 'Filed away'], [100, 'Document keeper']]),
  countTrack('forwarded', 'community', 'mail', 'Forwarded bookings', (m) => m.social.imports, (at) => `Forward ${pl(at, 'booking email')} into your trips`, [[1, 'Forwarded'], [10, 'Inbox to itinerary'], [50, 'Hands-free planner']]),
  countTrack('todos-done', 'community', 'square-check', 'To-dos done', (m) => m.social.todos, (at) => `Tick off ${pl(at, 'trip to-do')}`, [[5, 'Ticked off'], [25, 'Getting it done'], [100, 'To-do champion']]),
  countTrack('photo-contributor', 'community', 'image-plus', 'Photo contributor', (m) => m.social.photos, (at) => `Have ${pl(at, 'place photo')} you sent go live`, [[1, 'Snapshot'], [10, 'Photo contributor'], [50, 'Picture perfect']]),
  { id: 'profile', group: 'community', icon: 'id-card', title: 'Profile', goal: () => 'Fill in your profile: photo, bio, home city, home airport and travel styles', tiers: once('All about me', 0), value: (m) => m.profileDone },
  countTrack('public-trips', 'community', 'share-2', 'Trips shared', (m) => m.social.publicTrips, (at) => `Share ${pl(at, 'public trip')}`, [[1, 'Show and tell'], [5, 'Open book'], [10, 'Trip archive'], [25, 'Trip library']]),
  countTrack('copied', 'community', 'book-copy', 'Trips you copied', (m) => m.social.copied, (at) => (at === 1 ? 'Copy someone’s trip to start your own' : `Copy ${at} trips to start your own`), [[1, 'Borrowed a plan'], [5, 'Good taste'], [15, 'Remix artist']]),
  countTrack('lists', 'community', 'list', 'Lists made', (m) => m.social.lists, (at) => `Make ${pl(at, 'public list')}`, [[1, 'List maker'], [5, 'Tastemaker'], [10, 'Guidebook'], [25, 'Encyclopedia']]),
  countTrack('list-places', 'community', 'list-checks', 'Places in your lists', (m) => m.social.listPlaces, (at) => `Put ${pl(at, 'place')} in your public lists`, [[10, 'Curator’s eye'], [50, 'Little black book'], [100, 'Local legend'], [250, 'Walking guidebook']]),
  countTrack('helped', 'community', 'hand-helping', 'Helping friends plan', (m) => m.social.helped, (at) => `Add ${pl(at, 'plan')} to friends’ trips`, [[1, 'Helping hand'], [10, 'Co-pilot'], [50, 'Trip whisperer'], [100, 'Planning partner']]),
  countTrack('most-plans', 'community', 'scroll-text', 'Detailed planner', (m) => m.social.mostPlans, (at) => `Put ${at} plans on one trip`, [[20, 'Well planned'], [50, 'Every detail'], [100, 'Hour by hour']]),
];

/** Spreads a track's levels over the five finishes: the first is bronze, the last diamond (or platinum). */
function metalOf(tier: Tier, i: number, count: number): Metal {
  if (tier.metal !== undefined) return tier.metal;
  if (count === 1) return 2;
  const top = count >= 5 ? 4 : 3;
  return Math.round((i / (count - 1)) * top) as Metal;
}

/**
 * Mistakes in the badge list that would show up as odd level ladders: levels out of order (a bigger number
 * listed before a smaller one), two levels at nearly the same number, finishes that step down, and repeated
 * ids, titles, level names or icons. Empty when all is well. Checked by scripts/check-badges.mjs.
 */
export function badgeProblems(): string[] {
  const out: string[] = [];
  const seen = (what: string, xs: string[]) => {
    const dup = xs.filter((x, i) => xs.indexOf(x) !== i);
    for (const x of new Set(dup)) out.push(`Repeated ${what}: ${x}`);
  };
  for (const t of TRACKS) {
    t.tiers.forEach((tier, i) => {
      if (i === 0) return;
      const prev = t.tiers[i - 1];
      if (!(tier.at > prev.at)) out.push(`${t.id}: "${tier.name}" (${tier.at}) is not above "${prev.name}" (${prev.at})`);
      else if (prev.at > 0 && tier.at / prev.at < 1.05) out.push(`${t.id}: "${prev.name}" (${prev.at}) and "${tier.name}" (${tier.at}) are almost the same`);
      if (metalOf(tier, i, t.tiers.length) < metalOf(prev, i - 1, t.tiers.length)) out.push(`${t.id}: "${tier.name}" has a lower finish than "${prev.name}"`);
    });
  }
  seen('id', TRACKS.map((t) => t.id));
  seen('title', TRACKS.map((t) => t.title));
  seen('level name', TRACKS.flatMap((t) => t.tiers.map((x) => x.name)));
  seen('icon', TRACKS.map((t) => String(t.icon)).filter((i) => !i.startsWith('map:')));
  return out;
}

/** How many badges there are (250). Levels are steps within a badge, not badges of their own. */
export const BADGE_TOTAL = TRACKS.length;
/** Every level of every badge, for the profile's "levels" count. */
export const LEVEL_TOTAL = TRACKS.reduce((s, t) => s + t.tiers.length, 0);
/** Points for every level of every track. */
export const MAX_POINTS = TRACKS.reduce((s, t) => s + t.tiers.reduce((x, tier, i) => x + METAL_POINTS[metalOf(tier, i, t.tiers.length)], 0), 0);

const today = () => new Date().toISOString().slice(0, 10);

/**
 * Every badge for a traveller, earned or not, with progress to the next level. `trips` and `items` are the
 * ones the viewer may see, the same as for travelSummary. `km` formats a distance in the viewer's units.
 */
export function badgeReport(
  user: User,
  trips: Trip[],
  items: ItineraryItem[],
  km: (km: number) => string,
  social: Social = NO_SOCIAL,
  on = today(),
): BadgeReport {
  const past = pastTrips(trips, on).reverse(); // oldest first, so levels can be dated
  const hidden = new Set((user.countriesHidden ?? []).map((c) => c.toUpperCase()));
  const homeCode = airportByCode(user.homeAirport)?.country?.toUpperCase();
  const homeAt = airportCoords(user.homeAirport);
  const stats = past.map((t) => {
    const st = tripStat(t, items.filter((i) => i.tripId === t.id), homeCode, user.id);
    // Countries the traveller marked as wrong don't count anywhere.
    st.countries = st.countries.filter((c) => !hidden.has(c));
    st.islands = st.islands.filter((c) => !hidden.has(c));
    st.continents = [...new Set(st.countries.map((c) => countryByCode(c)?.continent).filter((c): c is Continent => !!c))];
    return st;
  });
  const profile = (user.countriesVisited ?? []).filter((c) => countryByCode(c)).map((c) => c.toUpperCase());

  // Work out each track's value after every trip, so each level knows the trip that reached it.
  const steps: Metrics[] = [];
  const about: About = {
    dreams: user.dreamDestinations ?? [],
    profileDone: !!(user.avatarUrl && user.bio?.trim() && user.homeCity && user.homeAirport && user.travelStyles?.length),
    homeNorth: !homeAt || homeAt[0] > 23.44,
  };
  for (let k = 0; k <= stats.length; k++) steps.push(metrics(profile, stats.slice(0, k), past.slice(0, k), social, homeAt, about));
  const final = steps[steps.length - 1];

  const tracks: BadgeTrack[] = TRACKS.map((t) => {
    const value = t.value(final);
    const badges = t.tiers.map((tier, i): Badge => {
      const earned = value >= tier.at;
      let earnedOn: string | undefined;
      if (earned) {
        const k = steps.findIndex((m) => t.value(m) >= tier.at);
        earnedOn = k > 0 ? stats[k - 1].end : undefined;
      }
      return {
        key: `${t.id}-${tier.at}`,
        trackId: t.id,
        name: tier.name,
        goal: t.goal(tier.at, km),
        metal: metalOf(tier, i, t.tiers.length),
        level: i + 1,
        levels: t.tiers.length,
        icon: t.icon,
        group: t.group,
        earned,
        earnedOn,
      };
    });
    const nextIndex = badges.findIndex((b) => !b.earned);
    const topIndex = (nextIndex === -1 ? badges.length : nextIndex) - 1;
    return {
      id: t.id,
      title: t.title,
      group: t.group,
      icon: t.icon,
      value,
      unit: t.unit ?? 'count',
      badges,
      top: topIndex >= 0 ? badges[topIndex] : undefined,
      next: nextIndex >= 0 ? badges[nextIndex] : undefined,
      nextAt: nextIndex >= 0 ? t.tiers[nextIndex].at : undefined,
    };
  });
  const earned = tracks.flatMap((t) => t.badges.filter((b) => b.earned));
  const recent = [...earned].sort((a, b) => (b.earnedOn ?? '').localeCompare(a.earnedOn ?? '') || b.metal - a.metal);
  const points = earned.reduce((sum, b) => sum + METAL_POINTS[b.metal], 0);
  const badgesEarned = tracks.filter((t) => t.top).length;
  return { tracks, earned, badgesEarned, total: BADGE_TOTAL, recent, points, rank: rankFor(points) };
}

/** How far along the next level is, 0 to 1. */
export function progressOf(t: BadgeTrack): number {
  if (!t.next || !t.nextAt) return 1;
  const prev = t.top ? TRACKS.find((x) => x.id === t.id)!.tiers[t.top.level - 1].at : 0;
  return Math.max(0, Math.min(1, (t.value - prev) / (t.nextAt - prev)));
}

/** "12 of 25" or "61,200 of 100,000 miles". */
export function progressLabel(t: BadgeTrack, km: (km: number) => string): string {
  if (!t.nextAt) return 'All levels earned';
  if (t.unit === 'km') return `${km(t.value).split(' ')[0]} of ${km(t.nextAt)}`;
  if (t.unit === 'm') return `${n(Math.round(t.value))} of ${n(t.nextAt)} m`;
  return `${n(Math.floor(t.value))} of ${n(t.nextAt)}`;
}

/**
 * The tracks closest to their next level, for "Almost there" on your own profile: skips tracks you've not
 * started where the first level is far off.
 */
export function nextUp(report: BadgeReport, count = 3): BadgeTrack[] {
  return report.tracks
    .filter((t) => t.next && t.value > 0)
    .sort((a, b) => progressOf(b) - progressOf(a))
    .slice(0, count);
}

/** Tracks that say the most about a traveller, shown first on a profile when they have a level. */
const HEADLINE = ['countries', 'continents', 'distance', 'flights', 'trips', 'cities'];

/**
 * The badges to show on a profile: the highest level of each track, the headline tracks first (countries,
 * continents, distance...), then the rest by finish and how recent.
 */
export function showcase(report: BadgeReport): Badge[] {
  const rank = (b: Badge) => (HEADLINE.includes(b.trackId) ? HEADLINE.indexOf(b.trackId) : HEADLINE.length);
  return report.tracks
    .map((t) => t.top)
    .filter((b): b is Badge => !!b)
    .sort((a, b) => rank(a) - rank(b) || b.metal - a.metal || (b.earnedOn ?? '').localeCompare(a.earnedOn ?? ''));
}
