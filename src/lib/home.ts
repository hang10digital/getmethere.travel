/**
 * The signed-in home screen: picks trips and cities for one person from their own trips and
 * their profile (home city or airport, dream destinations, travel styles).
 */
import type { CityStyle } from './discover';
import type { CitySummary } from './explore-index';
import type { Style, TripFacts } from './explore';
import { placeInfo } from './places';
import type { ItineraryItem, Trip, User } from './types';

/**
 * Places that count as the same "home" for "Leaving from": a city, its airports and the cities
 * close enough that people fly out of them. Lower case. Unknown places just match themselves.
 */
const AREAS: { name: string; places: string[] }[] = [
  { name: 'Southern California', places: ['san diego', 'san', 'los angeles', 'lax', 'orange county', 'sna', 'long beach', 'lgb', 'burbank', 'bur', 'santa barbara'] },
  { name: 'the Bay Area', places: ['san francisco', 'sfo', 'oakland', 'oak', 'san jose', 'sjc'] },
  { name: 'New York', places: ['new york', 'new york city', 'nyc', 'jfk', 'ewr', 'lga', 'newark', 'brooklyn'] },
  { name: 'Washington', places: ['washington', 'washington dc', 'dca', 'iad', 'bwi', 'baltimore'] },
  { name: 'Chicago', places: ['chicago', 'ord', 'mdw'] },
  { name: 'Seattle', places: ['seattle', 'sea', 'vancouver', 'yvr', 'portland', 'pdx'] },
  { name: 'Denver', places: ['denver', 'den', 'boulder'] },
  { name: 'Miami', places: ['miami', 'mia', 'fort lauderdale', 'fll'] },
  { name: 'London', places: ['london', 'lhr', 'lgw', 'stn', 'ltn', 'lcy'] },
  { name: 'Paris', places: ['paris', 'cdg', 'ory'] },
  { name: 'Lisbon', places: ['lisbon', 'lis'] },
  { name: 'Tokyo', places: ['tokyo', 'hnd', 'nrt'] },
  { name: 'Osaka', places: ['osaka', 'kix', 'itm', 'kyoto'] },
  { name: 'Sydney', places: ['sydney', 'syd'] },
];

const norm = (s?: string) => (s ?? '').trim().toLowerCase();

export type Home = { label: string; places: Set<string>; country?: string };

/** Where someone starts their trips from, worked out from their home city and airport. */
export function homeOf(user: Pick<User, 'homeCity' | 'homeAirport'>): Home | null {
  const own = [norm(user.homeCity), norm(user.homeAirport)].filter(Boolean);
  if (!own.length) return null;
  const places = new Set(own);
  for (const area of AREAS) if (own.some((p) => area.places.includes(p))) area.places.forEach((p) => places.add(p));
  const country = own.map((p) => placeInfo(p).country).find(Boolean);
  return { label: user.homeCity?.trim() || user.homeAirport!.toUpperCase(), places, country };
}

/**
 * Public trips that leave from near home. When none do, trips that leave from anywhere in the same
 * country, so the section is never empty just because nobody from your city has posted yet.
 */
export function tripsFromHome(home: Home, trips: Trip[], facts: Map<string, TripFacts>) {
  const near = trips.filter((t) => home.places.has(norm(facts.get(t.id)?.from)));
  if (near.length) return { title: `Leaving from near ${home.label}`, trips: near };
  if (!home.country) return { title: `Leaving from near ${home.label}`, trips: [] };
  const sameCountry = trips.filter((t) => {
    const from = facts.get(t.id)?.from;
    return !!from && placeInfo(from).country === home.country;
  });
  const country = home.country === 'United States' || home.country === 'United Kingdom' ? `the ${home.country}` : home.country;
  return { title: `Leaving from ${country}`, trips: sameCountry };
}

/** Words in a dream destination that say nothing about where it is ("Japan with kids"). */
const FILLER = new Set(['with', 'kids', 'the', 'and', 'in', 'of', 'on', 'a', 'to', 'trip', 'road', 'ring', 'winter', 'summer', 'spring', 'autumn', 'fall', 'island', 'islands', 'coast', 'country', 'north', 'south', 'east', 'west', 'tour']);

/** The words to look for in a trip for one dream destination. */
export function dreamWords(dream: string): string[] {
  const words = norm(dream.replace(/\(.*?\)/g, ' '))
    .split(/[^\p{L}]+/u)
    .filter((w) => w.length > 2 && !FILLER.has(w));
  return words.length ? words : [norm(dream)];
}

/** Public trips that go to any of the person's dream destinations, by place, country or continent. */
export function tripsToDreams(dreams: string[], trips: Trip[], facts: Map<string, TripFacts>) {
  const looks = dreams.map((d) => ({ dream: d, words: dreamWords(d) }));
  const out: { trip: Trip; dream: string }[] = [];
  for (const t of trips) {
    const f = facts.get(t.id);
    if (!f) continue;
    const where = [t.title, ...f.places, ...f.countries, ...f.continents].join(' ').toLowerCase();
    const hit = looks.find((l) => l.words.some((w) => new RegExp(`(^|[^\\p{L}])${w}`, 'u').test(where)));
    if (hit) out.push({ trip: t, dream: hit.dream });
  }
  return out;
}

/** Profile travel styles → the styles the explorer and city pages know about. */
const STYLE_MAP: Record<string, CityStyle | Style> = {
  Adventure: 'Outdoors',
  Outdoors: 'Outdoors',
  Backpacking: 'Outdoors',
  Camping: 'Camping',
  Beach: 'Beach',
  Food: 'Food',
  Culture: 'Culture',
  'City breaks': 'Culture',
  Nightlife: 'Nightlife',
  'Road trips': 'Road trip',
};

export function exploreStyles(travelStyles: string[] = []): string[] {
  return [...new Set(travelStyles.map((s) => STYLE_MAP[s]).filter(Boolean))];
}

/** Cities where people do what you like doing, best match first. Leaves out places you're already going. */
export function citiesForStyles<C extends Pick<CitySummary, 'key' | 'styles' | 'tripCount'>>(styles: string[], cities: C[], skip: Set<string>) {
  if (!styles.length) return [];
  return cities
    .map((c) => ({ city: c, score: c.styles.filter((s) => styles.includes(s)).length }))
    .filter((x) => x.score > 0 && !skip.has(x.city.key))
    .sort((a, b) => b.score - a.score || b.city.tripCount - a.city.tripCount)
    .map((x) => x.city);
}

/** Your trips that haven't ended, the one happening now or coming up soonest first. Undated trips last. */
export function upcomingTrips(trips: Trip[], today: string) {
  return trips
    .filter((t) => !t.endDate || t.endDate >= today)
    .sort((a, b) => (a.startDate ?? '9999').localeCompare(b.startDate ?? '9999') || b.createdAt.localeCompare(a.createdAt));
}

/** Ideas saved to your trips that aren't scheduled yet, newest trips first. */
export function savedIdeas(trips: Trip[], items: ItineraryItem[]) {
  const ids = new Map(trips.map((t) => [t.id, t]));
  return items.filter((i) => i.day === null && ids.has(i.tripId)).map((item) => ({ item, trip: ids.get(item.tripId)! }));
}

/** "Good morning" / "Good afternoon" / "Good evening" for the viewer's local time. */
export function greeting(now = new Date()) {
  const h = now.getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

/** Continents someone dreams of, from dream destinations like "Japan", "Patagonia" or "Europe". */
function dreamContinents(dreams: string[]): Set<string> {
  const out = new Set<string>();
  for (const d of dreams) {
    const info = placeInfo(d);
    if (info.continent) out.add(info.continent);
    for (const c of ['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania', 'Antarctica']) {
      if (d.toLowerCase().includes(c.toLowerCase())) out.add(c);
    }
    for (const w of dreamWords(d)) {
      const c = placeInfo(w).continent;
      if (c) out.add(c);
    }
  }
  return out;
}

/**
 * "Trips you may like": other people's trips that do what you like doing, go to the part of the world
 * you dream of, or come from people you follow, with popular trips breaking ties.
 */
export function tripsYouMayLike(
  user: Pick<User, 'travelStyles' | 'dreamDestinations'>,
  trips: Trip[],
  facts: Map<string, TripFacts>,
  followingIds: string[],
) {
  const styles = exploreStyles(user.travelStyles);
  const continents = dreamContinents(user.dreamDestinations ?? []);
  return trips
    .map((t) => {
      const f = facts.get(t.id);
      const shared = f ? f.styles.filter((s) => styles.includes(s)) : [];
      const dreamy = f ? f.continents.some((c) => continents.has(c)) : false;
      const score =
        shared.length * 3 + (dreamy ? 2 : 0) + (followingIds.includes(t.ownerId) ? 1 : 0) + Math.log10(1 + t.likes + t.copies * 3);
      const why = shared.length ? `For ${shared.slice(0, 2).join(' & ').toLowerCase()}` : dreamy ? 'Somewhere you dream of' : 'Popular';
      return { trip: t, score, why };
    })
    .sort((a, b) => b.score - a.score);
}

/** Travellers you might like to follow: same travel styles, same dreams, or from near you. */
export function suggestPeople(me: User, people: User[], followingIds: string[], home: Home | null) {
  const mine = new Set(me.travelStyles ?? []);
  const myDreams = new Set((me.dreamDestinations ?? []).flatMap(dreamWords));
  return people
    .filter((p) => p.id !== me.id && !followingIds.includes(p.id))
    .map((p) => {
      const styles = (p.travelStyles ?? []).filter((s) => mine.has(s));
      const dreams = (p.dreamDestinations ?? []).filter((d) => dreamWords(d).some((w) => myDreams.has(w)));
      const near = !!home && [norm(p.homeCity), norm(p.homeAirport)].some((x) => x && home.places.has(x));
      const score = styles.length * 2 + dreams.length * 2 + (near ? 3 : 0);
      const why = near
        ? `Also near ${home!.label}`
        : dreams.length
          ? `Also dreams of ${dreams[0]}`
          : styles.length
            ? `Also into ${styles.slice(0, 2).join(' & ').toLowerCase()}`
            : 'Plans great trips';
      return { person: p, score, why };
    })
    .sort((a, b) => b.score - a.score);
}
