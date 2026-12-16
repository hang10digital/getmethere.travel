import { airlineCodeOf } from './airlines';
import { airlineInfo } from './airline-guide';
import { AIRPORT_COORDS } from './airport-coords-data';
import { COUNTRIES, countryByCode, countryByName } from './countries';
import { tripFacts } from './explore';
import { airportByCode, findAirport, itemLegs } from './flight-times';
import { placeOf } from './geo';
import type { Continent } from './places';
import { citiesFromTrips } from './profile';
import type { ItineraryItem, Trip, User } from './types';

/**
 * A traveller's numbers and fun facts for their profile, worked out from their trips. Only trips that
 * have ended count: a trip still being planned isn't somewhere you've been. Everything here is offline:
 * distances are great-circle miles between airports, from a built-in table.
 */

/**
 * Places that are not UN member or observer states (territories, Taiwan, Kosovo). They still fill in on
 * the map, but the "of 195" count is the UN's 193 members plus the Vatican and Palestine.
 */
const NOT_UN = new Set(['HK', 'MO', 'TW', 'XK', 'PR', 'GU', 'VI', 'VG', 'KY', 'BM', 'AW', 'CW', 'GP', 'MQ', 'TC', 'GF', 'RE', 'FO', 'GI', 'GL', 'CK', 'PF', 'NC', 'AQ']);
/** Whether a country counts towards the UN's 195 (territories, Taiwan and Kosovo don't). */
export const isUnCountry = (code: string) => !NOT_UN.has(code.toUpperCase());
export const UN_COUNTRIES = COUNTRIES.filter((c) => !NOT_UN.has(c.code)).length;
export const ALL_CONTINENTS = 7;
const EARTH_KM = 40_075;

let coords: Map<string, [number, number]> | null = null;
export function airportCoords(code: string | undefined): [number, number] | null {
  if (!code) return null;
  if (!coords) {
    coords = new Map();
    for (const line of AIRPORT_COORDS.split('\n')) {
      const [c, lat, lng] = line.split(' ');
      coords.set(c, [Number(lat), Number(lng)]);
    }
  }
  return coords.get(code.toUpperCase()) ?? null;
}

const toRad = (d: number) => (d * Math.PI) / 180;
/** Great-circle kilometres between two airports, or null when either is unknown. */
export function kmBetweenAirports(a: string | undefined, b: string | undefined): number | null {
  const p = airportCoords(a);
  const q = airportCoords(b);
  if (!p || !q) return null;
  const h = Math.sin(toRad(q[0] - p[0]) / 2) ** 2 + Math.cos(toRad(p[0])) * Math.cos(toRad(q[0])) * Math.sin(toRad(q[1] - p[1]) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

const DAY = 86_400_000;
const parse = (d: string) => Date.parse(`${d}T00:00:00Z`);
const today = () => new Date().toISOString().slice(0, 10);

/** Trips that have ended (latest first). */
export function pastTrips(trips: Trip[], on = today()): Trip[] {
  return trips
    .filter((t) => t.startDate && (t.endDate ?? t.startDate) < on)
    .sort((a, b) => (b.endDate ?? b.startDate!).localeCompare(a.endDate ?? a.startDate!));
}

const nightsOf = (t: Trip) => (t.startDate ? Math.max(0, Math.round((parse(t.endDate ?? t.startDate) - parse(t.startDate)) / DAY)) : 0);

/** Nights away across trips, counting overlapping trips once. */
export function nightsAway(trips: Trip[]): number {
  const ranges = trips
    .filter((t) => t.startDate)
    .map((t) => [parse(t.startDate!), parse(t.endDate ?? t.startDate!)] as [number, number])
    .sort((a, b) => a[0] - b[0]);
  let total = 0;
  let cur: [number, number] | null = null;
  for (const r of ranges) {
    if (cur && r[0] <= cur[1]) cur[1] = Math.max(cur[1], r[1]);
    else {
      if (cur) total += cur[1] - cur[0];
      cur = [...r];
    }
  }
  if (cur) total += cur[1] - cur[0];
  return Math.round(total / DAY);
}

const codeOfAirport = (code: string | undefined, text: string | undefined) => (airportByCode(code) ?? findAirport(text))?.code;

export type FlightLegStat = {
  from?: string;
  to?: string;
  fromName: string;
  toName: string;
  km: number | null;
  airline: string | null;
  year: string;
  /** The airline's alliance, when our airline guide knows it. */
  alliance?: string;
  /** Departure day and local time (YYYY-MM-DD, HH:MM), when known. */
  day?: string;
  time?: string;
};

/** Every flight taken on these trips, one per leg of a connecting journey. */
export function flightsOf(items: ItineraryItem[]): FlightLegStat[] {
  const out: FlightLegStat[] = [];
  for (const i of items) {
    if (i.category !== 'travel' || i.subtype !== 'flight') continue;
    // A single flight's codes sit on the item itself; connecting flights carry their own per leg.
    const single = !(i.details.legs && i.details.legs.length > 1);
    for (const leg of itemLegs(i)) {
      const from = codeOfAirport(leg.fromCode ?? (single ? i.details.fromCode : undefined), leg.from);
      const to = codeOfAirport(leg.toCode ?? (single ? i.details.toCode : undefined), leg.to);
      const code = airlineCodeOf(leg.airline ?? i.details.airline, leg.flightNumber ?? i.details.flightNumber);
      const airline = (code ? airlineInfo(code)?.name : null) ?? leg.airline?.trim() ?? i.details.airline?.trim() ?? null;
      out.push({
        from,
        to,
        fromName: (airportByCode(from)?.city ?? leg.from ?? '').trim(),
        toName: (airportByCode(to)?.city ?? leg.to ?? '').trim(),
        km: kmBetweenAirports(from, to),
        airline: airline || null,
        year: (leg.day ?? i.day ?? '').slice(0, 4),
        alliance: (code ? airlineInfo(code)?.alliance : undefined) ?? undefined,
        day: leg.day ?? i.day ?? undefined,
        time: leg.time ?? (single ? (i.time ?? undefined) : undefined),
      });
    }
  }
  return out;
}

/** The most common value and how often it came up (ties go to the first seen). */
function top<T>(values: T[]): { value: T; count: number } | null {
  const counts = new Map<T, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  let best: { value: T; count: number } | null = null;
  for (const [value, count] of counts) if (!best || count > best.count) best = { value, count };
  return best;
}

/** A city someone has been to, for a pin on their map: where it is and the trips that went there. */
export type CityPin = {
  key: string;
  name: string;
  country: string;
  /** The state or province it's in, as an ISO 3166-2 code ("US-CA"), when we know it. */
  region?: string;
  lat: number;
  lng: number;
  trips: { id: string; title: string }[];
};

/** Old region codes in the airport list that ISO has since changed. */
const REGION_ALIASES: Record<string, string> = { 'DE-BR': 'DE-BB' };

/**
 * The cities these trips went to, with coordinates from the city's airport (so it's all offline). Towns
 * without an airport we know (Positano) have no coordinates and get no pin.
 */
function cityPins(past: Trip[], itemsOf: (t: Trip) => ItineraryItem[]): CityPin[] {
  const pins = new Map<string, CityPin>();
  for (const t of past) {
    const facts = tripFacts(t, itemsOf(t));
    for (const text of facts.places) {
      const place = placeOf(text);
      if (!place || (place.kind !== 'city' && place.kind !== 'airport')) continue;
      // A trip abroad doesn't count the home country (the drive to LAX isn't a visit to Los Angeles).
      if (facts.countries.length && place.country && !facts.countries.includes(place.country)) continue;
      const key = place.keys.find((k) => k.startsWith('c:'));
      const at = place.keys.filter((k) => k.startsWith('a:')).map((k) => airportCoords(k.slice(2))).find((c) => !!c);
      if (!key || !at) continue;
      const region = place.keys.find((k) => k.startsWith('r:'))?.slice(2);
      const pin = pins.get(key) ?? { key, name: place.name, country: key.split(':')[1], region: region && (REGION_ALIASES[region] ?? region), lat: at[0], lng: at[1], trips: [] };
      if (!pin.trips.some((x) => x.id === t.id)) pin.trips.push({ id: t.id, title: t.title });
      pins.set(key, pin);
    }
  }
  return [...pins.values()];
}

export type FunFact = { key: string; label: string; value: string; sub?: string; tripId?: string };

export type TravelSummary = {
  /** Trips that have ended, latest first. */
  past: Trip[];
  /** Countries as ISO codes: from the profile plus every ended trip. */
  countries: string[];
  /** How many of them are among the UN's 195. */
  unCountries: number;
  continents: Continent[];
  km: number;
  flights: number;
  nights: number;
  cities: number;
  places: number;
  facts: FunFact[];
  /** Cities visited on ended trips, for pins on the map. */
  pins: CityPin[];
  /** US states visited (the 50, not DC), from the cities pinned. */
  usStates: number;
  /** The ended trips that went to each country, by ISO code. */
  countryTrips: Record<string, { id: string; title: string }[]>;
};

const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

/**
 * Everything the profile's travel section shows. `trips` are the ones the viewer may see (all of yours on
 * your own profile, public ones on someone else's); only those that have ended are counted.
 * `formatKm` turns kilometres into the viewer's miles or km.
 */
export function travelSummary(user: User, trips: Trip[], items: ItineraryItem[], formatKm: (km: number) => string, on = today()): TravelSummary {
  const past = pastTrips(trips, on);
  const ids = new Set(past.map((t) => t.id));
  const pastItems = items.filter((i) => ids.has(i.tripId));
  const itemsOf = (t: Trip) => pastItems.filter((i) => i.tripId === t.id);

  // Countries: the ones they ticked on their profile, plus the ones their ended trips went to.
  const codes = new Set((user.countriesVisited ?? []).filter((c) => countryByCode(c)).map((c) => c.toUpperCase()));
  // Countries found on trips that the traveller marked as wrong (a layover, a bad guess) don't count.
  const hidden = new Set((user.countriesHidden ?? []).map((c) => c.toUpperCase()));
  const tripCountries = new Map<string, Trip[]>();
  for (const t of past) {
    for (const name of tripFacts(t, itemsOf(t)).countries) {
      const c = countryByName(name);
      if (!c || hidden.has(c.code)) continue;
      codes.add(c.code);
      tripCountries.set(c.code, [...(tripCountries.get(c.code) ?? []), t]);
    }
  }
  const countries = [...codes];
  const continents = [...new Set(countries.map((c) => countryByCode(c)!.continent))];

  const flights = flightsOf(pastItems);
  const km = flights.reduce((s, f) => s + (f.km ?? 0), 0);

  // Places: things done and places stayed, each once (by Google's id, else by name).
  const placeKeys = new Set(
    pastItems
      .filter((i) => (i.category === 'activity' || i.category === 'stay') && i.day && !i.details.idea)
      .map((i) => i.details.googlePlaceId ?? (i.details.placeName ?? i.title).trim().toLowerCase()),
  );

  const facts: FunFact[] = [];
  const homeCode = user.homeAirport ?? top(flights.map((f) => f.from).filter((c): c is string => !!c))?.value;
  const homeCountry = airportByCode(homeCode)?.country;

  const longest = [...past].sort((a, b) => nightsOf(b) - nightsOf(a))[0];
  if (longest && nightsOf(longest) >= 2) {
    facts.push({ key: 'longest', label: 'Longest trip', value: longest.title, sub: plural(nightsOf(longest) + 1, 'day'), tripId: longest.id });
  }

  // Farthest from home: the farthest airport flown to, or a trip's destination city's airport.
  if (homeCode && airportCoords(homeCode)) {
    let far: { name: string; km: number; tripId?: string } | null = null;
    for (const t of past) {
      const places = [...flightsOf(itemsOf(t)).map((f) => f.to), ...tripFacts(t, itemsOf(t)).places.map((p) => findAirport(p)?.code)];
      for (const code of places) {
        const d = kmBetweenAirports(homeCode, code ?? undefined);
        if (d !== null && (!far || d > far.km)) far = { name: airportByCode(code)?.city ?? code!, km: d, tripId: t.id };
      }
    }
    if (far && far.km > 300) facts.push({ key: 'farthest', label: 'Farthest from home', value: far.name, sub: `${formatKm(far.km)} from ${homeCode}`, tripId: far.tripId });
  }

  const longFlight = [...flights].filter((f) => f.km).sort((a, b) => b.km! - a.km!)[0];
  if (longFlight && longFlight.km! > 1500) {
    facts.push({ key: 'flight', label: 'Longest flight', value: `${longFlight.fromName} to ${longFlight.toName}`, sub: `${formatKm(longFlight.km!)} · ${longFlight.from}–${longFlight.to}` });
  }

  // Most visited country: the one most trips went to, leaving out home (everyone's been home a lot).
  const abroad = [...tripCountries].filter(([c]) => c !== homeCountry).sort((a, b) => b[1].length - a[1].length)[0];
  if (abroad && abroad[1].length >= 2) {
    facts.push({ key: 'country', label: 'Most visited country', value: countryByCode(abroad[0])!.name, sub: plural(abroad[1].length, 'trip') });
  }

  const airline = top(flights.map((f) => f.airline).filter((a): a is string => !!a));
  if (airline && airline.count >= 2) facts.push({ key: 'airline', label: 'Favourite airline', value: airline.value, sub: plural(airline.count, 'flight') });

  const years = top(past.map((t) => t.startDate!.slice(0, 4)));
  if (years && years.count >= 2) {
    const nights = nightsAway(past.filter((t) => t.startDate!.startsWith(years.value)));
    facts.push({ key: 'year', label: 'Busiest year', value: years.value, sub: `${plural(years.count, 'trip')} · ${plural(nights, 'night')} away` });
  }

  if (km >= EARTH_KM / 2) {
    const laps = km / EARTH_KM;
    facts.push({
      key: 'world',
      label: 'Around the world',
      value: laps >= 1.95 ? `${laps.toFixed(1)} times` : laps >= 1 ? 'Once, and then some' : `${Math.round(laps * 100)}% of the way`,
      sub: `${formatKm(km)} flown, the Equator is ${formatKm(EARTH_KM)}`,
    });
  }

  const pins = cityPins(past, itemsOf).filter((p) => !hidden.has(p.country.toUpperCase()));

  return {
    past,
    countries,
    unCountries: countries.filter((c) => !NOT_UN.has(c)).length,
    continents,
    km,
    flights: flights.length,
    nights: nightsAway(past),
    cities: citiesFromTrips(past, pastItems, on).length,
    places: placeKeys.size,
    facts,
    pins,
    usStates: new Set(pins.filter((p) => p.region?.startsWith('US-') && p.region !== 'US-DC').map((p) => p.region)).size,
    countryTrips: Object.fromEntries([...tripCountries].map(([c, ts]) => [c, ts.map((t) => ({ id: t.id, title: t.title }))])),
  };
}
