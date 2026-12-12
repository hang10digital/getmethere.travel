/**
 * Place discovery, built from what travellers actually put in their public trips.
 *
 * A "city" is any place a public trip stays in or does something in, and a "place" is an activity or
 * a stay that shows up in those trips. We count how many trips include each place, when in the day
 * people do it, and how long they stay in the city. The shared places table (places.sql) adds what
 * trips can't: a Google place id and travellers' star ratings. See src/lib/place-info.ts.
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
  /** The usual start time travellers give it ("09:30"), the middle of their times. */
  usualTime?: string;
  /** Done as a day out from this city (it's somewhere else, but they slept in the city). */
  dayTrip: boolean;
};

/** How many sample days a city page shows before "View all". */
export const SAMPLE_DAYS = 3;

export type SampleDay = { id: string; cityKey: string; title: string; trip: Trip; day: string; items: ItineraryItem[]; photoUrl?: string };

/** A sample day's url id: its date then its trip, e.g. "2027-03-08~t-syd-maya". */
export const dayId = (day: string, tripId: string) => `${day}~${tripId}`;

export type City = {
  key: string;
  name: string;
  country?: string;
  continent?: string;
  photoUrl?: string;
  trips: Trip[];
  places: Place[]; // in the city, most added first
  dayTrips: Place[]; // places elsewhere that people visit on a day out from the city
  stays: Place[]; // hotels, hostels and campsites people stay at, most stayed first
  nights: number[]; // nights each trip spent here
  sampleDays: SampleDay[]; // a few varied days, one per trip
  days: SampleDay[]; // every day travellers planned here, fullest first
  monthCounts: number[]; // trips here by month, January first
  styles: CityStyle[]; // what people do there
  months: string[]; // months trips go, in calendar order
  /** Things to do that travellers did on the same day, by place key: proof two places fit in one day. */
  together: Record<string, Record<string, number>>;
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

/** Letters that don't split into a base letter and an accent, spelled out as Postgres' unaccent does. */
const SPELLED: Record<string, string> = { ß: 'ss', æ: 'ae', ø: 'o', œ: 'oe', ł: 'l', đ: 'd', þ: 'th', ð: 'd', ı: 'i' };

/** "Smørrebrød lunch" → "smorrebrod-lunch". Must match place_slug() in places.sql. */
export const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[ßæøœłđþðı]/g, (c) => SPELLED[c])
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/**
 * A city's address in links: "san diego" → "san-diego", "São Paulo" → "sao-paulo". Names in other
 * scripts (東京) have no letters to keep, so they stay as they are and get encoded.
 */
export const citySlug = (key: string) => slug(key) || encodeURIComponent(key);

/**
 * The city key a link means. Takes clean links ("san-diego") and old ones ("san%20diego"): a city we
 * know by key or by slug first, then the place's own town (`where`), then hyphens read as spaces.
 */
export function cityKeyFromParam(raw: string | undefined, known: { key: string }[], where?: string): string {
  let decoded = raw ?? '';
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    // a stray % in a typed link: use it as it is
  }
  decoded = decoded.toLowerCase();
  if (known.some((c) => c.key === decoded)) return decoded;
  const bySlug = known.find((c) => citySlug(c.key) === decoded);
  if (bySlug) return bySlug.key;
  const town = cityKeyOf(where);
  if (town && citySlug(town) === decoded) return town;
  return decoded.replace(/-/g, ' ');
}

/** Groups the same activity typed slightly differently ("The Rocks Markets" / "the rocks markets"). */
export const placeId = (title: string) => slug(title.replace(/^(the|a|an)\s+/i, ''));

/**
 * A place's id in the shared places table: "<city key>/<slug>", from where it is (not where people slept),
 * e.g. "coronado/hotel-del-coronado". The database works out the same key (places.sql: place_slug).
 */
export function placeKeyOf(title: string, location: string | undefined): string {
  return `${cityKeyOf(location) ?? 'anywhere'}/${placeId(title)}`;
}

function timeOfDay(item: ItineraryItem, dayTrip: boolean): TimeOfDay | undefined {
  if (dayTrip || /day trip/i.test(item.title)) return 'full day';
  if (!item.time) return undefined;
  const h = Number(item.time.slice(0, 2));
  // A late-morning meal is lunch, not a morning out.
  if (item.subtype === 'food' && h === 11) return 'afternoon';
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

type Draft = { place: Omit<Place, 'trips' | 'timeOfDay'>; trips: Set<Trip>; times: (TimeOfDay | undefined)[]; names: string[]; clock?: string[] };

/** The middle value of some "HH:MM" times. */
const middleTime = (times: string[] | undefined) => (times?.length ? [...times].sort()[Math.floor((times.length - 1) / 2)] : undefined);

/** Works out every city and place from public trips and their items. Cities with the most trips come first. */
export function buildCities(trips: Trip[], items: ItineraryItem[], opts: { keepEmpty?: boolean } = {}): City[] {
  const byTrip = new Map<string, ItineraryItem[]>();
  for (const i of items) byTrip.set(i.tripId, [...(byTrip.get(i.tripId) ?? []), i]);

  const cities = new Map<
    string,
    {
      names: string[];
      trips: Set<Trip>;
      nights: Map<string, number>;
      months: Map<string, number>;
      places: Map<string, Draft>;
      stays: Map<string, Draft>;
      days: SampleDay[];
      together: Record<string, Record<string, number>>;
    }
  >();
  const city = (key: string) => {
    let c = cities.get(key);
    if (!c) cities.set(key, (c = { names: [], trips: new Set(), nights: new Map(), months: new Map(), places: new Map(), stays: new Map(), days: [], together: {} }));
    return c;
  };

  for (const trip of trips) {
    const tripItems = byTrip.get(trip.id) ?? [];
    const stays = tripItems.filter((i) => i.category === 'stay');

    for (const s of stays) {
      const key = cityKeyOf(s.details.location);
      if (!key) continue;
      const c = city(key);
      // Hotels, hostels and campsites are places with their own page. Rentals ("Airbnb in Alfama") aren't.
      if (s.subtype !== 'rental') {
        const id = placeId(s.title);
        let d = c.stays.get(id);
        if (!d) {
          d = {
            place: { key: id, title: s.title.trim(), cityKey: key, location: s.details.location!.split(',')[0].trim(), category: 'stay', subtype: s.subtype, tips: [], dayTrip: false },
            trips: new Set(),
            times: [],
            names: [],
          };
          c.stays.set(id, d);
        }
        d.trips.add(trip);
        d.place.photoUrl ??= s.details.photoUrl;
        if (s.details.notes) d.place.tips.push({ text: s.details.notes, userId: s.createdBy || trip.ownerId, tripId: trip.id });
      }
      if (!s.day) continue;
      c.names.push(s.details.location!.split(',')[0].trim());
      c.trips.add(trip);
      const nights = Math.max(daysBetween(s.day, s.details.endDay ?? s.day).length - 1, 0);
      c.nights.set(trip.id, (c.nights.get(trip.id) ?? 0) + nights);
      if (!c.months.has(trip.id)) c.months.set(trip.id, Number(s.day.slice(5, 7)) - 1);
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
      if (item.time && !dayTrip) (d.clock ??= []).push(item.time.slice(0, 5));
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
      // Every pair of places done that day fits in one day.
      const keys = [...new Set(sd.items.map((i) => placeId(i.title)))];
      for (const a of keys)
        for (const b of keys) if (a !== b) (c.together[a] ??= {})[b] = (c.together[a][b] ?? 0) + 1;
      const sorted = [...sd.items].sort((a, b) => itemTime(a).localeCompare(itemTime(b)));
      const away = sorted.find((i) => cityKeyOf(i.details.location) !== sd.cityKey);
      const first = !seen.has(sd.cityKey);
      seen.add(sd.cityKey);
      const name = mostCommon(c.names) ?? sd.cityKey;
      const title = away ? `A day out to ${away.details.location}` : first ? `A first day in ${name}` : `A day in ${name}`;
      const photoUrl = sorted.find((i) => i.details.photoUrl)?.details.photoUrl;
      c.days.push({ id: dayId(day, trip.id), cityKey: sd.cityKey, title, trip, day, items: sorted, photoUrl });
    }
  }

  const byLikes = (a: Trip, b: Trip) => b.likes + b.copies * 3 - (a.likes + a.copies * 3);
  const out: City[] = [];
  for (const [key, c] of cities) {
    const places = [...c.places.values()].map(
      (d): Place => ({ ...d.place, trips: [...d.trips].sort(byLikes), timeOfDay: mostCommon(d.times, true), usualTime: middleTime(d.clock) }),
    );
    places.sort((a, b) => b.trips.length - a.trips.length || byLikes(a.trips[0], b.trips[0]) || a.title.localeCompare(b.title));
    const name = mostCommon(c.names) ?? key;
    const info = placeInfo(name);
    const cityTrips = [...c.trips].sort(byLikes);
    const inCity = places.filter((p) => !p.dayTrip);
    // A variety of days: the best few, one per trip where there are enough trips, then the next fullest.
    const allDays = [...c.days].sort((a, b) => b.items.length - a.items.length || byLikes(a.trip, b.trip));
    const days: SampleDay[] = [];
    for (const d of allDays) if (days.length < SAMPLE_DAYS && !days.some((x) => x.trip.id === d.trip.id)) days.push(d);
    for (const d of allDays) if (days.length < SAMPLE_DAYS && !days.includes(d)) days.push(d);
    if (!inCity.length && !c.nights.size && !opts.keepEmpty) continue;
    out.push({
      key,
      name,
      country: info.country,
      continent: info.continent,
      photoUrl: cityTrips.find((t) => t.coverUrl)?.coverUrl ?? inCity.find((p) => p.photoUrl)?.photoUrl,
      trips: cityTrips,
      places: inCity,
      dayTrips: places.filter((p) => p.dayTrip),
      stays: [...c.stays.values()]
        .map((d): Place => ({ ...d.place, trips: [...d.trips].sort(byLikes) }))
        .sort((a, b) => b.trips.length - a.trips.length || byLikes(a.trips[0], b.trips[0]) || a.title.localeCompare(b.title)),
      nights: [...c.nights.values()].filter((n) => n > 0).sort((a, b) => a - b),
      sampleDays: days,
      days: allDays,
      monthCounts: MONTHS.map((_, m) => {
        const fromStays = [...c.months.values()].filter((x) => x === m).length;
        const undated = cityTrips.filter((t) => !c.months.has(t.id) && t.startDate && Number(t.startDate.slice(5, 7)) - 1 === m).length;
        return fromStays + undated;
      }),
      together: c.together,
      styles: CITY_STYLES.filter((st) => places.some((p) => STYLE_OF[p.subtype] === st)),
      months: MONTHS.filter(
        (_, m) => [...c.months.values()].includes(m) || cityTrips.some((t) => t.startDate && Number(t.startDate.slice(5, 7)) - 1 === m),
      ),
    });
  }
  // Only cities people actually do things in are worth a page.
  return out
    .filter((c) => opts.keepEmpty || c.places.length + c.dayTrips.length > 0)
    .sort((a, b) => b.trips.length - a.trips.length || b.places.length - a.places.length || a.name.localeCompare(b.name));
}

/**
 * One place worked out straight from public trips: every stay or activity whose name gives this slug
 * and whose location is in this city. Works for places in any city, even ones too quiet for a city page.
 */
export function placeFromTrips(trips: Trip[], items: ItineraryItem[], cityKey: string, key: string): Place | null {
  const byId = new Map(trips.map((t) => [t.id, t]));
  const hits = items.filter(
    (i) => (i.category === 'stay' || i.category === 'activity') && byId.has(i.tripId) && placeId(i.title) === key && (cityKeyOf(i.details.location) ?? 'anywhere') === cityKey,
  );
  if (!hits.length) return null;
  const first = hits.find((i) => i.details.photoUrl) ?? hits[0];
  const tripSet = new Set(hits.map((i) => byId.get(i.tripId)!));
  const byLikes = (a: Trip, b: Trip) => b.likes + b.copies * 3 - (a.likes + a.copies * 3);
  return {
    key,
    title: mostCommon(hits.map((i) => i.title.trim())) ?? first.title,
    cityKey,
    location: first.details.location?.split(',')[0].trim() ?? '',
    category: first.category,
    subtype: mostCommon(hits.map((i) => i.subtype)) ?? first.subtype,
    photoUrl: first.details.photoUrl,
    trips: [...tripSet].sort(byLikes),
    tips: hits.filter((i) => i.details.notes).map((i) => ({ text: i.details.notes!, userId: i.createdBy || byId.get(i.tripId)!.ownerId, tripId: i.tripId })),
    timeOfDay: first.category === 'activity' ? mostCommon(hits.map((i) => timeOfDay(i, false)), true) : undefined,
    dayTrip: false,
  };
}

export function timeLabel(t?: TimeOfDay): string | undefined {
  if (!t) return undefined;
  return t === 'full day' ? 'Full day' : `Usually ${t === 'afternoon' ? 'an afternoon' : t === 'evening' ? 'an evening' : 'a morning'}`;
}

/** Each filter matches any of its picks; an empty list means no filter. */
export type CityFilters = {
  query: string;
  continent: string[];
  country: string[];
  style: CityStyle[];
  stay: StayLength[];
  month: string[];
};

/**
 * Cities matching a search and filters. The search looks at the city, its country and its things to do,
 * so "ferry" finds Sydney. `hits` are the things to do that matched, to show why a city came up.
 */
export function filterCities(cities: City[], f: CityFilters): { city: City; hits: Place[] }[] {
  const words = f.query.toLowerCase().split(/\s+/).filter(Boolean);
  const out: { city: City; hits: Place[] }[] = [];
  for (const c of cities) {
    if (f.continent.length && !f.continent.includes(c.continent ?? '')) continue;
    if (f.country.length && !f.country.includes(c.country ?? '')) continue;
    if (f.style.length && !f.style.some((st) => c.styles.includes(st))) continue;
    if (f.stay.length && !f.stay.includes(stayLength(c) as StayLength)) continue;
    if (f.month.length && !f.month.some((m) => c.months.includes(m))) continue;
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
const TIME_ORDER: Record<string, number> = { morning: 0, afternoon: 1, evening: 2, 'full day': 3 };

export function filterPlaces(places: Place[], interest: string | undefined, sort: PlaceSort): Place[] {
  const subtypes = INTERESTS.find((i) => i.label === interest)?.subtypes;
  const out = subtypes ? places.filter((p) => subtypes.includes(p.subtype)) : [...places];
  if (sort === 'az') out.sort((a, b) => a.title.localeCompare(b.title));
  if (sort === 'time') out.sort((a, b) => (TIME_ORDER[a.timeOfDay ?? ''] ?? 4) - (TIME_ORDER[b.timeOfDay ?? ''] ?? 4));
  return out; // 'added' keeps buildCities' order
}

/** The nights range on its own, e.g. "4–5 nights", for a stat tile. */
export function nightsRange(nights: number[]): string | null {
  if (!nights.length) return null;
  const lo = nights[Math.floor((nights.length - 1) * 0.34)];
  const hi = nights[Math.ceil((nights.length - 1) * 0.66)];
  return lo === hi ? `${lo} ${lo === 1 ? 'night' : 'nights'}` : `${lo}–${hi} nights`;
}

const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The busiest months, e.g. "Jan, Feb, Mar", in calendar order. */
export function topMonths(c: City, n = 3): string | null {
  const ranked = c.monthCounts
    .map((count, m) => ({ count, m }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count || a.m - b.m)
    .slice(0, n)
    .sort((a, b) => a.m - b.m);
  return ranked.length ? ranked.map((x) => SHORT[x.m]).join(', ') : null;
}

/** How travellers get to a day trip, read from their tips ("Train from Central to Katoomba"). */
export const GETTING_THERE: { label: string; words: RegExp }[] = [
  { label: 'Train', words: /\btrains?\b|\brail\b/i },
  { label: 'Ferry', words: /\bferry|\bferries|\bboat\b/i },
  { label: 'Bus', words: /\bbus(es)?\b|\bcoach\b/i },
  { label: 'Car', words: /\bdrive\b|\bdriving\b|\bcar\b|\bhire\b/i },
  { label: 'Tour', words: /\btours?\b|\bguided\b/i },
];

export function gettingThere(p: Place): string[] {
  const text = `${p.title} ${p.tips.map((t) => t.text).join(' ')}`;
  return GETTING_THERE.filter((g) => g.words.test(text)).map((g) => g.label);
}

/** A search over a place's name, where it is and its tips. */
export function placeMatches(p: Place, query: string): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const text = `${p.title} ${p.location} ${p.tips.map((t) => t.text).join(' ')}`.toLowerCase();
  return words.every((w) => text.includes(w));
}
