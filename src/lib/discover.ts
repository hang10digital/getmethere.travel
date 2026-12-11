/**
 * Place discovery, built from what travellers actually put in their public trips.
 *
 * There is no places table: a "city" is any place a public trip stays in or does something in,
 * and a "place" is an activity that shows up in those trips. We count how many trips include
 * each place, when in the day people do it, and how long they stay in the city. Google Places
 * can fill in facts (address, hours, map pin) later; the ranking and tips come from trips.
 */
import { daysBetween } from './dates';
import { itemTime } from './item-types';
import { placeInfo } from './places';
import type { Category, ItineraryItem, Trip } from './types';

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'full day';

export type Tip = { text: string; userId: string; tripId: string };

export type Place = {
  key: string; // url slug, unique within the city
  title: string;
  cityKey: string;
  location: string; // where it is, e.g. "Sydney" or "Blue Mountains"
  category: Category;
  subtype: string;
  photoUrl?: string;
  trips: Trip[]; // trips that include it, most liked first
  tips: Tip[];
  timeOfDay?: TimeOfDay;
  /** Done as a day out from this city (it's somewhere else, but they slept in the city). */
  dayTrip: boolean;
};

export type SampleDay = { title: string; trip: Trip; day: string; items: ItineraryItem[] };

export type City = {
  key: string;
  name: string;
  country?: string;
  continent?: string;
  photoUrl?: string;
  trips: Trip[];
  places: Place[]; // in the city, most added first
  dayTrips: Place[]; // places elsewhere that people visit on a day out from the city
  nights: number[]; // nights each trip spent here
  sampleDays: SampleDay[];
  styles: CityStyle[]; // what people do there
  months: string[]; // months trips go, in calendar order
};

export const CITY_STYLES = ['Outdoors', 'Beach', 'Food', 'Culture', 'Nightlife'] as const;
export type CityStyle = (typeof CITY_STYLES)[number];
const STYLE_OF: Record<string, CityStyle> = { hike: 'Outdoors', beach: 'Beach', food: 'Food', museum: 'Culture', tour: 'Culture', nightlife: 'Nightlife' };

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export type StayLength = 'short' | 'mid' | 'long';
export const STAY_LENGTHS: { value: StayLength; label: string }[] = [
  { value: 'short', label: 'A few nights (1–3)' },
  { value: 'mid', label: '4 to 6 nights' },
  { value: 'long', label: 'A week or more' },
];

/** How long people usually stay, from the median of their nights. */
export function stayLength(c: City): StayLength | undefined {
  if (!c.nights.length) return undefined;
  const median = c.nights[Math.floor((c.nights.length - 1) / 2)];
  return median <= 3 ? 'short' : median <= 6 ? 'mid' : 'long';
}

const AIRPORT = /^[A-Z]{3}$/;

/** "Sydney, Australia" → "sydney". Airport codes and blanks aren't cities. */
export function cityKeyOf(location: string | undefined): string | null {
  const first = location?.split(',')[0].trim();
  if (!first || AIRPORT.test(first)) return null;
  return first.toLowerCase();
}

export const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** Groups the same activity typed slightly differently ("The Rocks Markets" / "the rocks markets"). */
export const placeId = (title: string) => slug(title.replace(/^(the|a|an)\s+/i, ''));

function timeOfDay(item: ItineraryItem, dayTrip: boolean): TimeOfDay | undefined {
  if (dayTrip || /day trip/i.test(item.title)) return 'full day';
  if (!item.time) return undefined;
  const h = Number(item.time.slice(0, 2));
  return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
}

/** The most common value. With `majority`, only if more than half the values agree. */
function mostCommon<T>(values: (T | undefined)[], majority = false): T | undefined {
  const counts = new Map<T, number>();
  for (const v of values) if (v !== undefined) counts.set(v, (counts.get(v) ?? 0) + 1);
  let best: T | undefined;
  let n = 0;
  for (const [v, c] of counts) if (c > n) [best, n] = [v, c];
  return majority && n * 2 <= values.length ? undefined : best;
}

/** The city a trip sleeps in on a day, from its stays. */
function stayCityOn(stays: ItineraryItem[], day: string): string | null {
  const stay = stays.find((s) => s.day && s.day <= day && day < (s.details.endDay ?? s.day));
  return stay ? cityKeyOf(stay.details.location) : null;
}

type Draft = { place: Omit<Place, 'trips' | 'timeOfDay'>; trips: Set<Trip>; times: (TimeOfDay | undefined)[]; names: string[] };

/** Works out every city and place from public trips and their items. Cities with the most trips come first. */
export function buildCities(trips: Trip[], items: ItineraryItem[]): City[] {
  const byTrip = new Map<string, ItineraryItem[]>();
  for (const i of items) byTrip.set(i.tripId, [...(byTrip.get(i.tripId) ?? []), i]);

  const cities = new Map<string, { names: string[]; trips: Set<Trip>; nights: Map<string, number>; places: Map<string, Draft>; days: SampleDay[] }>();
  const city = (key: string) => {
    let c = cities.get(key);
    if (!c) cities.set(key, (c = { names: [], trips: new Set(), nights: new Map(), places: new Map(), days: [] }));
    return c;
  };

  for (const trip of trips) {
    const tripItems = byTrip.get(trip.id) ?? [];
    const stays = tripItems.filter((i) => i.category === 'stay');

    for (const s of stays) {
      const key = cityKeyOf(s.details.location);
      if (!key || !s.day) continue;
      const c = city(key);
      c.names.push(s.details.location!.split(',')[0].trim());
      c.trips.add(trip);
      const nights = Math.max(daysBetween(s.day, s.details.endDay ?? s.day).length - 1, 0);
      c.nights.set(trip.id, (c.nights.get(trip.id) ?? 0) + nights);
    }

    const sampleDays = new Map<string, { cityKey: string; items: ItineraryItem[] }>();
    for (const item of tripItems) {
      if (item.category !== 'activity') continue;
      const where = cityKeyOf(item.details.location);
      if (!where) continue;
      const base = item.day ? stayCityOn(stays, item.day) : null;
      const dayTrip = !!base && base !== where;
      const home = dayTrip ? base! : where;
      const c = city(home);
      c.trips.add(trip);
      if (!dayTrip) c.names.push(item.details.location!.split(',')[0].trim());

      const id = placeId(item.title);
      let d = c.places.get(id);
      if (!d) {
        d = {
          place: {
            key: id,
            title: item.title.trim(),
            cityKey: home,
            location: item.details.location!.split(',')[0].trim(),
            category: item.category,
            subtype: item.subtype,
            tips: [],
            dayTrip,
          },
          trips: new Set(),
          times: [],
          names: [],
        };
        c.places.set(id, d);
      }
      d.trips.add(trip);
      d.times.push(timeOfDay(item, dayTrip));
      d.place.photoUrl ??= item.details.photoUrl;
      if (item.details.notes) d.place.tips.push({ text: item.details.notes, userId: item.createdBy || trip.ownerId, tripId: trip.id });

      if (item.day && (base === home || !base)) {
        const k = item.day;
        const sd = sampleDays.get(k) ?? { cityKey: home, items: [] };
        if (sd.cityKey === home) sd.items.push(item);
        sampleDays.set(k, sd);
      }
    }

    const dayList = [...sampleDays.entries()].sort(([a], [b]) => a.localeCompare(b));
    const seen = new Set<string>();
    for (const [day, sd] of dayList) {
      if (sd.items.length < 2) continue;
      const c = city(sd.cityKey);
      const sorted = [...sd.items].sort((a, b) => itemTime(a).localeCompare(itemTime(b)));
      const away = sorted.find((i) => cityKeyOf(i.details.location) !== sd.cityKey);
      const first = !seen.has(sd.cityKey);
      seen.add(sd.cityKey);
      const name = mostCommon(c.names) ?? sd.cityKey;
      const title = away ? `A day out to ${away.details.location}` : first ? `A first day in ${name}` : `A day in ${name}`;
      c.days.push({ title, trip, day, items: sorted });
    }
  }

  const byLikes = (a: Trip, b: Trip) => b.likes + b.copies * 3 - (a.likes + a.copies * 3);
  const out: City[] = [];
  for (const [key, c] of cities) {
    const places = [...c.places.values()].map(
      (d): Place => ({ ...d.place, trips: [...d.trips].sort(byLikes), timeOfDay: mostCommon(d.times, true) }),
    );
    places.sort((a, b) => b.trips.length - a.trips.length || byLikes(a.trips[0], b.trips[0]) || a.title.localeCompare(b.title));
    const name = mostCommon(c.names) ?? key;
    const info = placeInfo(name);
    const cityTrips = [...c.trips].sort(byLikes);
    const inCity = places.filter((p) => !p.dayTrip);
    // A variety of days: the best few, at most one per trip.
    const days: SampleDay[] = [];
    for (const d of [...c.days].sort((a, b) => b.items.length - a.items.length || byLikes(a.trip, b.trip))) {
      if (days.length < 3 && !days.some((x) => x.trip.id === d.trip.id || x.title === d.title)) days.push(d);
    }
    if (!inCity.length && !c.nights.size) continue;
    out.push({
      key,
      name,
      country: info.country,
      continent: info.continent,
      photoUrl: cityTrips.find((t) => t.coverUrl)?.coverUrl ?? inCity.find((p) => p.photoUrl)?.photoUrl,
      trips: cityTrips,
      places: inCity,
      dayTrips: places.filter((p) => p.dayTrip),
      nights: [...c.nights.values()].filter((n) => n > 0).sort((a, b) => a - b),
      sampleDays: days,
      styles: CITY_STYLES.filter((st) => places.some((p) => STYLE_OF[p.subtype] === st)),
      months: MONTHS.filter((_, m) => cityTrips.some((t) => t.startDate && Number(t.startDate.slice(5, 7)) - 1 === m)),
    });
  }
  // Only cities people actually do things in are worth a page.
  return out
    .filter((c) => c.places.length + c.dayTrips.length > 0)
    .sort((a, b) => b.trips.length - a.trips.length || b.places.length - a.places.length || a.name.localeCompare(b.name));
}

/** "Most people stay 4 to 5 nights" from the nights each trip spent there. */
export function nightsSummary(nights: number[]): string | null {
  if (!nights.length) return null;
  if (nights.length === 1) return `One traveller stayed ${nights[0]} ${nights[0] === 1 ? 'night' : 'nights'}`;
  // The middle third or so of trips.
  const lo = nights[Math.floor((nights.length - 1) * 0.34)];
  const hi = nights[Math.ceil((nights.length - 1) * 0.66)];
  return lo === hi ? `Most people stay ${lo} ${lo === 1 ? 'night' : 'nights'}` : `Most people stay ${lo} to ${hi} nights`;
}

/** Short planning notes for a city, e.g. "Bondi to Coogee coastal walk is usually a morning". */
export function planningNotes(c: City): string[] {
  const notes: string[] = [];
  const stay = nightsSummary(c.nights);
  if (stay) notes.push(stay);
  const used = new Set<string>();
  for (const when of ['morning', 'evening', 'afternoon'] as const) {
    const p = c.places.find((x) => x.timeOfDay === when && x.trips.length > 1 && !used.has(x.key));
    if (p) {
      used.add(p.key);
      notes.push(`${p.title} is ${timeLabel(when)!.toLowerCase()}`);
    }
  }
  const dayTrip = c.dayTrips[0];
  if (dayTrip) notes.push(`${dayTrip.location} is a full day trip`);
  return notes;
}

export function timeLabel(t?: TimeOfDay): string | undefined {
  if (!t) return undefined;
  return t === 'full day' ? 'Full day' : `Usually ${t === 'afternoon' ? 'an afternoon' : t === 'evening' ? 'an evening' : 'a morning'}`;
}

export type CityFilters = {
  query: string;
  continent?: string;
  country?: string;
  style?: CityStyle;
  stay?: StayLength;
  month?: string;
};

/**
 * Cities matching a search and filters. The search looks at the city, its country and its things to do,
 * so "ferry" finds Sydney. `hits` are the things to do that matched, to show why a city came up.
 */
export function filterCities(cities: City[], f: CityFilters): { city: City; hits: Place[] }[] {
  const words = f.query.toLowerCase().split(/\s+/).filter(Boolean);
  const out: { city: City; hits: Place[] }[] = [];
  for (const c of cities) {
    if (f.continent && c.continent !== f.continent) continue;
    if (f.country && c.country !== f.country) continue;
    if (f.style && !c.styles.includes(f.style)) continue;
    if (f.stay && stayLength(c) !== f.stay) continue;
    if (f.month && !c.months.includes(f.month)) continue;
    if (!words.length) {
      out.push({ city: c, hits: [] });
      continue;
    }
    const name = `${c.name} ${c.country ?? ''} ${c.continent ?? ''}`.toLowerCase();
    if (words.every((w) => name.includes(w))) {
      out.push({ city: c, hits: [] });
      continue;
    }
    const hits = [...c.places, ...c.dayTrips].filter((p) => {
      const text = `${p.title} ${p.location} ${c.name}`.toLowerCase();
      return words.every((w) => text.includes(w));
    });
    if (hits.length) out.push({ city: c, hits });
  }
  return out;
}

/** Cities whose name matches a search, for a quiet "see the city" link on the trips page. */
export function searchCities(cities: City[], query: string): City[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  return cities.filter((c) => c.name.toLowerCase().startsWith(q) || c.key.startsWith(q));
}

/** Interests to filter a city's things to do by, from the activity types travellers pick. */
export const INTERESTS: { label: string; subtypes: string[] }[] = [
  { label: 'Beaches', subtypes: ['beach'] },
  { label: 'Food & drink', subtypes: ['food'] },
  { label: 'Museums', subtypes: ['museum'] },
  { label: 'Walks & hikes', subtypes: ['hike'] },
  { label: 'Tours & sights', subtypes: ['tour'] },
  { label: 'Nightlife', subtypes: ['nightlife'] },
  { label: 'Other', subtypes: ['other'] },
];

export type PlaceSort = 'added' | 'time' | 'az';
export const PLACE_SORTS: { value: PlaceSort; label: string }[] = [
  { value: 'added', label: 'Most added' },
  { value: 'time', label: 'Time of day' },
  { value: 'az', label: 'A to Z' },
];
const TIME_ORDER: Record<string, number> = { morning: 0, afternoon: 1, evening: 2, 'full day': 3 };

export function filterPlaces(places: Place[], interest: string | undefined, sort: PlaceSort): Place[] {
  const subtypes = INTERESTS.find((i) => i.label === interest)?.subtypes;
  const out = subtypes ? places.filter((p) => subtypes.includes(p.subtype)) : [...places];
  if (sort === 'az') out.sort((a, b) => a.title.localeCompare(b.title));
  if (sort === 'time') out.sort((a, b) => (TIME_ORDER[a.timeOfDay ?? ''] ?? 4) - (TIME_ORDER[b.timeOfDay ?? ''] ?? 4));
  return out; // 'added' keeps buildCities' order
}
