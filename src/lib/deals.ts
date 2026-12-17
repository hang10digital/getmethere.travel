/**
 * Flight and hotel deals for Explore.
 *
 * Flights are real when Travelpayouts is set up (see lib/fares.ts and api/fares.ts); SAMPLE_FLIGHT_DEALS
 * only shows until the server has a token. There is no hotel price feed (Travelpayouts closed Hotellook
 * in 2025), so the hotels are a curated list with no made-up prices: each links to Booking.com through
 * our partner link for real rates.
 */
import { norm, regionNameOf, resolvePlace, type Place } from './geo';
import { homeOf } from './home';
import type { NewItem } from './store';
import type { User } from './types';
import { hotelProgramOf, statusIn, type Program, type Wallet } from './wallet';

export type FlightDeal = {
  id: string;
  from: string; // IATA
  fromCity: string;
  to: string; // IATA
  toCity: string;
  country: string;
  airline: string;
  stops: number;
  cabin: 'Economy' | 'Premium economy' | 'Business' | 'First';
  price: number; // USD round trip
  /** Typical price, for "% off". Real fares don't have one. */
  usual?: number;
  depart: string; // YYYY-MM-DD, an example date that has this fare
  /** Empty for a one-way fare. */
  return: string;
  /** A real fare from Travelpayouts, with a booking link. */
  live?: boolean;
  link?: string;
  /** Two-letter IATA airline code, for the logo. */
  airlineCode?: string;
  /** An award fare: the points it costs (`price` is then the taxes and fees in USD). */
  points?: number;
  /** The rewards guide id it books through ("aeroplan"). */
  pointsProgram?: string;
};

export type HotelDeal = {
  id: string;
  name: string;
  city: string;
  country: string;
  /** Sample deal prices and dates: only on our 30 picks, never on catalog hotels. */
  nightly?: number; // USD
  usual?: number;
  checkIn?: string;
  checkOut?: string;
  /** Short reason it's a deal: "4th night free". */
  note?: string;
  /** hotel unless the catalog says hostel, resort, camping… */
  subtype?: string;
  /** The catalog's own photo, when it has one. */
  photoUrl?: string;
  /** Hotel class from OpenStreetMap, 1 to 5. */
  stars?: number;
  /** How well known it is (catalog), for the default order. */
  fame?: number;
  /** How popular it is with travellers: saves, trips and votes. */
  score?: number;
  /** One of our hand picks (the first 30), shown first. */
  pick?: boolean;
};

const F = (
  id: string,
  from: string,
  fromCity: string,
  to: string,
  toCity: string,
  country: string,
  airline: string,
  stops: number,
  price: number,
  usual: number,
  depart: string,
  ret: string,
  cabin: FlightDeal['cabin'] = 'Economy',
): FlightDeal => ({ id, from, fromCity, to, toCity, country, airline, stops, cabin, price, usual, depart, return: ret });

export const SAMPLE_FLIGHT_DEALS: FlightDeal[] = [
  F('san-lis', 'SAN', 'San Diego', 'LIS', 'Lisbon', 'Portugal', 'TAP Air Portugal', 1, 548, 980, '2027-03-04', '2027-03-14'),
  F('san-nrt', 'SAN', 'San Diego', 'NRT', 'Tokyo', 'Japan', 'Japan Airlines', 0, 689, 1250, '2027-04-08', '2027-04-19'),
  F('san-kef', 'SAN', 'San Diego', 'KEF', 'Reykjavík', 'Iceland', 'Icelandair', 1, 512, 890, '2027-02-11', '2027-02-18'),
  F('san-hnl', 'SAN', 'San Diego', 'HNL', 'Honolulu', 'United States', 'Hawaiian Airlines', 0, 238, 460, '2027-02-03', '2027-02-10'),
  F('san-oax', 'SAN', 'San Diego', 'OAX', 'Oaxaca', 'Mexico', 'Aeroméxico', 1, 296, 540, '2027-03-18', '2027-03-24'),
  F('san-lhr', 'SAN', 'San Diego', 'LHR', 'London', 'United Kingdom', 'British Airways', 0, 1890, 4200, '2027-05-06', '2027-05-16', 'Business'),
  F('lax-syd', 'LAX', 'Los Angeles', 'SYD', 'Sydney', 'Australia', 'Qantas', 0, 899, 1500, '2027-05-12', '2027-05-26'),
  F('lax-lim', 'LAX', 'Los Angeles', 'LIM', 'Lima', 'Peru', 'LATAM', 0, 398, 720, '2027-04-15', '2027-04-25'),
  F('lax-dps', 'LAX', 'Los Angeles', 'DPS', 'Bali', 'Indonesia', 'EVA Air', 1, 742, 1300, '2027-03-02', '2027-03-16'),
  F('lax-cdg', 'LAX', 'Los Angeles', 'CDG', 'Paris', 'France', 'Air France', 0, 568, 1050, '2027-02-24', '2027-03-04'),
  F('lax-scl', 'LAX', 'Los Angeles', 'SCL', 'Santiago (for Patagonia)', 'Chile', 'LATAM', 0, 712, 1250, '2027-01-14', '2027-01-28'),
  F('sfo-kix', 'SFO', 'San Francisco', 'KIX', 'Osaka', 'Japan', 'United', 0, 712, 1180, '2027-03-25', '2027-04-05'),
  F('sfo-akl', 'SFO', 'San Francisco', 'AKL', 'Auckland', 'New Zealand', 'Air New Zealand', 0, 838, 1450, '2027-02-17', '2027-03-03'),
  F('jfk-fco', 'JFK', 'New York', 'FCO', 'Rome', 'Italy', 'ITA Airways', 0, 488, 900, '2027-03-10', '2027-03-18'),
  F('jfk-ath', 'JFK', 'New York', 'ATH', 'Athens', 'Greece', 'Delta', 0, 539, 980, '2027-05-04', '2027-05-14'),
  F('jfk-cpt', 'JFK', 'New York', 'CPT', 'Cape Town', 'South Africa', 'United', 0, 948, 1600, '2027-02-04', '2027-02-16'),
  F('den-kef', 'DEN', 'Denver', 'KEF', 'Reykjavík', 'Iceland', 'Icelandair', 0, 458, 820, '2027-03-03', '2027-03-10'),
  F('sea-yyc', 'SEA', 'Seattle', 'YYC', 'Calgary (for Banff)', 'Canada', 'Alaska Airlines', 0, 198, 380, '2027-02-26', '2027-03-02'),
  F('lhr-rak', 'LHR', 'London', 'RAK', 'Marrakech', 'Morocco', 'British Airways', 0, 98, 240, '2027-02-19', '2027-02-23'),
  F('lhr-lis', 'LHR', 'London', 'LIS', 'Lisbon', 'Portugal', 'TAP Air Portugal', 0, 74, 190, '2027-03-12', '2027-03-15'),
  F('syd-zqn', 'SYD', 'Sydney', 'ZQN', 'Queenstown', 'New Zealand', 'Qantas', 0, 289, 520, '2027-04-22', '2027-04-29'),
  F('ord-dub', 'ORD', 'Chicago', 'DUB', 'Dublin', 'Ireland', 'Aer Lingus', 0, 468, 860, '2027-03-14', '2027-03-21'),
];

const H = (id: string, name: string, city: string, country: string, nightly: number, usual: number, checkIn: string, checkOut: string, note?: string): HotelDeal => ({
  id,
  name,
  city,
  country,
  nightly,
  usual,
  checkIn,
  checkOut,
  note,
  pick: true,
});

export const SAMPLE_HOTEL_DEALS: HotelDeal[] = [
  H('h-lis-1', 'Memmo Alfama', 'Lisbon', 'Portugal', 189, 310, '2027-03-05', '2027-03-09', 'Rooftop pool, river views'),
  H('h-lis-2', 'Sheraton Lisboa Hotel & Spa', 'Lisbon', 'Portugal', 142, 240, '2027-03-05', '2027-03-09'),
  H('h-tyo-1', 'Park Hyatt Tokyo', 'Tokyo', 'Japan', 640, 980, '2027-04-09', '2027-04-12', 'Newly renovated'),
  H('h-tyo-2', 'Hotel Indigo Tokyo Shibuya', 'Tokyo', 'Japan', 198, 330, '2027-04-09', '2027-04-13'),
  H('h-kyo-1', 'The Thousand Kyoto', 'Kyoto', 'Japan', 260, 420, '2027-04-13', '2027-04-16'),
  H('h-rey-1', 'Reykjavík EDITION', 'Reykjavík', 'Iceland', 310, 520, '2027-02-12', '2027-02-15', 'Northern lights season'),
  H('h-cun-1', 'Hilton Cancun, an All-Inclusive Resort', 'Cancún', 'Mexico', 289, 470, '2027-01-21', '2027-01-26', 'All-inclusive'),
  H('h-oax-1', 'Casa Antonieta', 'Oaxaca', 'Mexico', 168, 260, '2027-03-18', '2027-03-22'),
  H('h-hnl-1', 'Waikiki Beach Marriott Resort & Spa', 'Honolulu', 'United States', 229, 389, '2027-02-03', '2027-02-08'),
  H('h-ldn-1', 'The Hoxton, Southwark', 'London', 'United Kingdom', 179, 290, '2027-05-06', '2027-05-10'),
  H('h-par-1', 'Le Pavillon de la Reine', 'Paris', 'France', 320, 520, '2027-02-25', '2027-02-28'),
  H('h-bal-1', 'Alila Villas Uluwatu', 'Bali', 'Indonesia', 520, 900, '2027-03-03', '2027-03-07', 'Free breakfast and spa credit'),
  H('h-syd-1', 'InterContinental Sydney', 'Sydney', 'Australia', 268, 420, '2027-05-13', '2027-05-17'),
  H('h-rom-1', 'Hotel Artemide', 'Rome', 'Italy', 158, 260, '2027-03-11', '2027-03-15'),
  H('h-cpt-1', 'The Silo Hotel', 'Cape Town', 'South Africa', 690, 1100, '2027-02-05', '2027-02-08'),
  H('h-qtn-1', 'Eichardt’s Private Hotel', 'Queenstown', 'New Zealand', 420, 690, '2027-04-23', '2027-04-27'),
  H('h-ban-1', 'Fairmont Banff Springs', 'Banff', 'Canada', 349, 560, '2027-02-26', '2027-03-01', 'Ski season'),
  H('h-rak-1', 'Riad Yasmine', 'Marrakech', 'Morocco', 112, 180, '2027-02-19', '2027-02-23'),
  H('h-san-1', 'Hotel del Coronado, Curio Collection by Hilton', 'San Diego', 'United States', 389, 620, '2027-03-12', '2027-03-15', 'Beachfront'),
  H('h-san-2', 'Manchester Grand Hyatt San Diego', 'San Diego', 'United States', 219, 360, '2027-02-18', '2027-02-21', 'Bay views'),
  H('h-tyo-3', 'Conrad Tokyo', 'Tokyo', 'Japan', 455, 720, '2027-04-09', '2027-04-12'),
  H('h-ldn-2', 'Hilton London Bankside', 'London', 'United Kingdom', 228, 380, '2027-05-06', '2027-05-10'),
  H('h-kyo-2', 'The Ritz-Carlton, Kyoto', 'Kyoto', 'Japan', 880, 1350, '2027-04-13', '2027-04-16', 'Riverside, cherry blossom season'),
  H('h-bcn-1', 'W Barcelona', 'Barcelona', 'Spain', 265, 430, '2027-05-20', '2027-05-24', 'On the beach'),
  H('h-ldn-3', 'Andaz London Liverpool Street', 'London', 'United Kingdom', 205, 340, '2027-05-06', '2027-05-10'),
  H('h-syd-2', 'Park Hyatt Sydney', 'Sydney', 'Australia', 690, 1050, '2027-05-13', '2027-05-16', 'Opera House views'),
  H('h-ams-1', 'Kimpton De Witt Amsterdam', 'Amsterdam', 'Netherlands', 189, 310, '2027-04-22', '2027-04-25'),
  H('h-por-1', 'Six Senses Douro Valley', 'Douro Valley', 'Portugal', 410, 680, '2027-03-09', '2027-03-12', 'Harvest-season tastings'),
  H('h-ams-2', 'Sofitel Legend The Grand Amsterdam', 'Amsterdam', 'Netherlands', 298, 480, '2027-04-22', '2027-04-25'),
  H('h-par-2', 'Pullman Paris Tour Eiffel', 'Paris', 'France', 199, 330, '2027-02-25', '2027-02-28', 'Eiffel Tower views'),
];

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const monthOf = (iso: string) => MONTHS[Number(iso.slice(5, 7)) - 1];
export const percentOff = (price: number, usual?: number) => (usual ? Math.round((1 - price / usual) * 100) : 0);
export const money = (n: number) => `$${n.toLocaleString('en-US')}`;

const words = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .split(/[^a-z]+/)
    .filter((w) => w.length > 3);

/** Whether a deal's destination is one of the traveller's dream destinations ("Kyoto in spring" ~ Kyoto). */
export function isDream(dreams: string[] = [], city: string, country: string): boolean {
  const mine = new Set(dreams.flatMap(words));
  return [...words(city), ...words(country)].some((w) => mine.has(w));
}

/** Whether a flight leaves from near the traveller's home (San Diego counts LAX too). */
export function fromNearHome(user: Pick<User, 'homeCity' | 'homeAirport'> | null, deal: FlightDeal): boolean {
  const home = user ? homeOf(user) : null;
  return !!home && (home.places.has(deal.from.toLowerCase()) || home.places.has(deal.fromCity.toLowerCase()));
}

/** "Hilton Honors Gold" when the wallet holds the hotel's program. */
export function hotelStatus(wallet: Wallet | null, name: string): { program: Program; status?: string } | null {
  const program = hotelProgramOf(name);
  if (!program) return null;
  return { program, status: wallet ? statusIn(wallet, program.id) : undefined };
}

/** "Santiago (for Patagonia)" → "Santiago". */
export const cityOf = (d: FlightDeal) => d.toCity.replace(/\s*\(.*\)$/, '');

/** Itinerary items for a new trip built from a flight deal: out and back. */
export function flightDealItems(d: FlightDeal): NewItem[] {
  const city = cityOf(d);
  const base = { category: 'travel' as const, subtype: 'flight', time: null };
  return [
    { ...base, title: `Fly ${d.fromCity} to ${city}`, day: d.depart, details: { from: d.fromCity, to: city, airline: d.airline } },
    ...(d.return ? [{ ...base, title: `Fly home from ${city}`, day: d.return, details: { from: city, to: d.fromCity, airline: d.airline } }] : []),
  ];
}

/** An itinerary item for a new trip built from a hotel deal. */
export function hotelDealItems(d: HotelDeal): NewItem[] {
  return [
    {
      category: 'stay',
      subtype: d.subtype ?? 'hotel',
      title: d.name,
      // A catalog hotel has no dates: it goes on the new trip as an idea.
      day: d.checkIn ?? null,
      time: null,
      details: { location: d.country ? `${d.city}, ${d.country}` : d.city, ...(d.checkOut ? { endDay: d.checkOut } : {}) },
    },
  ];
}

const keysMemo = new Map<string, string[]>();
/** Every place an airport is in (SAN → San Diego, California, United States, North America). */
function airportKeys(code: string): string[] {
  let keys = keysMemo.get(code);
  if (!keys) keysMemo.set(code, (keys = resolvePlace(code)?.keys ?? []));
  return keys;
}

/** Flight search: what's in the From and To boxes, worked out once. */
export type FlightQuery = { from?: Place; fromText: string; to?: Place; toText: string };

export function flightQuery(from: string, to: string): FlightQuery {
  return { from: resolvePlace(from), fromText: norm(from), to: resolvePlace(to), toText: norm(to) };
}

/** "SAN", "San Diego", "California", "United States" or "North America" all match a deal leaving SAN. */
export function dealLeavesFrom(d: FlightDeal, q: FlightQuery, key = q.from?.key): boolean {
  if (!q.fromText) return true;
  if (key) return airportKeys(d.from).includes(key);
  return norm(`${d.fromCity} ${d.from}`).includes(q.fromText);
}

/** "Japan", "Asia", "KIX" or "Osaka" match a deal to Osaka; anything else searches the city and country names. */
export function dealGoesTo(d: FlightDeal, q: FlightQuery): boolean {
  if (!q.toText) return true;
  if (q.to) return airportKeys(d.to).includes(q.to.key) || norm(d.toCity).includes(norm(q.to.name));
  return q.toText.split(/[\s,]+/).every((w) => norm(`${d.toCity} ${d.to} ${d.country}`).includes(w));
}

/**
 * When nothing leaves from the exact place typed, the wider places to try, nearest first:
 * San Diego → California → United States.
 */
export function widerFrom(q: FlightQuery): { key: string; name: string }[] {
  const p = q.from;
  if (!p || p.kind === 'country' || p.kind === 'continent') return [];
  const out: { key: string; name: string }[] = [];
  const region = p.keys.find((k) => k.startsWith('r:'));
  const regionName = region && p.kind !== 'region' ? regionNameOf(region.slice(2)) : undefined;
  if (region && regionName) out.push({ key: region, name: regionName });
  const country = p.keys.find((k) => k.startsWith('n:'));
  if (country && p.country) out.push({ key: country, name: p.country });
  return out;
}
