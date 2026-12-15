/**
 * Place discovery, built from what travellers actually put in their public trips.
 *
 * A "city" is any place a public trip stays in or does something in, and a "place" is an activity or
 * a stay that shows up in those trips. We count how many trips include each place, when in the day
 * people do it, and how long they stay in the city. The shared places table (places.sql) adds what
 * trips can't: a Google place id and travellers' star ratings. See src/lib/place-info.ts.
 */
import { dayHoldsTogether } from './day-quality';
import { dayTitle } from './day-title';
import { daysBetween } from './dates';
import { itemTime } from './item-types';
import { experienceOf, operatorOf, planKind } from './plan-kind';
import { ticketForPlace } from './ticket-catalog';
import { placeInfo } from './places';
import { isListedPlace } from './travel-place';
import type { Category, ItineraryItem, Trip } from './types';

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'full day';

export type Tip = { text: string; userId: string; tripId: string };

/** Same words, ignoring case, spacing and punctuation: one tip shown once, however many plans carry it. */
export const tipKey = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/**
 * Adds a plan's note to a place's tips, unless it's empty, the place already has the same tip, or this
 * person already has a tip there (one tip per person per place, however many trips they took).
 */
export function addTip(tips: Tip[], text: string | undefined, userId: string, tripId: string): Tip[] {
  const t = text?.trim();
  if (t && !tips.some((x) => x.userId === userId || tipKey(x.text) === tipKey(t))) tips.push({ text: t, userId, tripId });
  return tips;
}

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
  /** What travellers did there, when their plan said ("Sunset", "Surf lesson"), most common first. */
  doing?: string[];
  /** The part of town, when a plan said ("Modern Times in North Park" → "North Park"). */
  area?: string;
  /**
   * Set when it's an operator rather than somewhere you go (Flagship Cruises, a surf school): the
   * experience it's listed under. Things to do shows these under Experiences (plan-kind.ts operatorOf).
   */
  operator?: string;
};

/**
 * A loose plan travellers had that isn't one place ("Dinner in Old Town"). Ideas never get their own
 * listing: Things to do shows them by area (or, for bookable ones, by experience). See plan-kind.ts.
 */
export type Idea = {
  key: string; // "<area key>|<slug>", unique within the city
  title: string; // "Dinner"
  area?: string;
  category: Category;
  subtype: string;
  location: string;
  trips: Trip[];
  tips: Tip[];
  timeOfDay?: TimeOfDay;
  experience?: string;
  photoUrl?: string;
};

/** Ideas in one part of town, and the real places travellers picked there. No `name`: around the city. */
export type IdeaArea = { key: string; name?: string; ideas: Idea[]; trips: Trip[]; places: Place[] };

/**
 * A bookable kind of thing to do ("Whale watching"), from every traveller who did it in the city however
 * they wrote it, with the places they did it at. Partners' offers hang off its name (src/lib/affiliate.ts).
 */
export type Experience = { key: string; name: string; ideas: Idea[]; places: Place[]; trips: Trip[] };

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
  places: Place[]; // real places in the city, most added first
  /** Loose ideas by part of town, busiest first (bookable ones are in `experiences` instead). */
  ideas: IdeaArea[];
  /** Bookable experiences, most done first. */
  experiences: Experience[];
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

/** What kind of day it is, from what people did (a hike makes it Outdoors), in CITY_STYLES order. */
export const dayStyles = (items: ItineraryItem[]): CityStyle[] =>
  CITY_STYLES.filter((st) => items.some((i) => i.category === 'activity' && STYLE_OF[i.subtype] === st));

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

type Draft = { place: Omit<Place, 'trips' | 'timeOfDay'>; trips: Set<Trip>; times: (TimeOfDay | undefined)[]; names: string[]; clock?: string[]; doing?: string[]; areas?: string[] };
type IdeaDraft = { idea: Omit<Idea, 'trips' | 'timeOfDay'>; trips: Set<Trip>; times: (TimeOfDay | undefined)[]; areaKey: string };

/** A trip item's key in the shared places table ("san diego/sunset-cliffs"), or null for an idea. */
export function itemPlaceKey(item: Pick<ItineraryItem, 'category' | 'subtype' | 'title' | 'details'>): string | null {
  const id = itemPlaceId(item);
  return id ? `${cityKeyOf(item.details.location) ?? 'anywhere'}/${id}` : null;
}

/** The page key a trip item's place has, or null when the item is an idea. "Sunset at Sunset Cliffs" → "sunset-cliffs". */
export function itemPlaceId(item: Pick<ItineraryItem, 'category' | 'subtype' | 'title' | 'details'>): string | null {
  const k = planKind(item, item.details.location?.split(',')[0]);
  return k.kind === 'place' ? placeId(k.name) : null;
}

/**
 * Whether other travellers may see this stay or activity: not an everyday stop like a barber, the gym or
 * a friend's house, and not hidden by an admin (travel-place.ts). Everything else is always listed.
 */
export function itemIsListed(item: Pick<ItineraryItem, 'category' | 'subtype' | 'title' | 'details'>): boolean {
  if (item.category !== 'stay' && item.category !== 'activity') return true;
  const city = cityKeyOf(item.details.location) ?? 'anywhere';
  if (item.category === 'stay') return isListedPlace(`${city}/${placeId(item.title)}`, item.title, item.details.everyday);
  const k = planKind(item, item.details.location?.split(',')[0]);
  if (k.kind === 'idea') return isListedPlace(null, k.what);
  return isListedPlace(`${city}/${placeId(k.name)}`, k.name, item.details.everyday);
}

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
      ideas: Map<string, IdeaDraft>;
      /** Places done on the same day as an idea in an area: area key → place id → days. */
      near: Map<string, Map<string, number>>;
      stays: Map<string, Draft>;
      days: SampleDay[];
      together: Record<string, Record<string, number>>;
    }
  >();
  const city = (key: string) => {
    let c = cities.get(key);
    if (!c) cities.set(key, (c = { names: [], trips: new Set(), nights: new Map(), months: new Map(), places: new Map(), ideas: new Map(), near: new Map(), stays: new Map(), days: [], together: {} }));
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
      // Everyday stops ("Mom's house") still count towards the city's nights, but get no listing.
      if (s.subtype !== 'rental' && itemIsListed(s)) {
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
        addTip(d.place.tips, s.details.notes, s.createdBy || trip.ownerId, trip.id);
      }
      if (!s.day) continue;
      c.names.push(s.details.location!.split(',')[0].trim());
      c.trips.add(trip);
      const nights = Math.max(daysBetween(s.day, s.details.endDay ?? s.day).length - 1, 0);
      c.nights.set(trip.id, (c.nights.get(trip.id) ?? 0) + nights);
      if (!c.months.has(trip.id)) c.months.set(trip.id, Number(s.day.slice(5, 7)) - 1);
    }

    const sampleDays = new Map<string, { cityKey: string; items: ItineraryItem[] }>();
    const ideaDays = new Map<string, { home: string; areaKey: string }[]>();
    const placeDays = new Map<string, { home: string; id: string }[]>();
    for (const item of tripItems) {
      if (item.category !== 'activity' || !itemIsListed(item)) continue;
      const where = cityKeyOf(item.details.location);
      if (!where) continue;
      const base = item.day ? stayCityOn(stays, item.day) : null;
      const dayTrip = !!base && base !== where;
      const home = dayTrip ? base! : where;
      const c = city(home);
      c.trips.add(trip);
      if (!dayTrip) c.names.push(item.details.location!.split(',')[0].trim());

      const town = item.details.location!.split(',')[0].trim();
      const kind = planKind(item, town);
      if (kind.kind === 'idea') {
        const area = kind.area ?? (dayTrip ? town : undefined);
        const areaKey = area ? slug(area) : '';
        const ik = `${areaKey}|${placeId(kind.what)}`;
        let d = c.ideas.get(ik);
        if (!d) {
          d = {
            idea: { key: ik, title: kind.what.charAt(0).toUpperCase() + kind.what.slice(1), area, category: item.category, subtype: item.subtype, location: town, tips: [], experience: kind.experience },
            trips: new Set(),
            times: [],
            areaKey,
          };
          c.ideas.set(ik, d);
        }
        d.trips.add(trip);
        d.times.push(timeOfDay(item, dayTrip));
        d.idea.photoUrl ??= item.details.photoUrl;
        addTip(d.idea.tips, item.details.notes, item.createdBy || trip.ownerId, trip.id);
        if (item.day) (ideaDays.get(item.day) ?? ideaDays.set(item.day, []).get(item.day)!).push({ home, areaKey });
        continue;
      }
      const id = placeId(kind.name);
      if (item.day) (placeDays.get(item.day) ?? placeDays.set(item.day, []).get(item.day)!).push({ home, id });
      let d = c.places.get(id);
      if (!d) {
        d = {
          place: {
            key: id,
            title: kind.name.trim(),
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
      if (kind.doing) (d.doing ??= []).push(kind.doing.charAt(0).toUpperCase() + kind.doing.slice(1));
      if (kind.area) (d.areas ??= []).push(kind.area);
      if (item.time && !dayTrip) (d.clock ??= []).push(item.time.slice(0, 5));
      d.place.photoUrl ??= item.details.photoUrl;
      addTip(d.place.tips, item.details.notes, item.createdBy || trip.ownerId, trip.id);

      if (item.day && (base === home || !base)) {
        const k = item.day;
        const sd = sampleDays.get(k) ?? { cityKey: home, items: [] };
        if (sd.cityKey === home) sd.items.push(item);
        sampleDays.set(k, sd);
      }
    }

    // Places done the same day as an idea in an area are likely near it.
    for (const [day, ideasThatDay] of ideaDays) {
      for (const { home, areaKey } of ideasThatDay) {
        if (!areaKey) continue;
        const near = city(home).near;
        const m = near.get(areaKey) ?? near.set(areaKey, new Map()).get(areaKey)!;
        for (const p of placeDays.get(day) ?? []) if (p.home === home) m.set(p.id, (m.get(p.id) ?? 0) + 1);
      }
    }

    const dayList = [...sampleDays.entries()].sort(([a], [b]) => a.localeCompare(b));
    for (const [day, sd] of dayList) {
      if (sd.items.length < 2) continue;
      const c = city(sd.cityKey);
      // Every pair of places done that day fits in one day.
      const keys = [...new Set(sd.items.map(itemPlaceId).filter((k): k is string => !!k))];
      for (const a of keys)
        for (const b of keys) if (a !== b) (c.together[a] ??= {})[b] = (c.together[a][b] ?? 0) + 1;
      const sorted = [...sd.items].sort((a, b) => itemTime(a).localeCompare(itemTime(b)));
      const cityName = mostCommon(c.names) ?? sd.cityKey;
      // Only days that hold together are shown as sample days (3+ stops, times that fit, real places).
      if (!dayHoldsTogether(sorted, cityName)) continue;
      const away = sorted.find((i) => cityKeyOf(i.details.location) !== sd.cityKey);
      const title = dayTitle(sorted, cityName, away?.details.location?.split(',')[0].trim());
      const photoUrl = sorted.find((i) => i.details.photoUrl)?.details.photoUrl;
      c.days.push({ id: dayId(day, trip.id), cityKey: sd.cityKey, title, trip, day, items: sorted, photoUrl });
    }
  }

  const byLikes = (a: Trip, b: Trip) => b.likes + b.copies * 3 - (a.likes + a.copies * 3);
  const out: City[] = [];
  for (const [key, c] of cities) {
    const places = [...c.places.values()].map(
      (d): Place => ({
        ...d.place,
        trips: [...d.trips].sort(byLikes),
        timeOfDay: mostCommon(d.times, true),
        usualTime: middleTime(d.clock),
        ...(d.doing ? { doing: byCount(d.doing) } : {}),
        ...(d.areas ? { area: mostCommon(d.areas) } : {}),
      }),
    );
    for (const p of places) {
      const op = operatorOf(p.title, p.doing, ticketForPlace(`${cityKeyOf(p.location) ?? key}/${p.key}`)?.kind);
      if (op) p.operator = op;
    }
    places.sort((a, b) => b.trips.length - a.trips.length || byLikes(a.trips[0], b.trips[0]) || a.title.localeCompare(b.title));
    const name = mostCommon(c.names) ?? key;
    const info = placeInfo(name);
    const cityTrips = [...c.trips].sort(byLikes);
    const inCity = places.filter((p) => !p.dayTrip);
    const { ideas, experiences } = groupIdeas(c.ideas, c.near, places, key, byLikes);
    // A variety of days: the best few, one per trip where there are enough trips, then the next fullest.
    // Days from trips that already happened first, then the fullest.
    const today = new Date().toISOString().slice(0, 10);
    const happened = (d: SampleDay) => (d.trip.endDate && d.trip.endDate < today ? 1 : 0);
    const allDays = [...c.days].sort((a, b) => happened(b) - happened(a) || b.items.length - a.items.length || byLikes(a.trip, b.trip));
    const days: SampleDay[] = [];
    for (const d of allDays) if (days.length < SAMPLE_DAYS && !days.some((x) => x.trip.id === d.trip.id)) days.push(d);
    for (const d of allDays) if (days.length < SAMPLE_DAYS && !days.includes(d)) days.push(d);
    if (!inCity.length && !ideas.length && !experiences.length && !c.nights.size && !opts.keepEmpty) continue;
    out.push({
      key,
      name,
      country: info.country,
      continent: info.continent,
      photoUrl: cityTrips.find((t) => t.coverUrl)?.coverUrl ?? inCity.find((p) => p.photoUrl)?.photoUrl,
      trips: cityTrips,
      places: inCity,
      ideas,
      experiences,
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
    .filter((c) => opts.keepEmpty || c.places.length + c.dayTrips.length + c.ideas.length + c.experiences.length > 0)
    .sort((a, b) => b.trips.length - a.trips.length || b.places.length - a.places.length || a.name.localeCompare(b.name));
}

/**
 * One place worked out straight from public trips: every stay or activity whose name gives this slug
 * and whose location is in this city. Works for places in any city, even ones too quiet for a city page.
 */
export function placeFromTrips(trips: Trip[], items: ItineraryItem[], cityKey: string, key: string): Place | null {
  const byId = new Map(trips.map((t) => [t.id, t]));
  const hits = items.filter(
    (i) => (i.category === 'stay' || i.category === 'activity') && byId.has(i.tripId) && itemPlaceId(i) === key && (cityKeyOf(i.details.location) ?? 'anywhere') === cityKey,
  );
  if (!hits.length) return null;
  const first = hits.find((i) => i.details.photoUrl) ?? hits[0];
  const kinds = hits.map((i) => planKind(i, i.details.location?.split(',')[0]));
  const names = kinds.map((k) => (k.kind === 'place' ? k.name : ''));
  const doing = kinds.flatMap((k) => (k.kind === 'place' && k.doing ? [k.doing.charAt(0).toUpperCase() + k.doing.slice(1)] : []));
  const areas = kinds.flatMap((k) => (k.kind === 'place' && k.area ? [k.area] : []));
  const tripSet = new Set(hits.map((i) => byId.get(i.tripId)!));
  const byLikes = (a: Trip, b: Trip) => b.likes + b.copies * 3 - (a.likes + a.copies * 3);
  return {
    key,
    title: mostCommon(names) ?? first.title,
    cityKey,
    location: first.details.location?.split(',')[0].trim() ?? '',
    category: first.category,
    subtype: mostCommon(hits.map((i) => i.subtype)) ?? first.subtype,
    photoUrl: first.details.photoUrl,
    trips: [...tripSet].sort(byLikes),
    tips: hits.reduce<Tip[]>((tips, i) => addTip(tips, i.details.notes, i.createdBy || byId.get(i.tripId)!.ownerId, i.tripId), []),
    timeOfDay: first.category === 'activity' ? mostCommon(hits.map((i) => timeOfDay(i, false)), true) : undefined,
    dayTrip: false,
    ...(doing.length ? { doing: byCount(doing) } : {}),
    ...(areas.length ? { area: mostCommon(areas) } : {}),
  };
}

/**
 * Where an old link to a plan's own page should go now: "sunset-at-sunset-cliffs" → "sunset-cliffs".
 * Null when no public plan had that title, or it's an idea (which has no page).
 */
export function movedPlaceKey(items: ItineraryItem[], cityKey: string, key: string): string | null {
  for (const i of items) {
    if (i.category !== 'activity' || placeId(i.title) !== key || (cityKeyOf(i.details.location) ?? 'anywhere') !== cityKey) continue;
    const now = itemPlaceId(i);
    if (now && now !== key) return now;
  }
  return null;
}

/** Distinct values, the most common first. */
function byCount(values: string[]): string[] {
  const counts = new Map<string, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([v]) => v);
}

/**
 * Ideas into areas and experiences. An area's places are the real ones travellers picked there: in that
 * area by their own plan ("Modern Times in North Park"), named after it ("Old Town San Diego"), or done
 * the same day as an idea there.
 */
function groupIdeas(
  drafts: Map<string, IdeaDraft>,
  near: Map<string, Map<string, number>>,
  places: Place[],
  cityKey: string,
  byLikes: (a: Trip, b: Trip) => number,
): { ideas: IdeaArea[]; experiences: Experience[] } {
  const ideas = [...drafts.values()].map(
    (d): Idea & { areaKey: string } => ({ ...d.idea, trips: [...d.trips].sort(byLikes), timeOfDay: mostCommon(d.times, true), areaKey: d.areaKey }),
  );
  const tripsOf = (list: { trips: Trip[] }[]) => [...new Set(list.flatMap((x) => x.trips))].sort(byLikes);
  const busiest = (a: { trips: Trip[] }, b: { trips: Trip[] }) => b.trips.length - a.trips.length;
  const inCity = places.filter((p) => !p.dayTrip);
  const cityWords = new RegExp(`\\s+${cityKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');

  const areas = new Map<string, IdeaArea>();
  for (const i of ideas) {
    if (i.experience) continue;
    let a = areas.get(i.areaKey);
    if (!a) areas.set(i.areaKey, (a = { key: i.areaKey || 'around', name: i.area, ideas: [], trips: [], places: [] }));
    a.ideas.push(i);
  }
  for (const a of areas.values()) {
    a.ideas.sort(busiest);
    a.trips = tripsOf(a.ideas);
    if (!a.name) continue;
    const sameDay = near.get(a.key) ?? new Map<string, number>();
    // Same day only counts for the same kind of thing: dinner in Old Town and a restaurant, not the zoo.
    const kinds = new Set(a.ideas.map((i) => i.subtype));
    const score = (p: Place) =>
      (p.area && slug(p.area) === a.key ? 10 : 0) +
      (slug(p.title.replace(cityWords, '')) === a.key || slug(p.title).startsWith(`${a.key}-`) ? 8 : 0) +
      // Same day only counts when it happened on two days or more, and never for a place that says it's
      // elsewhere (SeaWorld: Mission Bay): one day can cover two areas, like SeaWorld and then Coronado.
      (kinds.has(p.subtype) && !(p.area && slug(p.area) !== a.key) && (sameDay.get(p.key) ?? 0) >= 2 ? (sameDay.get(p.key) ?? 0) * 2 : 0);
    a.places = inCity
      .map((p) => ({ p, s: score(p) }))
      .filter((x) => x.s > 0)
      .sort((x, y) => y.s - x.s || y.p.trips.length - x.p.trips.length)
      .slice(0, 6)
      .map((x) => x.p);
  }

  const exps = new Map<string, Experience>();
  const exp = (name: string) => {
    const k = slug(name);
    return exps.get(k) ?? exps.set(k, { key: k, name, ideas: [], places: [], trips: [] }).get(k)!;
  };
  for (const i of ideas) if (i.experience) exp(i.experience).ideas.push(i);
  // Places people did an experience at ("Surf lesson at La Jolla Shores") are where to do it, and an
  // operator (Flagship Cruises) is who to book it with.
  for (const p of places) {
    const kinds = new Set((p.doing ?? []).map((d) => experienceOf(d)).filter((x): x is string => !!x));
    if (p.operator) kinds.add(p.operator);
    for (const k of kinds) exp(k).places.push(p);
  }
  for (const e of exps.values()) {
    e.ideas.sort(busiest);
    e.trips = tripsOf([...e.ideas, ...e.places]);
  }
  return {
    // Ideas with no area last: they're the loosest.
    ideas: [...areas.values()].sort((a, b) => Number(!a.name) - Number(!b.name) || b.trips.length - a.trips.length),
    experiences: [...exps.values()].sort((a, b) => b.trips.length - a.trips.length || a.name.localeCompare(b.name)),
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

/** A well-known place from the free catalog (Wikidata imports): see loadFamousPlaces in api.ts. */
export type CatalogEntry = { slug: string; name: string; subtype: string; location: string; photoUrl?: string; fame: number };

const nameWords = (s: string) =>
  new Set(
    slug(s.replace(/^(the|a|an)\s+/i, ''))
      .split('-')
      .filter((w) => w.length >= 3 && !CATALOG_GENERIC.has(w)),
  );
const CATALOG_GENERIC = new Set('the and for with from hotel museum park beach national historic historical site landmark state house'.split(' '));

/**
 * Same place, by name: the catalog's dedupe rule (catalog_same_name in catalog-import.sql, same_name in
 * scripts/wikidata/import_places.py). Same slug, or one name holds every real word of the other (2+ words).
 */
export function sameCatalogName(a: string, b: string): boolean {
  if (placeId(a) === placeId(b)) return true;
  const wa = nameWords(a);
  const wb = nameWords(b);
  const [small, big] = wa.size <= wb.size ? [wa, wb] : [wb, wa];
  return small.size >= 2 && [...small].every((w) => big.has(w));
}

/**
 * A city page with the catalog's well-known places added after the ones travellers picked, so a city
 * shows its sights even before anyone has been. Places already there (by key or by name) aren't repeated.
 * With no city yet (nobody has been), the catalog alone makes one when it has a few places.
 */
export function withCatalog(city: City | undefined, key: string, catalog: CatalogEntry[]): City | undefined {
  if (!catalog.length) return city;
  const have = city ? [...city.places, ...city.dayTrips, ...city.stays] : [];
  const extra: Place[] = [];
  for (const c of catalog) {
    if (have.some((p) => p.key === c.slug || sameCatalogName(p.title, c.name))) continue;
    if (extra.some((p) => p.key === c.slug)) continue;
    extra.push({
      key: c.slug,
      title: c.name,
      cityKey: key,
      location: c.location,
      category: 'activity',
      subtype: c.subtype,
      photoUrl: c.photoUrl,
      trips: [],
      tips: [],
      dayTrip: false,
    });
  }
  if (city) return extra.length ? { ...city, places: [...city.places, ...extra] } : city;
  if (extra.length < 3) return undefined;
  const info = placeInfo(extra[0].location);
  const name = extra[0].location.split(',')[0].trim() || key;
  return {
    key,
    name,
    country: info.country,
    continent: info.continent,
    photoUrl: extra.find((p) => p.photoUrl)?.photoUrl,
    trips: [],
    places: extra,
    ideas: [],
    experiences: [],
    dayTrips: [],
    stays: [],
    nights: [],
    sampleDays: [],
    days: [],
    monthCounts: MONTHS.map(() => 0),
    styles: CITY_STYLES.filter((st) => extra.some((p) => STYLE_OF[p.subtype] === st)),
    months: [],
    together: {},
  };
}

