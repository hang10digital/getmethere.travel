import type { LineIconName } from '@/components/line-icon';

import type { LearnBlock, Tool } from './rewards-learn';
import type { TravelHowto } from './travel-howtos';

/**
 * "Know your plane": a guide to each of the 13 jets travellers fly most, plus the numbers for the comparison table
 * on Resources → Planes. Rewritten in the Data health pass (December 2026): every figure was read on PLANES_READ on
 * the pages in each plane's `sources`. Plane facts (versions, seats, range, length, first flight, number built)
 * come from each aircraft's Wikipedia article, which cites the makers; US fleets and seat counts from Wikipedia's
 * airline fleet lists; seat widths from the maker's figure or Delta's own seat maps, named where used. Each guide is
 * a TravelHowto in group 'planes', so it opens at /how-to/<id> and Ask AI finds it by keyword like any other article.
 * Recheck fleets in the weekly slot: deliveries and retirements change the counts.
 */

export const PLANES_READ = '2026-12-18';

type Src = { label: string; url: string };

export type PlaneVersion = {
  name: string;
  /** Typical seats as the maker or Wikipedia gives them, and the most the version is allowed to carry. */
  seats: string;
  /** Furthest it flies, miles. */
  rangeMi: number;
  length: string;
};

export type UsFleet = {
  /** IATA code: links to our airline page and shows its tile. */
  code: string;
  name: string;
  /** Versions with how many are flying and seats, e.g. "A220-300: 47 planes, 130 seats". */
  has: string[];
};

export type PlaneSpec = {
  id: string;
  name: string;
  /** Short name for the table. */
  short: string;
  body: 'Narrow-body' | 'Wide-body' | 'Regional jet' | 'Double-decker';
  layout: string;
  /** Economy seat width, inches, as shown in the table (maker's figure or an airline's seat map). */
  width: string;
  /** Seats as US airlines fit them (or typical, for planes no US airline flies). */
  seats: string;
  /** Furthest the versions travellers meet fly, in miles. */
  rangeMi: string;
  makes: string;
  firstFlight: string;
  service: string;
  built: string;
  status: string;
  /** Who flies it that US travellers will meet. */
  flies: string;
};

const P = {
  seats: { href: '/how-to/legroom-by-airline', icon: 'expand', title: 'Legroom by airline', note: 'Seat pitch side by side.' },
  width: { href: '/how-to/seat-width-by-plane', icon: 'expand', title: 'Seat width by plane', note: 'The widest and narrowest economy seats.' },
  long: { href: '/how-to/long-haul-flights', icon: 'clock', title: 'Surviving long flights', note: 'Sleep, seats and what to bring.' },
  jet: { href: '/resources/tools/jet-lag', icon: 'moon', title: 'Jet lag planner', note: 'How long it lasts and how to beat it.' },
  bins: { href: '/how-to/carry-on-sizes', icon: 'luggage', title: 'Carry-on sizes', note: 'What fits on each airline.' },
  planes: { href: '/resources/planes', icon: 'plane', title: 'All planes compared', note: 'Seats, layout and range side by side.' },
  wifi: { href: '/how-to/wifi-by-airline', icon: 'wifi', title: 'Wi-Fi by airline', note: 'Who has free, fast Wi-Fi.' },
  premium: { href: '/how-to/premium-economy-compared', icon: 'up', title: 'Premium economy compared', note: 'Is the middle cabin worth it?' },
} satisfies Record<string, Tool>;

const wiki = (title: string, label = title.replace(/_/g, ' ')): Src => ({ label: `Wikipedia: ${label}`, url: `https://en.wikipedia.org/wiki/${title}` });
const fleet = (title: string, label: string): Src => ({ label: `Wikipedia: ${label} fleet`, url: `https://en.wikipedia.org/wiki/${title}` });
const delta = (path: string, label: string): Src => ({ label: `Delta: ${label} seat maps and specs`, url: `https://www.delta.com/us/en/aircraft/${path}` });

const WIDE: Src = { label: 'Wikipedia: Wide-body aircraft', url: 'https://en.wikipedia.org/wiki/Wide-body_aircraft' };

const F = {
  AA: fleet('American_Airlines_fleet', 'American Airlines'),
  DL: fleet('Delta_Air_Lines_fleet', 'Delta Air Lines'),
  UA: fleet('United_Airlines_fleet', 'United Airlines'),
  WN: fleet('Southwest_Airlines_fleet', 'Southwest Airlines'),
  AS: fleet('Alaska_Airlines_fleet', 'Alaska Airlines'),
  B6: { label: 'Wikipedia: JetBlue (fleet)', url: 'https://en.wikipedia.org/wiki/JetBlue' },
  HA: { label: 'Wikipedia: Hawaiian Airlines (fleet)', url: 'https://en.wikipedia.org/wiki/Hawaiian_Airlines' },
};

export const PLANE_SPECS: PlaneSpec[] = [
  { id: 'airbus-a220', name: 'Airbus A220', short: 'A220', body: 'Narrow-body', layout: '2-3', width: '18.5', seats: '109–140', rangeMi: '4,200', makes: 'Airbus (designed by Bombardier as the CSeries)', firstFlight: 'September 16, 2013', service: 'July 15, 2016 (Swiss)', built: '569 by November 2026', status: 'In production', flies: 'Delta, JetBlue, Breeze, Air France' },
  { id: 'airbus-a320-family', name: 'Airbus A319, A320 and A321', short: 'A320 family', body: 'Narrow-body', layout: '3-3', width: '18', seats: '126–200', rangeMi: '5,400', makes: 'Airbus', firstFlight: 'February 22, 1987', service: 'April 18, 1988 (Air France)', built: '13,024 by November 2026', status: 'In production (neo versions)', flies: 'American, Delta, United, JetBlue, Hawaiian' },
  { id: 'boeing-737', name: 'Boeing 737 (700, 800, 900)', short: '737', body: 'Narrow-body', layout: '3-3', width: '17.3', seats: '124–180', rangeMi: '3,460', makes: 'Boeing', firstFlight: 'February 9, 1997 (737-700)', service: 'December 17, 1997 (Southwest)', built: '7,126 by November 2026', status: 'Passenger versions built until 2020', flies: 'Southwest, American, United, Delta, Alaska' },
  { id: 'boeing-737-max', name: 'Boeing 737 MAX', short: '737 MAX', body: 'Narrow-body', layout: '3-3', width: '17.3', seats: '150–179', rangeMi: '4,000', makes: 'Boeing', firstFlight: 'January 29, 2016', service: 'May 22, 2017 (Malindo Air)', built: '2,546 by November 2026', status: 'In production', flies: 'Southwest, United, American, Alaska' },
  { id: 'embraer-e175', name: 'Embraer E175 (and E-Jets)', short: 'E175', body: 'Regional jet', layout: '2-2', width: '18.3', seats: '70–76', rangeMi: '2,500', makes: 'Embraer (Brazil)', firstFlight: 'February 19, 2002 (E170)', service: 'March 17, 2004 (LOT)', built: '1,771 E-Jets by Q3 2026', status: 'E175 still in production', flies: 'American Eagle, Delta Connection, Alaska (Horizon and SkyWest)' },
  { id: 'bombardier-crj', name: 'Bombardier CRJ', short: 'CRJ', body: 'Regional jet', layout: '2-2', width: '17.3', seats: '50–76', rangeMi: '2,338', makes: 'Bombardier (program sold to Mitsubishi in 2020)', firstFlight: 'May 10, 1991 (CRJ100)', service: 'October 19, 1992 (Lufthansa CityLine)', built: '1,021 CRJ100/200 and 924 CRJ700 series', status: 'Out of production since 2020', flies: 'American Eagle, Delta Connection' },
  { id: 'boeing-757', name: 'Boeing 757', short: '757', body: 'Narrow-body', layout: '3-3', width: '17.1–17.3', seats: '168–234', rangeMi: '4,505', makes: 'Boeing', firstFlight: 'February 19, 1982', service: 'January 1, 1983 (Eastern)', built: '1,050', status: 'Built 1981–2004', flies: 'Delta, United' },
  { id: 'boeing-767', name: 'Boeing 767', short: '767', body: 'Wide-body', layout: '2-3-2', width: '18.1', seats: '167–238', rangeMi: '6,880', makes: 'Boeing', firstFlight: 'September 26, 1981', service: 'September 8, 1982 (United)', built: '1,384 by November 2026', status: 'Still built as a freighter and tanker', flies: 'Delta, United' },
  { id: 'boeing-787', name: 'Boeing 787 Dreamliner', short: '787', body: 'Wide-body', layout: '3-3-3', width: '17.2–17.5', seats: '222–318', rangeMi: '9,550', makes: 'Boeing', firstFlight: 'December 15, 2009', service: 'October 26, 2011 (ANA)', built: '1,329 by November 2026', status: 'In production', flies: 'United, American, Alaska, ANA, Japan Airlines' },
  { id: 'boeing-777', name: 'Boeing 777', short: '777', body: 'Wide-body', layout: '3-4-3 (some 3-3-3)', width: '17.2', seats: '273–350', rangeMi: '8,480', makes: 'Boeing', firstFlight: 'June 12, 1994', service: 'June 7, 1995 (United)', built: '1,800 by November 2026', status: 'In production; 777X due 2027', flies: 'United, American, Emirates, Qatar' },
  { id: 'airbus-a330', name: 'Airbus A330 (and A330neo)', short: 'A330', body: 'Wide-body', layout: '2-4-2', width: '18', seats: '223–282', rangeMi: '8,460', makes: 'Airbus', firstFlight: 'November 2, 1992', service: 'January 17, 1994 (Air Inter)', built: '1,681 by November 2026', status: 'A330neo in production', flies: 'Delta, Hawaiian, TAP, ITA, Turkish, Virgin Atlantic' },
  { id: 'airbus-a350', name: 'Airbus A350', short: 'A350', body: 'Wide-body', layout: '3-3-3', width: '17.4–18', seats: '275–306', rangeMi: '9,800', makes: 'Airbus', firstFlight: 'June 14, 2013', service: 'January 15, 2015 (Qatar Airways)', built: '749 by November 2026', status: 'In production', flies: 'Delta, Singapore, Qatar, Cathay Pacific, Air France, British Airways' },
  { id: 'airbus-a380', name: 'Airbus A380', short: 'A380', body: 'Double-decker', layout: '3-4-3 main deck', width: '18', seats: '525 typical', rangeMi: '9,200', makes: 'Airbus', firstFlight: 'April 27, 2005', service: 'October 25, 2007 (Singapore Airlines)', built: '254 (251 delivered), the last in 2021', status: 'Out of production', flies: 'Emirates, Singapore, British Airways, Qantas, Lufthansa, Qatar' },
];

type Extra = {
  cover: TravelHowto['cover'];
  blurb: string;
  keywords: string[];
  intro: string;
  like: string[];
  versions: PlaneVersion[];
  /** Where the seat width figure comes from, one line. */
  widthNote: string;
  us: UsFleet[];
  /** Airline tiles to show (IATA codes). */
  tiles: string[];
  best: string[];
  spot: string;
  more?: LearnBlock[];
  faq: { q: string; a: string }[];
  tools?: Tool[];
  sources: Src[];
};

const EXTRA: Record<string, Extra> = {
  'airbus-a220': {
    cover: { file: 'JetBlue_Airways_Airbus_A220-300_N3008J_(Rob_Dewar)_approaching_JFK_Airport.jpg', path: '1/10', credit: 'Adam Moreira, CC BY-SA' },
    blurb: 'The small Airbus with five seats across: only one middle seat per row, the widest economy seats of any narrow-body here, and room in the bins for everyone’s bag.',
    keywords: ['a220', 'a220-100', 'a220-300', 'cseries', 'cs100', 'cs300', 'bombardier cseries'],
    intro: 'The A220 began life as Bombardier’s CSeries and became an Airbus in 2018. Economy is five across, 2-3, so only one side of the plane has a middle seat, and Airbus gives that middle seat an extra half inch. Delta, the biggest A220 airline, uses it to replace its old 717s, and JetBlue to replace its E190s.',
    like: [
      'Economy seats are 18.5 in wide, and the middle seat 19 in (Airbus). Delta’s A220-300 lists 18.6 in in Main Cabin.',
      'The aisle is 20 in wide, and the overhead bins hold 70 litres a passenger, enough for one carry-on each.',
      'Every row has power.',
    ],
    versions: [
      { name: 'A220-100', seats: '100–120 typical, 135 max', rangeMi: 4200, length: '114 ft 10 in' },
      { name: 'A220-300', seats: '120–150 typical, 160 max', rangeMi: 3900, length: '127 ft' },
    ],
    widthNote: 'Airbus figure via Wikipedia; Delta’s A220-300 seat map lists 18.6 in.',
    us: [
      { code: 'DL', name: 'Delta', has: ['A220-100: 45 planes, 109 seats', 'A220-300: 47 planes, 130 seats'] },
      { code: 'B6', name: 'JetBlue', has: ['A220-300: 67 planes, 140 seats'] },
    ],
    tiles: ['DL', 'B6'],
    best: ['Travelling as two? Book the pair on the two-seat side: nobody climbs over you and there’s no stranger beside you.', 'On your own, the aisle or window on the two-seat side is the best seat in economy. If you get the middle of the three, it’s the widest seat on the plane.'],
    spot: 'A slim, short plane with large engines under the wings. The A220-100 is 12 feet shorter than the -300.',
    faq: [
      { q: 'Is the A220 a good plane to fly?', a: 'For economy it’s one of the best narrow-bodies: 2-3 seating means only one middle seat per row, seats are 18.5 in wide (the middle 19 in), and the bins fit a carry-on for everyone.' },
      { q: 'Which US airlines fly the A220?', a: 'Delta (45 A220-100s and 47 A220-300s) and JetBlue (67 A220-300s), plus Breeze.' },
      { q: 'How far can the A220 fly?', a: 'Up to about 4,200 miles for the A220-100 and 3,900 miles for the A220-300.' },
    ],
    sources: [wiki('Airbus_A220'), delta('airbus/a220-300', 'Airbus A220-300'), F.DL, F.B6],
  },
  'airbus-a320-family': {
    cover: { file: 'American_Airlines_Airbus_A321neo_N448AN_on_final_approach_to_Boston_Feb_2025.jpg', path: '4/43', credit: '4300streetcar, CC BY' },
    blurb: 'The A319, A320 and A321 are the world’s most-built jets, from short hops to Atlantic crossings on the A321XLR. Versions, seats, range and which US airline flies which.',
    keywords: ['a320', 'a321', 'a319', 'a321neo', 'a320neo', 'a319neo', 'a321xlr', 'a321lr', 'xlr', 'airbus narrow body', 'a320 family'],
    intro: 'More than 13,000 A320-family jets have been built since 1988. The A319 is the short one, the A320 the middle and the A321 the long one, and since 2016 each has come as a “neo” with new engines. The A321XLR, certified in 2024, flies up to 5,400 miles, far enough to cross the Atlantic in a single-aisle jet.',
    like: [
      'Economy is 3-3. The A320’s body is 3.95 m (156 in) wide outside, against 3.8 m (148 in) for the 737, so seats are usually about 18 in (Airbus figure for the neo).',
      'JetBlue lists 17.8 in on its A320 and 18 in on its A321neo; Delta lists 18 in on its A321neo.',
      'The long-range A321XLR carries fewer seats, with more premium cabins: American’s has 155 against 190–196 on its other A321s.',
    ],
    versions: [
      { name: 'A319', seats: '124 typical (2 classes), 156 max', rangeMi: 4320, length: '111 ft' },
      { name: 'A320', seats: '150 typical, 186 max', rangeMi: 3860, length: '123 ft 3 in' },
      { name: 'A321', seats: '185 typical, 230 max', rangeMi: 3700, length: '146 ft' },
      { name: 'A320neo', seats: 'Up to 195', rangeMi: 4000, length: '123 ft 3 in' },
      { name: 'A321neo', seats: 'Up to 244', rangeMi: 4600, length: '146 ft' },
      { name: 'A321XLR', seats: 'Fewer, with premium cabins', rangeMi: 5400, length: '146 ft' },
    ],
    widthNote: 'Airbus figure for the neo (6 across, 3.7 m cabin) via Wikipedia; JetBlue and Delta from their seat pages.',
    us: [
      { code: 'AA', name: 'American', has: ['A319: 126 planes', 'A320: 48', 'A321: 203', 'A321neo: 74', 'A321XLR: 5, 155 seats'] },
      { code: 'DL', name: 'Delta', has: ['A319: 57', 'A320: 40', 'A321: 127', 'A321neo: 106'] },
      { code: 'UA', name: 'United', has: ['A319: 62', 'A320: 59', 'A321neo: 81', 'A321XLR: 4, 150 seats'] },
      { code: 'B6', name: 'JetBlue', has: ['A320, A321, A321neo and A321LR'] },
      { code: 'HA', name: 'Hawaiian', has: ['A321neo: 18 planes, 189 seats'] },
    ],
    tiles: ['AA', 'DL', 'UA', 'B6', 'HA'],
    best: ['On an A321XLR or A321LR crossing the Atlantic, it’s a long night in a single-aisle jet: premium seats are worth more here than on a short flight.', 'The front rows get off first, which matters on a full A321 with one aisle.'],
    spot: 'The neo versions have upturned “sharklet” wingtips as standard. The A321 is the long one, about 23 feet longer than the A320.',
    faq: [
      { q: 'What’s the difference between the A320 and A321?', a: 'Length: the A321 is about 23 feet longer and typically carries 185 seats against the A320’s 150. Both are 3-3 inside.' },
      { q: 'What is the A321XLR?', a: 'An extra-long-range A321neo with an extra fuel tank, able to fly about 5,400 miles. EASA certified it in July 2024. American and United fly it, and United is using it to replace the 757-200.' },
      { q: 'Is the A320 wider than the 737?', a: 'Yes. The A320 family’s body is 156 in wide outside against 148 in for the 737, so seats are usually a little wider.' },
    ],
    tools: [P.width, P.seats, P.bins, P.planes],
    sources: [wiki('Airbus_A320_family'), wiki('Airbus_A320neo_family'), wiki('Airbus_A321neo'), { label: 'JetBlue: seats', url: 'https://www.jetblue.com/help/seats' }, { label: 'Delta: Airbus A321neo', url: 'https://www.delta.com/us/en/aircraft/airbus/a321-neo' }, F.AA, F.DL, F.UA, F.B6, F.HA],
  },
  'boeing-737': {
    cover: { file: 'Sunwing-Airlines-Boeing-737-800-20150507-full.jpg', path: 'c/c7', credit: 'Mark King, CC BY-SA' },
    blurb: 'The 737-700, 800 and 900: the jets on most Southwest, United, American and Alaska flights. Seats, range, bins and which airline flies which.',
    keywords: ['737', '737-800', '737-700', '737-900', '737-900er', 'boeing 737', '737 ng', '737 next generation', '738', '739', '73g'],
    intro: 'The 737 Next Generation (the -700, -800 and -900) entered service with Southwest in 1997, and more than 7,100 were built before passenger production moved to the 737 MAX in 2020. It is still the backbone of US domestic flying: American alone flies 303 737-800s.',
    like: [
      'Economy is 3-3, in the same body width as the 707 of the 1950s, a little narrower than the A320. Delta lists 17.3 in seats on its 737-800 and 737-900ER.',
      'Many have the Sky Interior (from 2010): LED mood lighting and pivoting bins. Boeing’s later Space Bins hold 50% more, so a 737-800 fits 174 carry-ons.',
      'Interiors vary by airline and age, so check the seat map for power and Wi-Fi.',
    ],
    versions: [
      { name: '737-700', seats: 'Up to 148', rangeMi: 3460, length: '110 ft 4 in' },
      { name: '737-800', seats: 'Up to 184', rangeMi: 3378, length: '129 ft 6 in' },
      { name: '737-900ER', seats: 'Up to 215', rangeMi: 3390, length: '138 ft 2 in' },
    ],
    widthNote: 'Delta’s 737-800 and 737-900ER seat maps.',
    us: [
      { code: 'WN', name: 'Southwest', has: ['737-700: 271 planes, 137 seats (to be retired by 2031)', '737-800: 189, 175 seats'] },
      { code: 'AA', name: 'American', has: ['737-800: 303 planes, 172 seats'] },
      { code: 'UA', name: 'United', has: ['737-700: 40', '737-800: 141', '737-900: 12', '737-900ER: 136'] },
      { code: 'DL', name: 'Delta', has: ['737-800: 77 planes, 160 seats', '737-900ER: 163, 173–180 seats'] },
      { code: 'AS', name: 'Alaska', has: ['737-700: 11', '737-800: 59', '737-900ER: 79, 178 seats'] },
    ],
    tiles: ['WN', 'AA', 'UA', 'DL', 'AS'],
    best: ['Exit rows have the most legroom in economy; the row just in front of an exit often doesn’t recline.', 'With Space Bins, board on time and bags go in on their side: there’s room for nearly everyone’s.'],
    spot: 'Engines hung close under the wings and short landing gear, so it sits low to the ground.',
    faq: [
      { q: 'Is the 737-800 the same as the 737 MAX 8?', a: 'No. They are the same length and the same 3-3 width inside, but the MAX 8 has newer engines and flies further (about 4,000 miles against 3,378).' },
      { q: 'How many seats does a 737-800 have?', a: 'It depends on the airline: 160 on Delta, 161 on Alaska, 166 on United, 172 on American and 175 on Southwest.' },
      { q: 'Who flies the most 737-800s in the US?', a: 'American, with 303.' },
    ],
    tools: [P.width, P.seats, P.bins, P.planes],
    sources: [wiki('Boeing_737_Next_Generation'), wiki('Boeing_737'), delta('boeing/737-800', 'Boeing 737-800'), { label: 'Delta: Boeing 737-900ER', url: 'https://www.delta.com/us/en/aircraft/boeing/737-900er' }, F.WN, F.AA, F.UA, F.DL, F.AS],
  },
  'boeing-737-max': {
    cover: { file: 'Copa_Airlines_Boeing_737_MAX_9_HP-9903CMP_taxiing_at_JFK_Airport.jpg', path: '9/99', credit: 'Adam Moreira, CC BY-SA' },
    blurb: 'The newest 737: the MAX 7, 8, 9 and 10, its safety history from the 2019 grounding to the 2024 door plug, and which US airlines fly it.',
    keywords: ['737 max', 'max 8', 'max 9', 'max 10', 'max 7', '737-8', '737-9', '737-10', '737-7', 'boeing max', 'is the max safe', 'door plug', '7m8', '7m9'],
    intro: 'The 737 MAX is the fourth generation of the 737, with more efficient CFM LEAP engines and split-tip winglets. It entered service in 2017, and Southwest is its biggest airline. The MAX 7 and MAX 10 are the newest: Southwest took its first MAX 7s on December 15, 2026, to fly passengers in 2027, and MAX 10 deliveries to United and Delta are due from 2027.',
    like: [
      'Inside it is a 737: 3-3 in the same body width, so seats are about the 17.3 in Delta lists on its 737s.',
      'It flies further than the 737 it replaces: about 4,000 miles for the MAX 8 against 3,378 for the 737-800.',
      'Airlines fit anywhere from 150 seats (Southwest’s MAX 7) to 179 (United’s MAX 9).',
    ],
    versions: [
      { name: 'MAX 7', seats: 'Up to 172', rangeMi: 4400, length: '116 ft 8 in' },
      { name: 'MAX 8', seats: 'Up to 189 (210 in Ryanair’s high-density version)', rangeMi: 4000, length: '129 ft 6 in' },
      { name: 'MAX 9', seats: 'Up to 220', rangeMi: 3800, length: '138 ft 4 in' },
      { name: 'MAX 10', seats: 'Up to 230', rangeMi: 3600, length: '143 ft 8 in' },
    ],
    widthNote: 'Every 737 keeps the same body width; 17.3 in is Delta’s figure for its 737s.',
    us: [
      { code: 'WN', name: 'Southwest', has: ['MAX 8: 358 planes, 175 seats (the largest MAX airline)', 'MAX 7: 2, 150 seats, first delivered December 15, 2026'] },
      { code: 'UA', name: 'United', has: ['MAX 8: 123, 166 seats', 'MAX 9: 195, 179 seats (largest MAX 9 airline)'] },
      { code: 'AA', name: 'American', has: ['MAX 8: 103'] },
      { code: 'AS', name: 'Alaska', has: ['MAX 8 and MAX 9 (80 MAX 9s, 178 seats)'] },
    ],
    tiles: ['WN', 'UA', 'AA', 'AS'],
    best: ['Same as any 737: exit rows for legroom, and the bulkhead if you don’t want anyone reclining into you.'],
    spot: 'Split, two-pronged winglets at the wingtips, the easiest way to tell it from an older 737.',
    more: [
      {
        kind: 'table',
        head: ['When', 'What happened'],
        rows: [
          ['Oct 2018 and Mar 2019', 'Two crashes (Lion Air 610 and Ethiopian 302) caused by a flight-control system'],
          ['Mar 13, 2019', 'The FAA grounds the MAX after 51 other regulators; all 387 delivered planes are grounded'],
          ['Nov 18, 2020', 'The FAA ends the 20-month grounding, the longest of any US airliner, after fixes and new pilot training'],
          ['Dec 2020', 'US passenger flights resume; Europe and Canada follow by January 2021'],
          ['Jan 5, 2024', 'A door plug blows out of an Alaska MAX 9 (flight 1282); all 171 passengers and 6 crew survive. The FAA grounds affected MAX 9s for checks'],
        ],
        note: 'From Wikipedia’s articles on the 737 MAX, its groundings and Alaska flight 1282.',
      },
      { kind: 'p', text: 'Your booking shows the aircraft before you pay, usually as “Boeing 737 MAX 8” or “737-8”.' },
    ],
    faq: [
      { q: 'Is the 737 MAX safe to fly?', a: 'Regulators cleared it to fly again in November 2020 after the flight-control system was redesigned and pilot training changed, and it has flown with airlines worldwide since. The 2024 Alaska door plug led to checks of MAX 9s and new questions about Boeing’s production quality.' },
      { q: 'How can I tell if my flight is on a 737 MAX?', a: 'The aircraft is listed in the flight details and seat map when you book, as “737 MAX 8”, “737-8” or similar. Check again before you fly: airlines can swap planes.' },
      { q: 'Which airline has the most 737 MAX planes?', a: 'Southwest, with 358 MAX 8s.' },
    ],
    sources: [wiki('Boeing_737_MAX'), wiki('Boeing_737_MAX_groundings', 'Boeing 737 MAX groundings'), wiki('Alaska_Airlines_Flight_1282', 'Alaska Airlines Flight 1282'), F.WN, F.UA, F.AA, F.AS, { label: 'Delta: Boeing 737-800', url: 'https://www.delta.com/us/en/aircraft/boeing/737-800' }],
  },
  'embraer-e175': {
    cover: { file: 'Republic_(United_Express)_Embraer_175_N723YX_on_final_approach_to_Boston_Dec_2024_1.jpg', path: '2/29', credit: '4300streetcar, CC BY' },
    blurb: 'The E175 is the roomiest regional jet in the US, with no middle seats and a first class cabin. Why it has 76 seats, and who flies it.',
    keywords: ['e175', 'e-175', 'erj 175', 'erj-175', 'embraer', 'embraer 175', 'e170', 'e190', 'e195', 'e-jet', 'regional jet', 'small plane'],
    intro: 'Embraer’s E-Jets (E170, E175, E190, E195) are four across, 2-2, in a “double-bubble” body built for stand-up headroom. In the US the E175 is everywhere: American has 232, Alaska more than 90. It is still built mainly for US airlines, because their pilot contracts (scope clauses) cap regional jets at 76 seats, which rules out the newer E2.',
    like: [
      'Economy is 2-2, so there’s no middle seat. Delta lists its E175 seats at 18.3 in, wider than its 737s.',
      'US versions have 70 or 76 seats, usually with 12 in first class.',
      'They’re flown by partner airlines (SkyWest, Republic, Envoy, Mesa, Horizon) under the big airlines’ names.',
    ],
    versions: [
      { name: 'E170', seats: 'Up to 78', rangeMi: 2470, length: '98 ft 1 in' },
      { name: 'E175', seats: 'Up to 88 (76 in the US)', rangeMi: 2500, length: '103 ft 11 in' },
      { name: 'E190', seats: 'Up to 114', rangeMi: 2820, length: '118 ft 11 in' },
      { name: 'E195', seats: 'Up to 124', rangeMi: 2600, length: '126 ft' },
    ],
    widthNote: 'Delta’s E175 seat map.',
    us: [
      { code: 'AA', name: 'American Eagle', has: ['E175: 232 planes', 'E170: 56 (end of 2025)'] },
      { code: 'AS', name: 'Alaska', has: ['E175: 49 flown by Horizon and 43 by SkyWest, 76 seats'] },
      { code: 'DL', name: 'Delta Connection', has: ['E175: 70 or 76 seats, 12 in first'] },
    ],
    tiles: ['AA', 'AS', 'DL'],
    best: ['Every economy seat is a window or an aisle, so pick by side and by how far forward you want to be.', 'Delta’s E175 Comfort+ rows have 34 in of legroom against 30–32 in Main Cabin.'],
    spot: 'A small jet with its engines under the wings; the CRJ’s are on the tail.',
    faq: [
      { q: 'Does the E175 have middle seats?', a: 'No. Economy is 2-2, so every seat is a window or an aisle.' },
      { q: 'Why do US E175s have 76 seats?', a: 'Pilot contracts at the big US airlines (scope clauses) cap the size of the regional jets their partners can fly, at 76 seats. It’s also why US airlines keep buying the older E175 instead of the newer E2.' },
      { q: 'Is the E175 bigger than a CRJ?', a: 'Both seat about 70–76 in the US, but the E175’s seats are wider (Delta: 18.3 in against 17.3 in on its CRJ-900), and its double-bubble body was designed for stand-up headroom.' },
    ],
    sources: [wiki('Embraer_E-Jet_family', 'Embraer E-Jet family'), delta('embraer/erj-175', 'Embraer E175'), F.AA, F.AS, { label: 'American Airlines: fleet count (end of 2025)', url: 'https://s202.q4cdn.com/986123435/files/doc_downloads/fact-sheets/fleet/Fleet-count-October-2026.pdf' }],
  },
  'bombardier-crj': {
    cover: { file: 'EC-JNB_CRJ900_Air_Nostrum_SCQ.jpg', path: '3/37', credit: 'Bene Riobó, CC BY-SA' },
    blurb: 'The narrow regional jet with its engines on the tail: the CRJ200, 550, 700 and 900, what to expect on board and who still flies them.',
    keywords: ['crj', 'crj-200', 'crj200', 'crj-550', 'crj550', 'crj-700', 'crj700', 'crj-900', 'crj900', 'canadair', 'regional jet', 'tiny plane'],
    intro: 'The CRJ grew out of Bombardier’s Challenger business jet: two engines on the rear of the body and a T-tail. The 50-seat CRJ100/200 came first in 1992; the longer CRJ700 and CRJ900 followed. Production ended in 2020, when Mitsubishi bought the programme, but many still fly for American Eagle and Delta Connection.',
    like: [
      'Economy is 2-2, with no middle seat. Delta lists 17.3 in seats on its CRJ-900, an inch narrower than its E175.',
      'Delta’s newer CRJ-900 cabins have 12 first class seats (1-2), 20 Comfort+ and 38 or 44 in Main Cabin, with power at every row.',
      'Fuel costs made the 50-seat CRJ200 uneconomical on many US routes, so many were retired young.',
    ],
    versions: [
      { name: 'CRJ200', seats: '50', rangeMi: 2000, length: '87 ft 10 in' },
      { name: 'CRJ550', seats: '50', rangeMi: 1151, length: '106 ft 1 in' },
      { name: 'CRJ700', seats: '68–78', rangeMi: 2338, length: '106 ft 1 in' },
      { name: 'CRJ900', seats: 'Up to 90 (76 in the US)', rangeMi: 2104, length: '118 ft 11 in' },
    ],
    widthNote: 'Delta’s CRJ-900 seat map.',
    us: [
      { code: 'AA', name: 'American Eagle', has: ['CRJ700: 122 planes', 'CRJ900: 86 (end of 2025)'] },
      { code: 'DL', name: 'Delta Connection', has: ['CRJ-900: 70 or 76 seats, 12 in first'] },
    ],
    tiles: ['AA', 'DL'],
    best: ['On Delta’s CRJ-900, first class is 1-2, so the single seats on one side are the ones to grab.', 'Comfort+ gives 34 in of legroom against 30–34 in in Main Cabin.'],
    spot: 'Two engines on the tail, a T-shaped tail and a long, thin body.',
    faq: [
      { q: 'What’s the difference between the CRJ and the E175?', a: 'The CRJ has its engines on the tail and a narrower cabin (Delta: 17.3 in seats against 18.3 in on its E175). Both are 2-2 with no middle seat.' },
      { q: 'Is the CRJ still made?', a: 'No. CRJ100/200s were built 1991–2006 and the CRJ700 series until 2020, when Mitsubishi bought the programme to support the planes still flying.' },
    ],
    sources: [wiki('Bombardier_CRJ100/200', 'Bombardier CRJ100/200'), wiki('Bombardier_CRJ700_series', 'Bombardier CRJ700 series'), delta('bombardier/crj-900', 'Bombardier CRJ-900'), { label: 'The Points Guy: Delta’s new CRJ900 cabin (July 2018)', url: 'https://thepointsguy.com/news/delta-crj900-atmosphere' }, { label: 'American Airlines: fleet count (end of 2025)', url: 'https://s202.q4cdn.com/986123435/files/doc_downloads/fact-sheets/fleet/Fleet-count-October-2026.pdf' }],
  },
  'boeing-757': {
    cover: { file: 'Boeing_757-200_(American_Airlines)_092.jpg', path: '5/51', credit: 'Xavier2000, CC BY-SA' },
    blurb: 'The long, powerful single-aisle jet still flying coast to coast and across the Atlantic for Delta and United, and the A321XLR taking its place.',
    keywords: ['757', '757-200', '757-300', 'boeing 757', '752', '753'],
    intro: 'Boeing built 1,050 757s between 1981 and 2004. Delta is the largest airline still flying it, with 88, and United has 61, including 21 of the stretched 757-300, more than anyone. Both are retiring older ones; United is replacing its 757-200s with the A321XLR.',
    like: [
      'Economy is 3-3, the same width as a 737. Delta lists 17.1–17.3 in seats.',
      'The 757-300 is 178 feet long with one aisle and up to 234 seats on Delta and United, so boarding and getting off take a while.',
      'Delta flies some with Delta One lie-flat seats on transcontinental routes.',
    ],
    versions: [
      { name: '757-200', seats: '219–239 max', rangeMi: 4505, length: '155 ft 3 in' },
      { name: '757-300', seats: '275–295 max', rangeMi: 3900, length: '178 ft 7 in' },
    ],
    widthNote: 'Delta’s 757-200 seat map.',
    us: [
      { code: 'DL', name: 'Delta', has: ['757-200: 72 planes, 168–199 seats', '757-300: 16, 234 seats'] },
      { code: 'UA', name: 'United', has: ['757-200: 40, 176 seats (to be replaced by the A321XLR)', '757-300: 21, 234 seats'] },
    ],
    tiles: ['DL', 'UA'],
    best: ['Sit near the front: on a 234-seat 757-300 with one aisle, the back rows wait a long time to get off.'],
    spot: 'A long, narrow single-aisle jet; the 757-300 is about 23 feet longer than the -200.',
    faq: [
      { q: 'Is the 757 still flying?', a: 'Yes. Delta flies 88 and United 61, though both are retiring older ones. Boeing stopped building it in 2004.' },
      { q: 'What replaces the 757?', a: 'The Airbus A321XLR: United is replacing its 757-200s with it, and its range (about 5,400 miles) covers the same transatlantic routes.' },
    ],
    sources: [wiki('Boeing_757'), delta('boeing/757-200', 'Boeing 757-200'), F.DL, F.UA, wiki('Airbus_A321neo')],
  },
  'boeing-767': {
    cover: { file: 'Alitalia_Boeing_767-300ER_EI-DBP_in_SkyTeam_livery.jpg', path: 'e/ef', credit: 'Brian, CC BY-SA' },
    blurb: 'The wide-body couples love: economy is 2-3-2, so the window pairs have no stranger beside you. Who still flies it, and for how long.',
    keywords: ['767', '767-300', '767-300er', '767-400', '767-400er', 'boeing 767', '763', '764'],
    intro: 'The 767 was Boeing’s first wide-body twin, flown first by United in 1982. Its body is narrow for a wide-body, seven across with two aisles, so economy has just one middle seat per row. Delta is now the largest passenger airline flying it and plans to retire its 767-300ERs by 2030.',
    like: [
      'Economy is 2-3-2: the only middle seat is in the middle section.',
      'Delta lists 18.1 in seats in Main Cabin, wider than on its A350 (17.4 in).',
      'Delta flies two versions: an international one with Premium Select, and a domestic one without.',
    ],
    versions: [
      { name: '767-300ER', seats: 'Delta 211–216, United 167–199', rangeMi: 6880, length: '180 ft 3 in' },
      { name: '767-400ER', seats: 'Delta 238, United 231', rangeMi: 6473, length: '201 ft 4 in' },
    ],
    widthNote: 'Delta’s 767-300ER seat map; Wikipedia gives 18 in for the 767 at 7 across.',
    us: [
      { code: 'DL', name: 'Delta', has: ['767-300ER: 37 planes, 211–216 seats (to be retired by 2030)', '767-400ER: 21, 238 seats'] },
      { code: 'UA', name: 'United', has: ['767-300ER: 13, 167–199 seats', '767-400ER: 16, 231 seats'] },
    ],
    tiles: ['DL', 'UA'],
    best: ['Couples: the two-seat pair by the window.', 'Solo: an aisle in the middle section, or a window pair on a quiet flight.'],
    spot: 'A wide-body with two engines and a slim body; much shorter than a 777.',
    faq: [
      { q: 'Is the 767 a good plane for couples?', a: 'Yes. Economy is 2-3-2, so the window seats come in pairs.' },
      { q: 'Is the 767 being retired?', a: 'Delta plans to retire its 767-300ERs by 2030. Boeing still builds the 767 as a freighter and air force tanker, but not for passengers.' },
    ],
    sources: [WIDE, wiki('Boeing_767'), delta('boeing/767-300er', 'Boeing 767-300ER'), F.DL, F.UA],
  },
  'boeing-787': {
    cover: { file: 'Japan_Airlines,_Boeing_787-9_JA861J_NRT_(19455285040).jpg', path: '4/49', credit: 'Masakatsu Ukon, CC BY-SA' },
    blurb: 'Why the Dreamliner is easier on your body on long flights (lower cabin altitude, more humidity, bigger windows), and the catch with its economy seats.',
    keywords: ['787', '787-8', '787-9', '787-10', 'dreamliner', 'boeing 787', '789', '788', '78x'],
    intro: 'The 787 was the first airliner built mostly of carbon-fibre composite. That lets the cabin be pressurised to the equivalent of 6,000 feet instead of the usual 8,000, with 15% humidity instead of 4%. In ANA’s survey of passengers on Tokyo–Frankfurt flights, 90% said the air quality and cabin pressure met or beat their expectations.',
    like: [
      'The windows are 10.7 × 18.4 in, with no shade: you dim them with a button through five levels, and the crew can control them too.',
      'The catch: most airlines fit 9 across (3-3-3), with seats of 17.2 to 17.5 in. At 8 across seats can be 19 in, but few airlines (Japan Airlines is one) choose it.',
      'It flies some of the longest routes in the world, like Qantas from Perth to London.',
    ],
    versions: [
      { name: '787-8', seats: '200–275 (2 classes), 359 max', rangeMi: 9210, length: '186 ft 1 in' },
      { name: '787-9', seats: '250–325 (2 classes), 406 max', rangeMi: 9550, length: '206 ft 1 in' },
      { name: '787-10', seats: '300–375 (2 classes), 440 max', rangeMi: 8630, length: '224 ft 1 in' },
    ],
    widthNote: 'Boeing’s 9-across figures via Wikipedia (787 and wide-body aircraft articles).',
    us: [
      { code: 'UA', name: 'United', has: ['787-8: 12 planes, 243 seats', '787-9: 65, 222–257 seats', '787-10: 21, 318 seats'] },
      { code: 'AA', name: 'American', has: ['787-8: 37, 234 seats (largest 787-8 airline)', '787-9: 33, 244–285 seats'] },
      { code: 'AS', name: 'Alaska', has: ['787-9: 5, 300 seats (4 came from Hawaiian)'] },
    ],
    tiles: ['UA', 'AA', 'AS', 'NH', 'JL'],
    best: ['Exit and bulkhead rows for legroom.', 'At 9 across seats are narrow, so on a long flight premium economy is worth comparing.'],
    spot: 'A smooth, curved nose, raked wingtips, and saw-tooth (“chevron”) edges on the engines to cut noise.',
    faq: [
      { q: 'Why do I feel better after a 787 flight?', a: 'Its cabin is pressurised like 6,000 feet instead of 8,000, and humidity can be 15% instead of about 4%. Many passengers land less tired and less dried out.' },
      { q: 'Are 787 economy seats narrow?', a: 'At 9 across, which most airlines choose, seats are up to 17.5 in, narrower than the A350’s 18 in. A few airlines fit 8 across, with seats up to 19 in.' },
      { q: 'How do the 787 windows work?', a: 'They use electrochromic glass: press the button under the window to dim it through five levels. The crew can override them, and the darkest setting still lets a little light through.' },
    ],
    tools: [P.long, P.jet, P.premium, P.width],
    sources: [{ label: 'Boeing: 787 Dreamliner (seats, range, length)', url: 'https://www.boeing.com/commercial/787' }, WIDE, wiki('Boeing_787_Dreamliner'), F.UA, F.AA, F.AS],
  },
  'boeing-777': {
    cover: { file: 'Turkish_Airlines_Boeing_777-300ER_TC-JJH_(7861046000).jpg', path: '2/24', credit: 'BriYYZ, CC BY-SA' },
    blurb: 'The world’s largest twin-engine jet: great business cabins, but check the economy layout before you book, and what the 777X changes.',
    keywords: ['777', '777-200', '777-300', '777-300er', '777-200er', '777-200lr', '777x', '777-9', '777-8', 'triple seven', 'boeing 777', '77w', '772'],
    intro: 'The 777 is the largest twin-engine airliner and the most-built wide-body: about 1,800 delivered since United first flew it in 1995. Its economy cabin has changed: in 2001 only 5% of new 777s had 10 seats across, but by 2016 more than half did, and many airlines refitted older ones to match.',
    like: [
      'Most economy cabins are now 3-4-3, with 17.2 in seats; at 9 across (3-3-3) they’re 18.5 in. The 777X widens the cabin from 231 to 235 in to fit 18 in seats at 10 across.',
      'Its windows (15 × 10 in) were the biggest of any airliner until the 787.',
      'United and American fly their long-haul business cabins on it, United with 60 Polaris seats on its 777-300ER.',
    ],
    versions: [
      { name: '777-200ER', seats: '305 (3 classes)', rangeMi: 8130, length: '209 ft 1 in' },
      { name: '777-300ER', seats: '365 (3 classes)', rangeMi: 8480, length: '242 ft 4 in' },
      { name: '777-200LR', seats: '301 (3 classes)', rangeMi: 9845, length: '209 ft 1 in' },
      { name: '777-9 (777X)', seats: '375–450 (2 classes)', rangeMi: 9206, length: '251 ft 9 in' },
    ],
    widthNote: '10 across; 18.5 in at 9 across (Wikipedia, wide-body aircraft).',
    us: [
      { code: 'UA', name: 'United', has: ['777-200: 19 planes', '777-200ER: 55 (276 seats on international ones)', '777-300ER: 22, 350 seats'] },
      { code: 'AA', name: 'American', has: ['777-200ER: 47, 273 seats', '777-300ER: 20, 304–330 seats'] },
    ],
    tiles: ['UA', 'AA', 'EK', 'QR'],
    best: ['Check the seat map: if economy is 3-4-3 on a long flight, premium economy is worth a look.', 'The two-seat rows where the cabin narrows at the very back go fast.'],
    spot: 'Huge round engines, six wheels on each main landing gear, and a flat, blade-shaped tail cone.',
    more: [{ kind: 'p', text: 'The 777X (777-8 and 777-9) adds composite wings with folding tips and GE9X engines. It is still in flight testing, with seven built by July 2026; Lufthansa, the launch airline, expects its first in 2027.' }],
    faq: [
      { q: 'Is the 777 economy 9 or 10 across?', a: 'Usually 10 (3-4-3) now. A few airlines still fit 9 (3-3-3), which gives wider seats: check the seat map before you book.' },
      { q: 'When does the 777X start flying passengers?', a: 'Lufthansa expects its first 777-9 in 2027. Seven had been built by July 2026, all in flight testing.' },
      { q: 'Which US airlines fly the 777?', a: 'United (19 777-200s, 55 777-200ERs and 22 777-300ERs) and American (47 777-200ERs and 20 777-300ERs).' },
    ],
    tools: [P.long, P.premium, P.width, P.planes],
    sources: [{ label: 'Boeing: 777X (777-8 and 777-9 specs)', url: 'https://www.boeing.com/commercial/777x' }, WIDE, wiki('Boeing_777'), wiki('Boeing_777X'), F.UA, F.AA],
  },
  'airbus-a330': {
    cover: { file: 'Delta_Airbus_A330-900_N415DX_departing_Boston_June_2025_1.jpg', path: '6/69', credit: '4300streetcar, CC BY' },
    blurb: 'A long-haul favourite with 2-4-2 economy and 18 in seats: window pairs for couples. The A330 and A330neo, who flies them and where to sit.',
    keywords: ['a330', 'a330-200', 'a330-300', 'a330-900', 'a330-800', 'a330neo', 'airbus a330', '332', '333', '339'],
    intro: 'The A330 has flown since 1994, and Delta is its biggest airline. The A330neo, with new engines and sharklet wingtips, entered service with TAP in 2018; Delta flies 39 A330-900s. Economy is eight across, 2-4-2, with 18 in seats, so window seats come in pairs.',
    like: [
      'Economy is 2-4-2 in a 207 in wide cabin, with 18 in seats (Airbus). Delta lists 18 in on its A330-900.',
      'Delta’s A330-900 has four cabins: 29 Delta One suites, 28 Premium Select, 56 Comfort+ and 168 Main Cabin seats.',
      'Hawaiian flies 24 A330-200s, which get new cabins with Leihōkū Suites from 2028.',
    ],
    versions: [
      { name: 'A330-200', seats: '246 typical, 406 max', rangeMi: 8360, length: '193 ft' },
      { name: 'A330-300', seats: '300 typical, 440 max', rangeMi: 7300, length: '208 ft 10 in' },
      { name: 'A330-800 (neo)', seats: '220–260 (3 classes)', rangeMi: 9300, length: '191 ft 6 in' },
      { name: 'A330-900 (neo)', seats: '260–300 (3 classes)', rangeMi: 8460, length: '209 ft' },
    ],
    widthNote: 'Airbus figure via Wikipedia; Delta’s A330-900 seat map agrees.',
    us: [
      { code: 'DL', name: 'Delta', has: ['A330-200: 11 planes, 223 seats', 'A330-300: 31, 282 seats', 'A330-900: 39, 281 seats'] },
      { code: 'HA', name: 'Hawaiian', has: ['A330-200: 24, 254–278 seats'] },
    ],
    tiles: ['DL', 'HA', 'TP', 'VS'],
    best: ['Couples: the window pair.', 'Solo: an aisle seat on the side pairs, so only one person ever climbs past you.'],
    spot: 'Two engines; the neo has curved sharklet wingtips that the older A330 doesn’t.',
    faq: [
      { q: 'Is the A330 good for economy?', a: 'It’s one of the better long-haul economy cabins: 2-4-2 with 18 in seats, so window seats come in pairs.' },
      { q: 'What’s the difference between the A330 and A330neo?', a: 'The neo (A330-800 and -900) has new engines, sharklet wingtips and newer cabins. It entered service in 2018; Delta, TAP, Condor, ITA and Virgin Atlantic fly it.' },
    ],
    tools: [P.long, P.premium, P.width, P.planes],
    sources: [WIDE, wiki('Airbus_A330'), wiki('Airbus_A330neo'), delta('airbus/a330-900', 'Airbus A330-900'), F.DL, F.HA],
  },
  'airbus-a350': {
    cover: { file: 'Japan_Airlines_Airbus_A350-900_JA04XJ_(49165956363).jpg', path: 'e/e5', credit: 'Melv_L, CC BY-SA' },
    blurb: 'A long-haul jet with a cabin altitude of 6,000 feet or less and 9-across seats a little wider than the 787’s. Versions, range and who flies it.',
    keywords: ['a350', 'a350-900', 'a350-1000', 'a350 ulr', 'airbus a350', '359', '351', 'xwb'],
    intro: 'The A350 entered service with Qatar Airways in 2015. Airbus says the cabin is kept at or below the equivalent of 6,000 feet, with 20% humidity. Singapore Airlines, Qatar and Cathay Pacific fly the most; in the US, Delta has 41, with A350-1000s due from 2027.',
    like: [
      'Economy is usually 3-3-3. The cabin is 5 in wider than the 787’s, so Airbus quotes 18 in seats. Delta’s seat map lists 17.4 in on its A350-900.',
      'The A350-900ULR flies up to about 11,160 miles, the longest range of any version.',
      'Delta’s A350-900s have Delta One suites, Premium Select, Comfort+ and Main Cabin, 275 or 306 seats in all.',
    ],
    versions: [
      { name: 'A350-900', seats: 'Up to 440', rangeMi: 9800, length: '219 ft 2 in' },
      { name: 'A350-900ULR', seats: 'Fewer, premium-heavy', rangeMi: 11163, length: '219 ft 2 in' },
      { name: 'A350-1000', seats: 'Up to 480', rangeMi: 10000, length: '242 ft 1 in' },
    ],
    widthNote: 'Airbus figure (18 in) via Wikipedia; Delta’s A350-900 seat map lists 17.4 in.',
    us: [
      { code: 'DL', name: 'Delta', has: ['A350-900: 41 planes, 275–306 seats', 'A350-1000: 20 on order, from 2027'] },
      { code: 'UA', name: 'United', has: ['A350-900: 45 on order, no delivery date'] },
    ],
    tiles: ['DL', 'SQ', 'QR', 'CX', 'AF', 'BA'],
    best: ['Bulkhead rows for legroom.', 'On Delta, Premium Select (18.5 in, 38 in of legroom) is a big step up from Main Cabin on a long flight.'],
    spot: 'Wingtips that curve smoothly upward over their last 14 feet.',
    faq: [
      { q: 'Is the A350 better than the 787?', a: 'For economy, slightly: both are usually 9 across, but the A350’s cabin is 5 in wider, so seats can be up to 18 in against 17.5 in. Both have low cabin altitudes and higher humidity.' },
      { q: 'Which US airlines fly the A350?', a: 'Only Delta, with 41 A350-900s. United has 45 on order with no delivery date.' },
    ],
    tools: [P.long, P.jet, P.premium, P.width],
    sources: [WIDE, wiki('Airbus_A350'), wiki('List_of_Airbus_A350_operators', 'List of Airbus A350 operators'), delta('airbus/a350', 'Airbus A350-900'), F.DL, F.UA, wiki('Boeing_787_Dreamliner')],
  },
  'airbus-a380': {
    cover: { file: 'Emirates_Airbus_A380-861_A6-EER_MUC_2015_01.jpg', path: '5/57', credit: 'Julian Herzog, CC BY' },
    blurb: 'The double-decker: why it’s still worth seeking out, which airlines still fly it to the US, and how long it will last.',
    keywords: ['a380', 'airbus a380', 'double decker', 'double-decker', 'superjumbo', 'two floors', 'emirates a380'],
    intro: 'The A380 is the world’s largest passenger airliner and the only full-length double-decker: two full decks, typically 525 seats and up to 853. Airbus built 254 (251 delivered to airlines) before production ended in 2021, the last for Emirates, which flies more than all other airlines together. No US airline flies it, but Emirates, Singapore, British Airways and Qantas bring it to big US airports.',
    like: [
      'It’s pressurised to the equivalent of 5,000 feet, with 50% less cabin noise than a 747-400.',
      'Economy on the main deck is 10 across (3-4-3) and the upper deck is 8 across (2-4-2), with 18 in seats on both.',
    ],
    versions: [{ name: 'A380-800', seats: '525 typical, 853 max (538 main deck + 315 upper)', rangeMi: 9200, length: '239 ft' }],
    widthNote: 'Wikipedia, wide-body aircraft.',
    us: [],
    tiles: ['EK', 'SQ', 'BA', 'QF', 'LH', 'QR'],
    best: ['If your airline has economy upstairs, its 2-4-2 layout puts window seats in pairs.', 'With 500 or more people on board, rows near the front get off much sooner.'],
    spot: 'Unmistakable: two full rows of windows, four engines and a huge, rounded body.',
    more: [
      {
        kind: 'table',
        head: ['Airline', 'A380s flying', 'Plans'],
        rows: [
          ['[Emirates](/airlines/EK)', '116 (21 parked)', 'Largest A380 airline'],
          ['[Singapore Airlines](/airlines/SQ)', '12', 'Launch airline'],
          ['[British Airways](/airlines/BA)', '12', ''],
          ['[Qantas](/airlines/QF)', '10', 'Phasing out from 2028'],
          ['Etihad', '9', ''],
          ['[Lufthansa](/airlines/LH)', '8', 'Retiring after 2030'],
          ['[Qatar Airways](/airlines/QR)', '8', 'Replaced by A350-1000s by 2035'],
          ['Korean Air', '5', 'Retiring before 2031'],
          ['ANA', '3', ''],
        ],
        note: 'From Wikipedia’s list of A380 operators, read December 18, 2026. Air France retired all of its A380s in 2020.',
      },
    ],
    faq: [
      { q: 'Which airlines still fly the A380?', a: 'Emirates (116), Singapore, British Airways, Qantas, Etihad, Lufthansa, Qatar, Korean Air and ANA. No US airline flies it.' },
      { q: 'Is the A380 being retired?', a: 'Slowly. Qantas starts phasing it out from 2028, Korean Air before 2031, Lufthansa after 2030 and Qatar by 2035. Emirates keeps flying the most.' },
      { q: 'Why is the A380 so quiet?', a: 'Airbus designed it with 50% less cabin noise than the 747-400, and it’s pressurised to the equivalent of 5,000 feet, lower than most jets.' },
    ],
    tools: [P.long, P.jet, P.premium, P.width],
    sources: [{ label: 'Airbus: A380 (seats, range, deliveries)', url: 'https://www.airbus.com/en/products-services/commercial-aircraft/passenger-aircraft/a380' }, WIDE, wiki('Airbus_A380'), wiki('List_of_Airbus_A380_operators', 'List of Airbus A380 operators')],
  },
};

const DEFAULT_TOOLS = [P.width, P.seats, P.bins, P.planes];

const icon = (body: PlaneSpec['body']): LineIconName => (body === 'Regional jet' ? 'route' : 'plane');
const miles = (n: number) => n.toLocaleString('en-US');

export const PLANE_GUIDES: TravelHowto[] = PLANE_SPECS.map((s) => {
  const x = EXTRA[s.id];
  const ranges = x.versions.length > 1;
  return {
    id: s.id,
    group: 'planes',
    title: `Know your plane: ${s.name}`,
    blurb: x.blurb,
    cover: x.cover,
    keywords: [...new Set([...x.keywords, s.short.toLowerCase()])],
    checked: 'December 2026',
    updated: 'December 2026',
    read: PLANES_READ,
    glance: [
      { icon: icon(s.body), label: 'Type', value: s.body },
      { icon: 'users', label: 'Economy layout', value: s.layout },
      { icon: 'expand', label: 'Economy seat', value: `${s.width} in wide` },
      { icon: 'route', label: 'Flies up to', value: `${s.rangeMi} mi` },
    ],
    sections: [
      { heading: 'What it’s like on board', blocks: [{ kind: 'p', text: x.intro }, { kind: 'checklist', items: x.like }, ...(x.more ?? [])] },
      {
        heading: 'Versions side by side',
        blocks: [
          { kind: 'table', head: ['Version', 'Seats', 'Range (mi)', 'Length'], rows: x.versions.map((v) => [v.name, v.seats, miles(v.rangeMi), v.length]), note: `Maker’s figures via Wikipedia. Seat width: ${x.widthNote}` },
          ...(ranges ? [{ kind: 'bars' as const, items: x.versions.map((v) => ({ label: v.name, value: v.rangeMi })), note: 'Furthest each version flies, in miles, with a typical load.' }] : []),
        ],
      },
      {
        heading: 'Best seats',
        blocks: [{ kind: 'checklist', items: x.best }, { kind: 'p', text: `How to spot it: ${x.spot}` }],
      },
      {
        heading: 'Who flies it',
        blocks: [
          ...(x.us.length
            ? [
                {
                  kind: 'table' as const,
                  head: ['US airline', 'What it flies'],
                  rows: x.us.map((u) => [`[${u.name}](/airlines/${u.code})`, u.has.join('; ')]),
                  note: 'Planes in service and seats from Wikipedia’s airline fleet lists (American’s regional jets from its own fleet count), read December 18, 2026.',
                },
              ]
            : []),
          { kind: 'airlines', codes: x.tiles },
          {
            kind: 'table',
            head: ['Fact', 'Detail'],
            rows: [
              ['Made by', s.makes],
              ['First flight', s.firstFlight],
              ['In service since', s.service],
              ['Built', s.built],
              ['Status', s.status],
            ],
          },
        ],
      },
      {
        heading: 'Questions people ask',
        blocks: [
          { kind: 'faq', items: [...x.faq, ...(x.faq.some((f) => /my flight/i.test(f.q)) ? [] : [{ q: `How do I know if my flight is on a${/^[AE]/.test(s.short) ? 'n' : ''} ${s.short}?`, a: 'The aircraft is shown in the flight details or on the seat map when you book. Airlines can swap planes, so check again a few days before you fly.' }])] },
        ],
      },
    ],
    tools: x.tools ?? DEFAULT_TOOLS,
    sources: x.sources,
  };
});

export const planeSpec = (id: string) => PLANE_SPECS.find((p) => p.id === id) ?? null;

const NAMED: Record<string, RegExp> = {
  'airbus-a220': /\bA220\b/,
  'airbus-a320-family': /\bA3(19|20|21)/,
  'boeing-737': /\b737(?!\s*MAX)(?!-[789]\b)/,
  'boeing-737-max': /737\s*MAX|737-[789]\b|737s? \(including MAX\)/,
  'embraer-e175': /\bE-?17[05]|Embraer/,
  'bombardier-crj': /\bCRJ/,
  'boeing-757': /\b757/,
  'boeing-767': /\b767/,
  'boeing-787': /\b787|Dreamliner/,
  'boeing-777': /\b777/,
  'airbus-a330': /\bA330/,
  'airbus-a350': /\bA350/,
  'airbus-a380': /\bA380/,
};

/** Our plane guides for the planes a piece of text names (an airline's fleet line), in table order. */
export const planesNamedIn = (text: string) => PLANE_SPECS.filter((p) => NAMED[p.id].test(text));
