import { CAPITALS, ICONS, MEGACITIES, WONDERS } from './capitals-data';
import { COUNTRIES, countryByCode, countryByName } from './countries';
import { tripFacts } from './explore';
import { norm, placeOf } from './geo';
import type { Continent } from './places';
import { airportByCode } from './flight-times';
import { airportCoords, flightsOf, isUnCountry, nightsAway, pastTrips, UN_COUNTRIES, type FlightLegStat } from './travel-stats';
import type { ItineraryItem, Trip, User } from './types';

/**
 * Travel badges: things people earn from where they've been, worked out from their trips (no table of
 * awards, so nothing to keep in sync and nothing to run). The same rules as the profile's travel numbers
 * (travel-stats.ts): only trips that have ended count, plus the countries ticked on the profile, and
 * visitors see badges from the trips they can already see.
 *
 * Most badges are tracks with levels (10 countries, then 25, then 50...). Each level is its own badge, so
 * the catalogue runs to a couple of hundred. A level's "earned" date is when the trip that got you there
 * ended; levels reached from profile countries alone have no date.
 */

export type BadgeGroup = 'countries' | 'flying' | 'ways' | 'trips' | 'company' | 'places' | 'collections' | 'community';
export const BADGE_GROUPS: { id: BadgeGroup; title: string; blurb: string }[] = [
  { id: 'countries', title: 'Countries and continents', blurb: 'How much of the world you’ve seen' },
  { id: 'flying', title: 'In the air', blurb: 'Distance, flights, airports and airlines' },
  { id: 'ways', title: 'Getting around', blurb: 'Trains, boats, buses, road trips and hikes' },
  { id: 'trips', title: 'Trips and time away', blurb: 'How often, how long and when' },
  { id: 'company', title: 'Travel company', blurb: 'Who you go with, or going alone' },
  { id: 'places', title: 'Cities, stays and things to do', blurb: 'Where you went once you got there' },
  { id: 'collections', title: 'Collections', blurb: 'Every country in a region' },
  { id: 'community', title: 'Community', blurb: 'Trips, lists and followers on getmethere' },
];

/** Five finishes, from first steps to the rarest. The UI turns them into quiet colours. */
export type Metal = 0 | 1 | 2 | 3 | 4;
export const METAL_NAMES = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond'] as const;

export type BadgeIcon =
  | 'globe' | 'map' | 'snowflake' | 'flag' | 'plane' | 'landing' | 'ticket' | 'route' | 'repeat' | 'equator' | 'clock'
  | 'luggage' | 'moon' | 'train' | 'ship' | 'bus' | 'car' | 'footprints' | 'tent' | 'bed' | 'heart' | 'copy' | 'list' | 'island' | 'arrowUp' | 'arrowDown' | 'gift' | 'zap' | 'user' | 'museum' | 'utensils' | 'waves' | 'compass' | 'calendar' | 'sun' | 'users' | 'sparkles' | 'building' | 'pin' | 'star' | 'mountain';

type Tier = { at: number; name: string; metal?: Metal };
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
  /** Progress reads as "12 of 25" (default) or as a distance. */
  unit?: 'count' | 'km';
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
  unit: 'count' | 'km';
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
  earned: Badge[];
  total: number;
  /** Earned levels, most recent first (profile-only ones last). */
  recent: Badge[];
  /** Points from earned levels (rarer finishes are worth more) and the traveller rank they reach. */
  points: number;
  rank: Rank;
};

/** A traveller rank: reached at `at` points; `next` is the one after (none at the top). */
export type Rank = { level: number; name: string; at: number; next?: { name: string; at: number } };

/** Points per level by finish: bronze 1, silver 2, gold 3, platinum 5, diamond 8. */
const METAL_POINTS = [1, 2, 3, 5, 8];

/** Ranks by points: the first few come quickly, the top takes a lifetime of travel. */
export const RANKS: { name: string; at: number }[] = [
  { name: 'Newcomer', at: 0 },
  { name: 'Stroller', at: 5 },
  { name: 'Roamer', at: 15 },
  { name: 'Rover', at: 30 },
  { name: 'Pathfinder', at: 60 },
  { name: 'Trailblazer', at: 100 },
  { name: 'Navigator', at: 160 },
  { name: 'Jet-setter', at: 240 },
  { name: 'Nomad', at: 350 },
  { name: 'Odyssey', at: 500 },
  { name: 'Legend', at: 700 },
];

export function rankFor(points: number): Rank {
  let i = 0;
  while (i + 1 < RANKS.length && points >= RANKS[i + 1].at) i++;
  return { level: i + 1, name: RANKS[i].name, at: RANKS[i].at, next: RANKS[i + 1] };
}

/** How far to the next rank, 0 to 1. */
export const rankProgress = (r: Rank, points: number) => (r.next ? Math.min(1, (points - r.at) / (r.next.at - r.at)) : 1);

// ---------------------------------------------------------------------------------------------------------
// What each trip adds, worked out once, then added up trip by trip so every level knows when it was reached.

type TripStat = {
  end: string;
  year: string;
  countries: string[];
  cities: string[];
  places: string[];
  legs: FlightLegStat[];
  /** Coordinates of everywhere the trip went (airports flown through and the cities' airports). */
  points: [number, number][];
  nights: number;
  months: number[];
  people: number;
  /** Everyone else on the trip who was going. */
  companions: string[];
  newYear: boolean;
  christmas: boolean;
  leapDay: boolean;
  /** Travel and activity plans by kind: train legs, ferries, hikes, hotels... */
  kinds: Record<string, number>;
  cruise: boolean;
  roadTrip: boolean;
  redEyes: number;
  abroad: boolean;
  international: boolean;
  islands: string[];
  /** Days between making the trip and leaving. */
  leadDays: number;
  /** Wonders and famous sights found in the trip's plans, by name. */
  sights: string[];
};

const MI = 1.609344;

/** City keys (as placeOf gives them: c:CC:name) for capitals and megacities. */
const cityKeys = (list: string) => new Set(list.split(',').map((e) => `c:${e.slice(0, 2)}:${norm(e.slice(3))}`));
const CAPITAL_KEYS = cityKeys(CAPITALS);
const MEGACITY_KEYS = cityKeys(MEGACITIES);
/** City-states: visiting the country is visiting the capital. */
const CITY_STATES = ['SG', 'MC', 'SM', 'VA', 'LU', 'DJ', 'KW'];

/** Sovereign island nations (UN members on islands, including shared islands like Ireland or Haiti). */
const ISLANDS = new Set(
  'AG BS BB BH CV KM CU CY DM DO FJ GD HT IS ID IE JP JM KI MG MV MT MH MU FM NR NZ PW PG PH KN LC VC WS ST SC SG SB LK TO TT TV VU GB TL'.split(' '),
);
const parse = (d: string) => Date.parse(`${d}T00:00:00Z`);

/** Wonders and icons named in a trip's plans (the title, the place, or where it is). */
function sightsIn(items: ItineraryItem[]): string[] {
  const text = items
    .filter((i) => i.day && !i.details.idea && i.category !== 'travel')
    .map((i) => `${i.title} ${i.details.placeName ?? ''} ${i.details.location ?? ''}`.toLowerCase())
    .join(' | ');
  return [...WONDERS, ...ICONS].filter((w) => w.match.test(text)).map((w) => w.name);
}

function tripStat(t: Trip, items: ItineraryItem[], home: string | undefined): TripStat {
  const facts = tripFacts(t, items);
  const countries = [...new Set(facts.countries.map((n) => countryByName(n)?.code).filter((c): c is string => !!c))];
  const cities: string[] = [];
  const points: [number, number][] = [];
  for (const text of facts.places) {
    const place = placeOf(text);
    if (!place) continue;
    if (place.kind === 'city' && !cities.includes(place.key)) cities.push(place.key);
    const at = place.keys.filter((k) => k.startsWith('a:')).map((k) => airportCoords(k.slice(2))).find((c) => !!c);
    if (at) points.push(at);
  }
  const legs = flightsOf(items);
  for (const l of legs) for (const c of [airportCoords(l.from), airportCoords(l.to)]) if (c) points.push(c);
  const places = items
    .filter((i) => (i.category === 'activity' || i.category === 'stay') && i.day && !i.details.idea)
    .map((i) => i.details.googlePlaceId ?? (i.details.placeName ?? i.title).trim().toLowerCase());
  const kinds: Record<string, number> = {};
  for (const i of items) if (i.day && !i.details.idea) kinds[`${i.category}:${i.subtype}`] = (kinds[`${i.category}:${i.subtype}`] ?? 0) + 1;
  // Members who said no don't count; older trips without RSVPs count everyone.
  const companions = t.members ? t.members.filter((m) => m.rsvp !== 'no' && m.rsvp !== 'invited').map((m) => m.userId) : [...(t.memberIds ?? [])];
  const start = t.startDate!;
  const end = t.endDate ?? start;
  const months = new Set<number>();
  for (let d = parse(start); d <= parse(end) && months.size < 12; d += 86_400_000 * 7) months.add(new Date(d).getUTCMonth());
  months.add(Number(end.slice(5, 7)) - 1);
  return {
    end,
    year: start.slice(0, 4),
    countries,
    cities,
    places: [...new Set(places)],
    legs,
    points,
    nights: Math.max(0, Math.round((parse(end) - parse(start)) / 86_400_000)),
    months: [...months],
    people: 1 + companions.length,
    companions,
    newYear: start.slice(0, 4) !== end.slice(0, 4),
    christmas: [...new Set([start.slice(0, 4), end.slice(0, 4)])].some((y) => `${y}-12-25` >= start && `${y}-12-25` <= end),
    leapDay: [...new Set([start.slice(0, 4), end.slice(0, 4)])].some((y) => Number(y) % 4 === 0 && `${y}-02-29` >= start && `${y}-02-29` <= end),
    kinds,
    cruise: items.some((i) => /\bcruise/i.test(`${i.title} ${i.details.placeName ?? ''}`) && (i.category === 'travel' || i.category === 'stay')),
    roadTrip: (kinds['travel:car'] ?? 0) >= 2 || ((kinds['other:car-rental'] ?? 0) >= 1 && (kinds['travel:car'] ?? 0) >= 1) || (kinds['other:car-rental'] ?? 0) >= 1,
    redEyes: items.filter((i) => i.category === 'travel' && i.subtype === 'flight' && i.time && (i.time >= '21:00' || i.time < '03:00') && i.details.endDay && i.day && i.details.endDay > i.day).length,
    abroad: !!home && countries.some((c) => c !== home),
    international: legs.some((l) => {
      const a = airportByCode(l.from)?.country;
      const b = airportByCode(l.to)?.country;
      return !!a && !!b && a !== b;
    }),
    islands: countries.filter((c) => ISLANDS.has(c)),
    sights: sightsIn(items),
    leadDays: Math.round((parse(start) - Date.parse(t.createdAt.slice(0, 10) + 'T00:00:00Z')) / 86_400_000),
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
  polar: number;
  roundTheWorldTrip: number;
  trips: number;
  nights: number;
  longestTrip: number;
  tripsInYear: number;
  years: number;
  months: number;
  weekends: number;
  groupTrips: number;
  newYear: number;
  countriesOneTrip: number;
  countriesOneYear: number;
  cities: number;
  citiesOneTrip: number;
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
  redEyes: number;
  abroad: number;
  international: number;
  christmas: number;
  leapDay: number;
  streak: number;
  planAhead: number;
  lastMinute: number;
  biggestGroup: number;
  buddies: number;
  solo: number;
  sameFriend: number;
  capitals: number;
  megacities: number;
  wonders: number;
  icons: number;
  social: Social;
};

/** Community numbers for the Community badges (not tied to trips having ended). */
export type Social = { followers: number; lists: number; publicTrips: number; likes: number; copies: number };
const NO_SOCIAL: Social = { followers: 0, lists: 0, publicTrips: 0, likes: 0, copies: 0 };

/** Community numbers from someone's own public trips, public lists and followers. */
export function socialOf(userId: string, trips: Trip[], followers: number, lists: { ownerId: string; visibility: string }[]): Social {
  const own = trips.filter((t) => t.ownerId === userId && t.visibility === 'public');
  return {
    followers,
    lists: lists.filter((l) => l.ownerId === userId && l.visibility === 'public').length,
    publicTrips: own.length,
    likes: own.reduce((s, t) => s + (t.likes ?? 0), 0),
    copies: own.reduce((s, t) => s + (t.copies ?? 0), 0),
  };
}

/** The ways of getting around counted for "Every way there". */
const MODES = ['travel:flight', 'travel:train', 'travel:bus', 'travel:car', 'travel:ferry', 'activity:hike'];

function metrics(profileCountries: string[], stats: TripStat[], trips: Trip[], social: Social): Metrics {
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
    if (Math.sign(a[0]) !== Math.sign(b[0])) equator = 1;
    // The short way round crosses 180° when the two longitudes are more than half the world apart.
    if (Math.abs(a[1] - b[1]) > 180) dateLine = 1;
  }
  const points = stats.flatMap((s) => s.points);
  const north = points.some((p) => p[0] > 0);
  const south = points.some((p) => p[0] < 0);
  const east = points.some((p) => p[1] > 0);
  const west = points.some((p) => p[1] < 0);
  const perYear = new Map<string, TripStat[]>();
  for (const s of stats) perYear.set(s.year, [...(perYear.get(s.year) ?? []), s]);
  const yearCountries = [...perYear.values()].map((ss) => new Set(ss.flatMap((s) => s.countries)).size);
  return {
    countries,
    un: [...countries].filter(isUnCountry).length,
    continents,
    byContinent,
    km: legs.reduce((sum, l) => sum + (l.km ?? 0), 0),
    flights: legs.length,
    airports: new Set(legs.flatMap((l) => [l.from, l.to]).filter(Boolean)).size,
    airlines: new Set(legs.map((l) => l.airline).filter(Boolean)).size,
    longestFlightKm: Math.max(0, ...legs.map((l) => l.km ?? 0)),
    routeRepeat: Math.max(0, ...routes.values()),
    equator,
    dateLine,
    polar: points.some((p) => Math.abs(p[0]) >= 66.56) ? 1 : 0,
    roundTheWorldTrip: stats.some((s) => s.legs.reduce((sum, l) => sum + (l.km ?? 0), 0) >= 40_075) ? 1 : 0,
    trips: stats.length,
    nights: nightsAway(trips),
    longestTrip: Math.max(0, ...stats.map((s) => s.nights)),
    tripsInYear: Math.max(0, ...[...perYear.values()].map((ss) => ss.length)),
    years: perYear.size,
    months: new Set(stats.flatMap((s) => s.months)).size,
    weekends: stats.filter((s) => s.nights >= 1 && s.nights <= 3).length,
    groupTrips: stats.filter((s) => s.people >= 3).length,
    newYear: stats.filter((s) => s.newYear).length,
    countriesOneTrip: Math.max(0, ...stats.map((s) => s.countries.length)),
    countriesOneYear: Math.max(0, ...yearCountries),
    cities: new Set(stats.flatMap((s) => s.cities)).size,
    citiesOneTrip: Math.max(0, ...stats.map((s) => s.cities.length)),
    places: new Set(stats.flatMap((s) => s.places)).size,
    hemispheres: (north && south ? 1 : 0) + (east && west ? 1 : 0),
    north: Math.max(0, ...points.map((p) => p[0])),
    south: Math.max(0, ...points.map((p) => -p[0])),
    tropics: points.some((p) => Math.abs(p[0]) <= 23.44) ? 1 : 0,
    islands: new Set([...countries].filter((c) => ISLANDS.has(c))).size,
    kind: (k) => stats.reduce((sum, st) => sum + (st.kinds[k] ?? 0), 0),
    modes: MODES.filter((k) => stats.some((st) => st.kinds[k])).length,
    modesOneTrip: Math.max(0, ...stats.map((st) => MODES.filter((k) => st.kinds[k]).length)),
    cruises: stats.filter((st) => st.cruise).length,
    roadTrips: stats.filter((st) => st.roadTrip).length,
    redEyes: stats.reduce((sum, st) => sum + st.redEyes, 0),
    abroad: stats.some((st) => st.abroad) ? 1 : 0,
    international: stats.some((st) => st.international) ? 1 : 0,
    christmas: stats.some((st) => st.christmas) ? 1 : 0,
    leapDay: stats.some((st) => st.leapDay) ? 1 : 0,
    streak: longestRun([...perYear.keys()].map(Number)),
    planAhead: stats.some((st) => st.leadDays >= 180) ? 1 : 0,
    lastMinute: stats.some((st) => st.leadDays >= 0 && st.leadDays <= 7) ? 1 : 0,
    biggestGroup: Math.max(0, ...stats.map((st) => st.people - 1)),
    buddies: new Set(stats.flatMap((st) => st.companions)).size,
    solo: stats.filter((st) => st.people === 1).length,
    sameFriend: Math.max(0, ...countBy(stats.flatMap((st) => st.companions)).values()),
    capitals:
      new Set(stats.flatMap((st) => st.cities).filter((k) => CAPITAL_KEYS.has(k) && !CITY_STATES.includes(k.slice(2, 4)))).size +
      CITY_STATES.filter((c) => countries.has(c)).length,
    megacities: new Set(stats.flatMap((st) => st.cities).filter((k) => MEGACITY_KEYS.has(k))).size,
    wonders: WONDERS.filter((w) => stats.some((st) => st.sights.includes(w.name))).length,
    icons: ICONS.filter((w) => stats.some((st) => st.sights.includes(w.name))).length,
    social,
  };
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
// The catalogue.

const n = (x: number) => x.toLocaleString('en-US');
const pl = (x: number, one: string, many = `${one}s`) => `${n(x)} ${x === 1 ? one : many}`;
const once = (name: string, metal: Metal): Tier[] => [{ at: 1, name, metal }];

/** Every UN country on a continent, from the same list the map and the "of 195" count use. */
const UN_BY_CONTINENT = (c: Continent) => COUNTRIES.filter((x) => x.continent === c && isUnCountry(x.code)).length;

function continentTrack(id: string, c: Continent, word: string, steps: [number, string][], allName: string): Track {
  const all = UN_BY_CONTINENT(c);
  const tiers: Tier[] = steps.filter(([at]) => at < all).map(([at, name]) => ({ at, name }));
  tiers.push({ at: all, name: allName });
  return {
    id,
    group: 'countries',
    icon: 'map',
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
  { id: 'north-america', name: 'North American trio', region: 'Canada, Mexico and the US', codes: 'CA MX US' },
  { id: 'central-america', name: 'Isthmus', region: 'Central America', codes: 'BZ CR GT HN NI PA SV' },
  { id: 'caribbean', name: 'Caribbean', region: 'the Greater Antilles', codes: 'CU DO HT JM' },
  { id: 'andes', name: 'Andes', region: 'the Andean countries', codes: 'AR BO CL CO EC PE' },
  { id: 'southern-cone', name: 'Southern Cone', region: 'the Southern Cone', codes: 'AR CL PY UY' },
  { id: 'g7', name: 'G7', region: 'the G7', codes: 'CA DE FR GB IT JP US' },
];

/** A track that counts one kind of plan (train legs, hikes, hotel stays...). */
function kindTrack(id: string, group: BadgeGroup, icon: BadgeIcon, title: string, kind: string, goal: (at: number) => string, tiers: [number, string][]): Track {
  return { id, group, icon, title, goal, tiers: tiers.map(([at, name]) => ({ at, name })), value: (m) => m.kind(kind) };
}

/** A simple counting track. */
function countTrack(id: string, group: BadgeGroup, icon: BadgeIcon, title: string, value: (m: Metrics) => number, goal: (at: number) => string, tiers: [number, string][]): Track {
  return { id, group, icon, title, goal, tiers: tiers.map(([at, name]) => ({ at, name })), value };
}

const deg = (x: number) => `${x}°`;

const TRACKS: Track[] = [
  // Countries and continents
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
    goal: (at) => (at === 7 ? 'Set foot on all seven continents' : `Visit ${at} continents`),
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
  continentTrack('north-america', 'North America', 'North American', [[1, 'Hello, North America'], [3, 'Good neighbour'], [6, 'Island time'], [12, 'Coast to coast'], [18, 'Americas hand']], 'All of North America'),
  continentTrack('south-america', 'South America', 'South American', [[1, 'Hola, South America'], [3, 'Andean'], [6, 'Amazonian'], [9, 'Patagonian']], 'All of South America'),
  continentTrack('oceania', 'Oceania', 'Pacific', [[1, 'G’day, Oceania'], [3, 'South Seas'], [6, 'Reef diver'], [10, 'Pacific hand']], 'All of Oceania'),
  {
    id: 'antarctica',
    group: 'countries',
    icon: 'snowflake',
    title: 'Antarctica',
    goal: () => 'Make it to Antarctica',
    tiers: once('The white continent', 4),
    value: (m) => (m.continents.has('Antarctica') ? 1 : 0),
  },
  {
    id: 'countries-one-trip',
    group: 'countries',
    icon: 'route',
    title: 'Countries in one trip',
    goal: (at) => `Visit ${at} countries on one trip`,
    tiers: [
      { at: 2, name: 'Two-stamp trip' },
      { at: 3, name: 'Border hopper' },
      { at: 5, name: 'Grand circuit' },
      { at: 10, name: 'Overland epic' },
    ],
    value: (m) => m.countriesOneTrip,
  },
  {
    id: 'countries-one-year',
    group: 'countries',
    icon: 'calendar',
    title: 'Countries in one year',
    goal: (at) => `Visit ${at} countries in one year`,
    tiers: [
      { at: 3, name: 'Good year' },
      { at: 5, name: 'Big year' },
      { at: 10, name: 'Banner year' },
      { at: 20, name: 'Year of the passport' },
    ],
    value: (m) => m.countriesOneYear,
  },
  {
    id: 'hemispheres',
    group: 'countries',
    icon: 'equator',
    title: 'Hemispheres',
    goal: (at) => (at === 1 ? 'Visit both sides of the Equator, or of Greenwich' : 'Visit all four hemispheres'),
    tiers: [
      { at: 1, name: 'Two halves' },
      { at: 2, name: 'Four quarters' },
    ],
    value: (m) => m.hemispheres,
  },

  // In the air
  {
    id: 'distance',
    group: 'flying',
    icon: 'plane',
    title: 'Distance flown',
    unit: 'km',
    goal: (at, km) =>
      at === 40_075 ? `Fly the length of the Equator (${km(at)})` : at === 384_400 ? `Fly as far as the Moon (${km(at)})` : at === 768_800 ? `Fly to the Moon and back (${km(at)})` : `Fly ${km(at)}`,
    tiers: [
      { at: Math.round(1_000 * MI), name: 'Off the ground' },
      { at: Math.round(10_000 * MI), name: 'Frequent flyer' },
      { at: 40_075, name: 'Around the world' },
      { at: Math.round(100_000 * MI), name: 'Six figures' },
      { at: Math.round(250_000 * MI), name: 'Quarter million' },
      { at: 384_400, name: 'To the Moon' },
      { at: Math.round(500_000 * MI), name: 'Half a million' },
      { at: 768_800, name: 'There and back' },
      { at: Math.round(1_000_000 * MI), name: 'Million miler' },
    ],
    value: (m) => m.km,
  },
  {
    id: 'flights',
    group: 'flying',
    icon: 'ticket',
    title: 'Flights taken',
    goal: (at) => `Take ${pl(at, 'flight')}`,
    tiers: [
      { at: 1, name: 'Wheels up' },
      { at: 5, name: 'Window seat' },
      { at: 10, name: 'Boarding group one' },
      { at: 25, name: 'Elite' },
      { at: 50, name: 'Road warrior' },
      { at: 100, name: 'Hundred flights' },
      { at: 250, name: 'Sky dweller' },
      { at: 500, name: 'Captain' },
      { at: 1000, name: 'Thousand flights' },
    ],
    value: (m) => m.flights,
  },
  {
    id: 'airports',
    group: 'flying',
    icon: 'landing',
    title: 'Airports',
    goal: (at) => `Fly through ${pl(at, 'different airport')}`,
    tiers: [
      { at: 5, name: 'Terminal tourist' },
      { at: 10, name: 'Gate hopper' },
      { at: 25, name: 'Runway regular' },
      { at: 50, name: 'Hub collector' },
      { at: 100, name: 'Airport atlas' },
      { at: 250, name: 'Every gate' },
    ],
    value: (m) => m.airports,
  },
  {
    id: 'airlines',
    group: 'flying',
    icon: 'ticket',
    title: 'Airlines',
    goal: (at) => `Fly with ${pl(at, 'different airline')}`,
    tiers: [
      { at: 3, name: 'Open-minded flyer' },
      { at: 5, name: 'Alliance shopper' },
      { at: 10, name: 'Airline sampler' },
      { at: 25, name: 'Livery spotter' },
      { at: 50, name: 'Tail-fin collector' },
    ],
    value: (m) => m.airlines,
  },
  {
    id: 'longest-flight',
    group: 'flying',
    icon: 'clock',
    title: 'Longest flight',
    unit: 'km',
    goal: (at, km) => `Take a single flight of ${km(at)} or more`,
    tiers: [
      { at: Math.round(1_000 * MI), name: 'Cross-country' },
      { at: Math.round(3_000 * MI), name: 'Long haul' },
      { at: Math.round(6_000 * MI), name: 'Ultra long haul' },
      { at: Math.round(8_000 * MI), name: 'Half a world away' },
    ],
    value: (m) => m.longestFlightKm,
  },
  {
    id: 'route',
    group: 'flying',
    icon: 'repeat',
    title: 'Favourite route',
    goal: (at) => `Fly the same route ${at} times`,
    tiers: [
      { at: 3, name: 'Regular' },
      { at: 5, name: 'Commuter' },
      { at: 10, name: 'Know the crew' },
      { at: 25, name: 'Own the route' },
    ],
    value: (m) => m.routeRepeat,
  },
  { id: 'equator', group: 'flying', icon: 'equator', title: 'Crossed the Equator', goal: () => 'Fly across the Equator', tiers: once('Line crosser', 1), value: (m) => m.equator },
  { id: 'date-line', group: 'flying', icon: 'clock', title: 'Crossed the date line', goal: () => 'Fly across the International Date Line', tiers: once('Time traveller', 2), value: (m) => m.dateLine },
  { id: 'polar', group: 'flying', icon: 'snowflake', title: 'Polar circle', goal: () => 'Go beyond the Arctic or Antarctic Circle', tiers: once('Midnight sun', 3), value: (m) => m.polar },
  {
    id: 'round-the-world',
    group: 'flying',
    icon: 'globe',
    title: 'Round the world trip',
    unit: 'count',
    goal: () => 'Fly the Equator’s length on a single trip',
    tiers: once('Phileas Fogg', 4),
    value: (m) => m.roundTheWorldTrip,
  },

  // Getting around
  kindTrack('trains', 'ways', 'train', 'Train journeys', 'travel:train', (at) => `Take ${pl(at, 'train journey')}`, [[1, 'All aboard'], [5, 'Rail fan'], [10, 'Night train'], [25, 'Interrailer'], [50, 'Rail legend']]),
  kindTrack('boats', 'ways', 'ship', 'Boats and ferries', 'travel:ferry', (at) => (at === 1 ? 'Take a boat or ferry' : `Take ${n(at)} boats or ferries`), [[1, 'Sea legs'], [5, 'Deckhand'], [10, 'Island ferry'], [25, 'Old salt']]),
  countTrack('cruises', 'ways', 'ship', 'Cruises', (m) => m.cruises, (at) => `Go on ${pl(at, 'cruise')}`, [[1, 'Set sail'], [3, 'Captain’s table'], [10, 'Seven seas']]),
  kindTrack('buses', 'ways', 'bus', 'Bus and coach', 'travel:bus', (at) => `Take ${pl(at, 'bus or coach journey', 'bus or coach journeys')}`, [[1, 'Window seat on the bus'], [5, 'Coach class'], [10, 'Backpacker'], [25, 'Overland']]),
  kindTrack('drives', 'ways', 'car', 'Drives', 'travel:car', (at) => `Drive ${pl(at, 'leg')} of a trip`, [[1, 'Behind the wheel'], [5, 'Scenic route'], [15, 'Open road'], [40, 'Highway regular']]),
  countTrack('road-trips', 'ways', 'car', 'Road trips', (m) => m.roadTrips, (at) => `Take ${pl(at, 'road trip')} (two or more drives, or a hire car)`, [[1, 'Road tripper'], [5, 'Route 66'], [10, 'Mile muncher']]),
  kindTrack('hikes', 'ways', 'footprints', 'Hikes and walks', 'activity:hike', (at) => `Go on ${pl(at, 'hike')}`, [[1, 'Trailhead'], [5, 'Day hiker'], [10, 'Trail regular'], [25, 'Mountain goat'], [50, 'Summit seeker']]),
  countTrack('modes', 'ways', 'compass', 'Every way there', (m) => m.modes, (at) => (at === MODES.length ? 'Travel by plane, train, bus, car, boat and on foot' : `Travel ${at} different ways (plane, train, bus, car, boat, on foot)`), [[3, 'Mixed transport'], [4, 'Four ways'], [6, 'Planes, trains and automobiles']]),
  countTrack('modes-one-trip', 'ways', 'route', 'Multimodal', (m) => m.modesOneTrip, (at) => `Travel ${at} different ways on one trip`, [[3, 'Connections'], [4, 'Every way at once']]),
  countTrack('red-eyes', 'flying', 'moon', 'Red-eyes', (m) => m.redEyes, (at) => `Take ${pl(at, 'overnight flight')}`, [[1, 'Red-eye'], [5, 'Sleeps on planes'], [15, 'Night owl']]),
  { id: 'first-international', group: 'flying', icon: 'plane', title: 'First international flight', goal: () => 'Fly from one country to another', tiers: once('Passport stamped', 0), value: (m) => m.international },

  // Trips and time away
  {
    id: 'trips',
    group: 'trips',
    icon: 'luggage',
    title: 'Trips taken',
    goal: (at) => `Take ${pl(at, 'trip')}`,
    tiers: [
      { at: 1, name: 'Bon voyage' },
      { at: 3, name: 'Getting the habit' },
      { at: 5, name: 'Packing pro' },
      { at: 10, name: 'Ten trips' },
      { at: 25, name: 'Always going' },
      { at: 50, name: 'Fifty trips' },
      { at: 100, name: 'Hundred trips' },
    ],
    value: (m) => m.trips,
  },
  {
    id: 'nights',
    group: 'trips',
    icon: 'moon',
    title: 'Nights away',
    goal: (at) => `Spend ${pl(at, 'night')} away`,
    tiers: [
      { at: 7, name: 'A week away' },
      { at: 30, name: 'A month away' },
      { at: 100, name: 'Hundred nights' },
      { at: 365, name: 'A year away' },
      { at: 1000, name: 'Thousand nights' },
    ],
    value: (m) => m.nights,
  },
  {
    id: 'longest-trip',
    group: 'trips',
    icon: 'mountain',
    title: 'Longest trip',
    goal: (at) => `Take a trip of ${pl(at, 'night')} or more`,
    tiers: [
      { at: 7, name: 'Full week' },
      { at: 14, name: 'Fortnight' },
      { at: 30, name: 'Month-long' },
      { at: 90, name: 'Season away' },
      { at: 180, name: 'Gap year' },
    ],
    value: (m) => m.longestTrip,
  },
  {
    id: 'trips-one-year',
    group: 'trips',
    icon: 'calendar',
    title: 'Trips in one year',
    goal: (at) => `Take ${at} trips in one year`,
    tiers: [
      { at: 3, name: 'Busy year' },
      { at: 6, name: 'Every other month' },
      { at: 12, name: 'Monthly' },
      { at: 24, name: 'Never home' },
    ],
    value: (m) => m.tripsInYear,
  },
  {
    id: 'years',
    group: 'trips',
    icon: 'star',
    title: 'Years of travel',
    goal: (at) => `Travel in ${at} different years`,
    tiers: [
      { at: 2, name: 'Back again' },
      { at: 5, name: 'Five years on the road' },
      { at: 10, name: 'A decade of trips' },
      { at: 20, name: 'Lifelong traveller' },
    ],
    value: (m) => m.years,
  },
  {
    id: 'months',
    group: 'trips',
    icon: 'sun',
    title: 'All year round',
    goal: (at) => (at === 12 ? 'Be away in every month of the year' : `Be away in ${at} different months`),
    tiers: [
      { at: 4, name: 'Four seasons' },
      { at: 8, name: 'Most of the year' },
      { at: 12, name: 'Every month' },
    ],
    value: (m) => m.months,
  },
  {
    id: 'weekends',
    group: 'trips',
    icon: 'sun',
    title: 'Getaways',
    goal: (at) => `Take ${pl(at, 'short getaway')} (one to three nights)`,
    tiers: [
      { at: 1, name: 'Weekender' },
      { at: 5, name: 'Long weekends' },
      { at: 15, name: 'Escape artist' },
    ],
    value: (m) => m.weekends,
  },
  {
    id: 'group-trips',
    group: 'company',
    icon: 'users',
    title: 'Group trips',
    goal: (at) => `Take ${pl(at, 'trip')} with two or more friends`,
    tiers: [
      { at: 1, name: 'Squad goals' },
      { at: 5, name: 'Trip organiser' },
      { at: 10, name: 'Tour leader' },
    ],
    value: (m) => m.groupTrips,
  },
  countTrack('streak', 'trips', 'zap', 'Travel streak', (m) => m.streak, (at) => `Travel ${at} years in a row`, [[2, 'Two in a row'], [3, 'Hat trick'], [5, 'Five-year streak'], [10, 'Unbroken decade']]),
  { id: 'first-abroad', group: 'trips', icon: 'globe', title: 'First trip abroad', goal: () => 'Take a trip outside your home country', tiers: once('Over the border', 0), value: (m) => m.abroad },
  { id: 'christmas', group: 'trips', icon: 'gift', title: 'Christmas away', goal: () => 'Be away on Christmas Day', tiers: once('Home for the holidays? No', 1), value: (m) => m.christmas },
  { id: 'leap-day', group: 'trips', icon: 'calendar', title: 'Leap day', goal: () => 'Be away on 29 February', tiers: once('Once every four years', 3), value: (m) => m.leapDay },
  { id: 'plan-ahead', group: 'trips', icon: 'calendar', title: 'Planned ahead', goal: () => 'Start planning a trip six months before you go', tiers: once('Early bird', 1), value: (m) => m.planAhead },
  { id: 'last-minute', group: 'trips', icon: 'zap', title: 'Last minute', goal: () => 'Plan a trip a week or less before you go', tiers: once('Spur of the moment', 1), value: (m) => m.lastMinute },
  countTrack('group-size', 'company', 'users', 'Biggest group', (m) => m.biggestGroup, (at) => `Take a trip with ${pl(at, 'friend')}`, [[1, 'Plus one'], [3, 'Crew of four'], [5, 'Squad of six'], [10, 'Tour bus'], [20, 'Wedding party']]),
  countTrack('buddies', 'company', 'users', 'Travel buddies', (m) => m.buddies, (at) => `Travel with ${pl(at, 'different person', 'different people')}`, [[1, 'Travel buddy'], [5, 'Friends everywhere'], [10, 'Popular companion'], [25, 'Social butterfly']]),
  countTrack('same-friend', 'company', 'heart', 'Ride or die', (m) => m.sameFriend, (at) => `Take ${at} trips with the same person`, [[3, 'Usual suspects'], [5, 'Partner in travel'], [10, 'Ride or die']]),
  countTrack('solo', 'company', 'user', 'Solo trips', (m) => m.solo, (at) => `Take ${pl(at, 'trip')} on your own`, [[1, 'Solo'], [5, 'Lone wanderer'], [10, 'Own company']]),
  { id: 'new-year', group: 'trips', icon: 'sparkles', title: 'New Year away', goal: () => 'Be away over New Year', tiers: once('Auld lang syne', 1), value: (m) => m.newYear },

  // Cities and places
  {
    id: 'cities',
    group: 'places',
    icon: 'building',
    title: 'Cities',
    goal: (at) => `Visit ${pl(at, 'city', 'cities')}`,
    tiers: [
      { at: 1, name: 'City break' },
      { at: 5, name: 'Urban explorer' },
      { at: 10, name: 'City collector' },
      { at: 25, name: 'Skyline spotter' },
      { at: 50, name: 'Metropolitan' },
      { at: 100, name: 'Hundred cities' },
      { at: 250, name: 'Atlas' },
    ],
    value: (m) => m.cities,
  },
  {
    id: 'cities-one-trip',
    group: 'places',
    icon: 'route',
    title: 'Cities in one trip',
    goal: (at) => `Visit ${at} cities on one trip`,
    tiers: [
      { at: 3, name: 'City hopper' },
      { at: 5, name: 'Whirlwind' },
      { at: 8, name: 'Whistle-stop tour' },
    ],
    value: (m) => m.citiesOneTrip,
  },
  {
    id: 'places',
    group: 'places',
    icon: 'pin',
    title: 'Places visited',
    goal: (at) => `Visit ${pl(at, 'place')} (stays and things to do)`,
    tiers: [
      { at: 10, name: 'Out and about' },
      { at: 50, name: 'Sightseer' },
      { at: 100, name: 'Hundred places' },
      { at: 250, name: 'Local knowledge' },
      { at: 500, name: 'Field guide' },
      { at: 1000, name: 'Thousand places' },
    ],
    value: (m) => m.places,
  },

  countTrack('capitals', 'places', 'flag', 'Capital cities', (m) => m.capitals, (at) => (at === CAPITAL_KEYS.size ? 'Visit every capital city in the world' : `Visit ${pl(at, 'capital city', 'capital cities')}`), [[1, 'Capital idea'], [5, 'Seat of power'], [10, 'Embassy row'], [25, 'Diplomat'], [50, 'Ambassador'], [100, 'Head of state'], [CAPITAL_KEYS.size, 'Every capital']]),
  countTrack('megacities', 'places', 'building', 'Megacities', (m) => m.megacities, (at) => `Visit ${pl(at, 'megacity', 'megacities')} (10 million people or more)`, [[1, 'Big city lights'], [5, 'Concrete jungle'], [10, 'Megalopolis'], [20, 'Urban giant']]),
  countTrack('wonders', 'places', 'star', 'Wonders of the world', (m) => m.wonders, (at) => (at === WONDERS.length ? `See all ${WONDERS.length} wonders (the New Seven Wonders and the Great Pyramid)` : at === 1 ? 'See a wonder of the world' : `See ${at} wonders of the world`), [[1, 'Wonderstruck'], [3, 'Wonder wanderer'], [5, 'Marvel'], [WONDERS.length, 'All the wonders']]),
  countTrack('icons', 'places', 'mountain', 'World-famous sights', (m) => m.icons, (at) => `See ${pl(at, 'world-famous sight')} (Eiffel Tower, Uluru, Angkor Wat...)`, [[1, 'Postcard moment'], [5, 'Bucket list'], [10, 'Landmark hunter'], [20, 'Seen it all']]),
  kindTrack('hotels', 'places', 'bed', 'Hotel stays', 'stay:hotel', (at) => `Stay in ${pl(at, 'hotel')}`, [[1, 'Checked in'], [5, 'Room service'], [25, 'Hotel regular'], [50, 'Concierge knows you'], [100, 'Hundred hotels']]),
  kindTrack('rentals', 'places', 'bed', 'Rentals', 'stay:rental', (at) => `Stay in ${pl(at, 'rental')}`, [[1, 'Home away from home'], [5, 'Live like a local'], [15, 'Keys in the lockbox']]),
  kindTrack('hostels', 'places', 'bed', 'Hostels', 'stay:hostel', (at) => `Stay in ${pl(at, 'hostel')}`, [[1, 'Bunk bed'], [5, 'Common room'], [15, 'Hostel hero']]),
  kindTrack('camping', 'places', 'tent', 'Camping', 'stay:camping', (at) => `Camp ${pl(at, 'time')}`, [[1, 'Under the stars'], [5, 'Happy camper'], [15, 'Wild at heart']]),
  kindTrack('museums', 'places', 'museum', 'Museums', 'activity:museum', (at) => `Visit ${pl(at, 'museum')}`, [[1, 'Culture vulture'], [10, 'Gallery hopper'], [25, 'Curator'], [50, 'Hall of fame']]),
  kindTrack('beaches', 'places', 'waves', 'Beaches', 'activity:beach', (at) => `Spend a day at ${pl(at, 'beach', 'beaches')}`, [[1, 'Toes in the sand'], [10, 'Beach bum'], [25, 'Sun seeker']]),
  kindTrack('food', 'places', 'utensils', 'Food and drink', 'activity:food', (at) => `Go to ${pl(at, 'food or drink spot', 'food or drink spots')}`, [[5, 'Taste tester'], [25, 'Foodie'], [50, 'Gourmand'], [100, 'Critic']]),
  kindTrack('tours', 'places', 'flag', 'Tours', 'activity:tour', (at) => `Go on ${pl(at, 'tour')}`, [[1, 'Follow the umbrella'], [5, 'Guided'], [15, 'Tour regular']]),
  kindTrack('nightlife', 'places', 'moon', 'Nights out', 'activity:nightlife', (at) => `Have ${pl(at, 'night out', 'nights out')}`, [[1, 'Night out'], [5, 'Last call'], [15, 'Till sunrise']]),
  countTrack('islands', 'countries', 'island', 'Island nations', (m) => m.islands, (at) => `Visit ${pl(at, 'island nation')}`, [[1, 'Island life'], [3, 'Island chain'], [5, 'Archipelago'], [10, 'Castaway'], [20, 'Island collector']]),
  countTrack('north', 'countries', 'arrowUp', 'Farthest north', (m) => m.north, (at) => `Go ${deg(at)} north or further`, [[40, 'Northbound'], [50, 'Northern lights'], [60, 'Land of the midnight sun'], [64, 'Almost Arctic']]),
  countTrack('south', 'countries', 'arrowDown', 'Farthest south', (m) => m.south, (at) => (at === 23 ? 'Go south of the Tropic of Capricorn' : `Go ${deg(at)} south or further`), [[23, 'Below Capricorn'], [34, 'Southern skies'], [42, 'Roaring forties'], [50, 'Furious fifties']]),
  { id: 'tropics', group: 'countries', icon: 'sun', title: 'The tropics', goal: () => 'Go somewhere between the Tropics of Cancer and Capricorn', tiers: once('Tropical', 0), value: (m) => m.tropics },
  // Collections
  ...SETS.map((s): Track => {
    const codes = s.codes.split(' ').filter((c) => countryByCode(c));
    return {
      id: `set-${s.id}`,
      group: 'collections',
      icon: 'flag',
      title: s.name,
      goal: () => `Visit every country in ${s.region}: ${codes.map((c) => countryByCode(c)!.name).join(', ')}`,
      // Bigger sets are harder: two countries is bronze, seven or more is gold.
      tiers: [{ at: codes.length, name: s.name, metal: codes.length <= 2 ? 0 : codes.length <= 4 ? 1 : codes.length <= 6 ? 2 : 3 }],
      value: (m) => codes.filter((c) => m.countries.has(c)).length,
    };
  }),
  // Community
  countTrack('public-trips', 'community', 'luggage', 'Trips shared', (m) => m.social.publicTrips, (at) => `Share ${pl(at, 'public trip')}`, [[1, 'Show and tell'], [5, 'Storyteller'], [10, 'Travel writer'], [25, 'Trip library']]),
  countTrack('likes', 'community', 'heart', 'Likes on your trips', (m) => m.social.likes, (at) => `Get ${pl(at, 'like')} on your trips`, [[1, 'First like'], [10, 'Well liked'], [50, 'Crowd pleaser'], [100, 'Hundred hearts'], [500, 'Fan favourite'], [1000, 'Thousand hearts']]),
  countTrack('copies', 'community', 'copy', 'Trips copied', (m) => m.social.copies, (at) => (at === 1 ? 'Have one of your trips copied' : `Have your trips copied ${pl(at, 'time')}`), [[1, 'Inspiration'], [5, 'Trendsetter'], [25, 'Blueprint'], [100, 'Travel guru']]),
  countTrack('lists', 'community', 'list', 'Lists made', (m) => m.social.lists, (at) => `Make ${pl(at, 'public list')}`, [[1, 'List maker'], [5, 'Tastemaker'], [10, 'Guidebook'], [25, 'Encyclopedia']]),
  countTrack('followers', 'community', 'users', 'Followers', (m) => m.social.followers, (at) => `Get ${pl(at, 'follower')}`, [[1, 'First follower'], [10, 'Following'], [50, 'Influencer'], [100, 'Hundred followers'], [500, 'Trend leader'], [1000, 'Thousand followers']]),
];

/** Spreads a track's levels over the five finishes: the first is bronze, the last diamond (or platinum). */
function metalOf(tier: Tier, i: number, count: number): Metal {
  if (tier.metal !== undefined) return tier.metal;
  if (count === 1) return 2;
  const top = count >= 5 ? 4 : 3;
  return Math.round((i / (count - 1)) * top) as Metal;
}

/** How many badges there are in all, for "27 of 214". */
export const BADGE_TOTAL = TRACKS.reduce((s, t) => s + t.tiers.length, 0);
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
  const stats = past.map((t) => {
    const st = tripStat(t, items.filter((i) => i.tripId === t.id), homeCode);
    // Countries the traveller marked as wrong don't count anywhere.
    st.countries = st.countries.filter((c) => !hidden.has(c));
    st.islands = st.islands.filter((c) => !hidden.has(c));
    return st;
  });
  const profile = (user.countriesVisited ?? []).filter((c) => countryByCode(c)).map((c) => c.toUpperCase());

  // Work out each track's value after every trip, so each level knows the trip that reached it.
  const steps: Metrics[] = [];
  for (let k = 0; k <= stats.length; k++) steps.push(metrics(profile, stats.slice(0, k), past.slice(0, k), social));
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
  return { tracks, earned, total: BADGE_TOTAL, recent, points, rank: rankFor(points) };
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
