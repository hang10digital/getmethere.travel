/**
 * Airport to city: how to get from big airports into town, with time and cost. US airports come from our
 * full airport guides (airport-details-data.ts, checked against each airport's own site on 14 Dec 2026);
 * airports abroad were read on WORLD_WAYS_READ, from the train operator or airport's own page where it
 * loaded, otherwise Wikipedia (named in each `sources`). Behind "Airport to city" (/how-to/airport-to-city)
 * and the Airport to city tool (/resources/tools/airport-to-city). No React here: server code can import it.
 */
import { AIRPORT_DETAILS } from './airport-details-data';

export const WORLD_WAYS_READ = '2026-12-18';

export type WayMode = 'train' | 'bus' | 'car' | 'shuttle';
export type CityWay = { mode: WayMode; name: string; text: string; time?: string; cost?: string };
export type CityRegion = 'us' | 'europe' | 'asia' | 'middle-east';
export type CityAirport = {
  code: string;
  /** "London Heathrow". */
  name: string;
  city: string;
  region: CityRegion;
  /** One line: the way most people should take. */
  best: string;
  ways: CityWay[];
  /** Something changing soon, one line. */
  news?: string;
  sources: { label: string; url: string }[];
};

export const REGION_LABELS: Record<CityRegion, string> = { us: 'US', europe: 'Europe', asia: 'Asia and Pacific', 'middle-east': 'Middle East' };

const US_NAMES: Record<string, [string, string]> = {
  SAN: ['San Diego', 'San Diego'],
  ATL: ['Atlanta', 'Atlanta'],
  DFW: ['Dallas–Fort Worth', 'Dallas and Fort Worth'],
  DEN: ['Denver', 'Denver'],
  ORD: ['Chicago O’Hare', 'Chicago'],
  LAX: ['Los Angeles', 'Los Angeles'],
  JFK: ['New York JFK', 'New York'],
  LAS: ['Las Vegas', 'Las Vegas'],
  MCO: ['Orlando', 'Orlando'],
  CLT: ['Charlotte', 'Charlotte'],
  MIA: ['Miami', 'Miami'],
  SEA: ['Seattle–Tacoma', 'Seattle'],
  SFO: ['San Francisco', 'San Francisco'],
  EWR: ['Newark', 'New York'],
  PHX: ['Phoenix Sky Harbor', 'Phoenix'],
  IAH: ['Houston Bush', 'Houston'],
  BOS: ['Boston Logan', 'Boston'],
};

const US_AIRPORTS: CityAirport[] = AIRPORT_DETAILS.filter((d) => US_NAMES[d.code]).map((d) => ({
  code: d.code,
  name: US_NAMES[d.code][0],
  city: US_NAMES[d.code][1],
  region: 'us' as const,
  best: d.toCentre,
  ways: d.ways.map((w) => ({ mode: w.icon, name: w.title, text: w.text, time: w.time, cost: w.cost })),
  sources: [],
}));

const WORLD: CityAirport[] = [
  {
    code: 'LHR',
    name: 'London Heathrow',
    city: 'London',
    region: 'europe',
    best: 'Heathrow Express 15 min to Paddington',
    ways: [
      { mode: 'train', name: 'Heathrow Express', text: 'Non-stop to Paddington; 21 minutes from Terminal 5.', time: '15 min', cost: '£26 on the day, £10 booked 30+ days ahead' },
      { mode: 'train', name: 'Elizabeth line', text: 'Through central London with more stops; pay with a contactless card.', time: '27 min', cost: '£14.60' },
      { mode: 'train', name: 'Tube (Piccadilly line)', text: 'The cheapest way in; pay with a contactless card.', time: '49 min', cost: '£5.90' },
    ],
    sources: [{ label: 'Heathrow Express: Heathrow to London', url: 'https://www.heathrowexpress.com/journey-planning/heathrow-london' }],
  },
  {
    code: 'CDG',
    name: 'Paris Charles de Gaulle',
    city: 'Paris',
    region: 'europe',
    best: 'RER B train, €14',
    ways: [
      { mode: 'train', name: 'RER B', text: 'Every 6–15 minutes from about 4:50 a.m. to midnight; 4 an hour run non-stop to Gare du Nord.', cost: '€14' },
      { mode: 'bus', name: 'Bus 350 or 351', text: 'From Porte de la Chapelle (350) or Nation (351), on a Bus-Tram ticket.', time: '60–90 min' },
      { mode: 'bus', name: 'Express bus 9517', text: 'From Saint-Denis-Pleyel to Roissypôle.', time: 'About 30 min' },
    ],
    news: 'The RoissyBus to Opéra stopped for good on March 1, 2026. CDG Express, a 20-minute non-stop train to Gare de l’Est every half hour, is due to start on March 28, 2027.',
    sources: [
      { label: 'Île-de-France Mobilités: the end of RoissyBus', url: 'https://www.iledefrance-mobilites.fr/en/actualites/fin-roissy-bus' },
      { label: 'Wikipedia: Charles de Gaulle Airport', url: 'https://en.wikipedia.org/wiki/Charles_de_Gaulle_Airport' },
    ],
  },
  {
    code: 'AMS',
    name: 'Amsterdam Schiphol',
    city: 'Amsterdam',
    region: 'europe',
    best: 'Train, about 17 min to Centraal',
    ways: [{ mode: 'train', name: 'Train to Amsterdam Centraal', text: 'Up to 8 trains an hour from platform 3, fewer after 9 p.m. Tap a bank card at the check-in poles and check out in Amsterdam.', time: 'About 17 min' }],
    sources: [{ label: 'Schiphol: from Schiphol to Amsterdam by train', url: 'https://schiphol.nl/en/blog/can-i-quickly-get-from-schiphol-to-amsterdam-by-train' }],
  },
  {
    code: 'FCO',
    name: 'Rome Fiumicino',
    city: 'Rome',
    region: 'europe',
    best: 'Leonardo Express, 32 min to Termini',
    ways: [{ mode: 'train', name: 'Leonardo Express', text: 'Non-stop to Roma Termini every 15 minutes. Four tickets bought together cost €40; one child aged 4–11 rides free with each adult.', time: '32 min', cost: '€14' }],
    sources: [{ label: 'Trenitalia: Leonardo Express', url: 'https://www.trenitalia.com/en/services/leonardo-express.html' }],
  },
  {
    code: 'BCN',
    name: 'Barcelona El Prat',
    city: 'Barcelona',
    region: 'europe',
    best: 'R2 train from Terminal 2, or Aerobús',
    ways: [
      { mode: 'train', name: 'Rodalies R2 train', text: 'Every 30 minutes from Terminal 2 to Sants and Passeig de Gràcia. From Terminal 1, take the connecting bus to T2B first.' },
      { mode: 'bus', name: 'Aerobús', text: 'Direct from T1 and T2 to Plaça de Catalunya.' },
    ],
    sources: [{ label: 'Wikipedia: Barcelona–El Prat Airport', url: 'https://en.wikipedia.org/wiki/Josep_Tarradellas_Barcelona%E2%80%93El_Prat_Airport' }],
  },
  {
    code: 'NRT',
    name: 'Tokyo Narita',
    city: 'Tokyo',
    region: 'asia',
    best: 'Skyliner 41 min to Ueno',
    ways: [
      { mode: 'train', name: 'Keisei Skyliner', text: 'To Nippori and Ueno; all seats reserved.', time: '41 min to Ueno', cost: '¥2,470' },
      { mode: 'train', name: 'Narita Express (N’EX)', text: 'JR to Tokyo Station, then on to Shinjuku, Shibuya or Yokohama; about every 30 minutes, all seats reserved.', time: '55–60 min to Tokyo Station' },
    ],
    sources: [
      { label: 'Keisei: Skyliner to Ueno', url: 'https://www.keisei.co.jp/keisei/tetudou/skyliner/us/directions/ueno.php' },
      { label: 'Wikipedia: Narita Express', url: 'https://en.wikipedia.org/wiki/Narita_Express' },
    ],
  },
  {
    code: 'HND',
    name: 'Tokyo Haneda',
    city: 'Tokyo',
    region: 'asia',
    best: 'Keikyu or Monorail, 18–30 min',
    ways: [
      { mode: 'train', name: 'Keikyu line or Tokyo Monorail', text: 'About 18 minutes to Shinagawa, 20 to Hamamatsucho, 30 to Tokyo Station and 45–50 to Shibuya or Shinjuku, by the airport’s own estimates.', time: '18–50 min' },
    ],
    sources: [{ label: 'Haneda Airport: train and monorail', url: 'https://tokyo-haneda.com/en/access/train' }],
  },
  {
    code: 'HKG',
    name: 'Hong Kong',
    city: 'Hong Kong',
    region: 'asia',
    best: 'Airport Express, 24 min',
    ways: [
      { mode: 'train', name: 'Airport Express', text: 'About every 15 minutes, 5:54 a.m. to 12:48 a.m. Kowloon HK$105, Tsing Yi HK$70.', time: '24 min to Hong Kong station', cost: 'HK$115 (HK$110 by Octopus)' },
      { mode: 'shuttle', name: 'Free hotel shuttles', text: 'Free buses from Hong Kong and Kowloon stations to most big hotels.' },
    ],
    sources: [{ label: 'Hong Kong Airport: Airport Express', url: 'https://www.hongkongairport.com/en/transport/to-from-airport/airport-express.page' }],
  },
  {
    code: 'SIN',
    name: 'Singapore Changi',
    city: 'Singapore',
    region: 'asia',
    best: 'MRT, change at Tanah Merah',
    ways: [
      { mode: 'train', name: 'MRT (East–West line)', text: 'From the station between Terminals 2 and 3, change at Tanah Merah for the city. Open about 5:10 a.m. to 12:10 a.m.' },
      { mode: 'bus', name: 'Public buses', text: 'Eight routes loop through Terminals 1–3, several on to Terminal 4.' },
      { mode: 'car', name: 'Taxi', text: 'From the arrival hall stands; an airport surcharge applies.' },
    ],
    sources: [
      { label: 'Wikipedia: Changi Airport MRT station', url: 'https://en.wikipedia.org/wiki/Changi_Airport_MRT_station' },
      { label: 'Wikipedia: Singapore Changi Airport', url: 'https://en.wikipedia.org/wiki/Singapore_Changi_Airport' },
    ],
  },
  {
    code: 'SYD',
    name: 'Sydney',
    city: 'Sydney',
    region: 'asia',
    best: 'Airport Link train (plus an access fee)',
    ways: [{ mode: 'train', name: 'Airport Link train', text: 'To Central and the city. On top of the normal Opal fare, the airport stations charge a station access fee.', cost: 'Access fee A$18.61 (Opal)' }],
    sources: [
      { label: 'Transport for NSW: getting to and from Sydney Airport', url: 'https://transportnsw.info/tickets-fares/getting-to-from-sydney-airport' },
      { label: 'Wikipedia: Airport Link, Sydney', url: 'https://en.wikipedia.org/wiki/Airport_Link,_Sydney' },
    ],
  },
  {
    code: 'DXB',
    name: 'Dubai',
    city: 'Dubai',
    region: 'middle-east',
    best: 'Metro Red line from Terminals 1 and 3',
    ways: [
      { mode: 'train', name: 'Dubai Metro Red line', text: 'Stations at Terminals 1 and 3, straight from arrivals. Up to two bags each, hand luggage included. Pay with a Nol card.' },
      { mode: 'car', name: 'Taxi', text: 'Dubai Taxi ranks at arrivals in every terminal, 24 hours.' },
    ],
    sources: [
      { label: 'Dubai Airports: to and from the airport', url: 'https://www.dubaiairports.ae/before-you-fly/to-from-the-airport/' },
      { label: 'Wikipedia: Dubai International Airport', url: 'https://en.wikipedia.org/wiki/Dubai_International_Airport' },
    ],
  },
];

export const CITY_AIRPORTS: CityAirport[] = [...US_AIRPORTS, ...WORLD];

export const cityAirport = (code: string) => CITY_AIRPORTS.find((a) => a.code === code.toUpperCase());

/** Plain text for Ask AI. */
export function airportToCityText(code: string): string {
  const a = cityAirport(code);
  if (!a) return '';
  const ways = a.ways.map((w) => `${w.name}${w.time ? ` (${w.time}` : ''}${w.cost ? `${w.time ? ', ' : ' ('}${w.cost})` : w.time ? ')' : ''}: ${w.text}`);
  return [`${a.name} to ${a.city}. Best: ${a.best}.`, ...ways, a.news ?? ''].filter(Boolean).join('\n');
}
