/**
 * The signed-in home screen: picks trips and cities for one person from their own trips and
 * their profile (home city or airport, dream destinations, travel styles).
 */
import type { City, CityStyle } from './discover';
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
function dreamWords(dream: string): string[] {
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
export function citiesForStyles(styles: string[], cities: City[], skip: Set<string>) {
  if (!styles.length) return [];
  return cities
    .map((c) => ({ city: c, score: c.styles.filter((s) => styles.includes(s)).length }))
    .filter((x) => x.score > 0 && !skip.has(x.city.key))
    .sort((a, b) => b.score - a.score || b.city.trips.length - a.city.trips.length)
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
