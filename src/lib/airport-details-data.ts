/**
 * Full airport guides: the 17 busiest US airports our travellers use most, written by hand in December
 * 2026 and checked against each airport's own site, the airlines' own pages and Wikipedia's
 * airline tables (as of 14 December 2026). Everything else gets the lighter page from airport-guide-data.ts.
 *
 * Keep each line short and practical. Text takes **bold** and [label](/path) links (article-ui Rich).
 * Airlines are names, matched to IATA codes (for logos and airline pages) in AIRLINE_CODES below; an
 * airline that only flies some months of the year goes in `seasonal`.
 */

export type AirportPhoto = {
  /** Commons file name, its hash path ("a/ab") and the credit to show. */
  file: string;
  path: string;
  credit: string;
};

export type Terminal = { name: string; airlines: string; note?: string };
export type WayIn = { icon: 'train' | 'bus' | 'car' | 'shuttle'; title: string; text: string; time?: string; cost?: string };
export type Card = { title: string; text: string; tag?: string };
export type AirportHotel = { name: string; note: string };

export type AirportDetail = {
  code: string;
  photo: AirportPhoto;
  /** Replaces the short summary as the page's opening line. */
  intro: string;
  /** "25.3 million (2025)". */
  passengers: string;
  /** For At a glance: "10 min by car". */
  toCentre: string;
  terminals: Terminal[];
  /** One line under the terminals table. */
  terminalNote?: string;
  airlines: string[];
  seasonal?: string[];
  /** Coming soon or just started, one line. */
  airlineNews?: string;
  ways: WayIn[];
  pickup: Card[];
  parking: Card[];
  security: string[];
  /** Places worth knowing about, by name and where. Leave out when unsure. */
  food?: string[];
  comfort: string[];
  families: string[];
  tips: string[];
  /** Hotels inside the airport or joined to it. */
  hotels?: AirportHotel[];
  wifi: string;
  site: { label: string; url: string };
};

/** Airline names to IATA codes, for logos and links to our airline pages. Regional brands fold into their airline. */
export const AIRLINE_CODES: Record<string, string> = {
  'Aer Lingus': 'EI', 'Aeroméxico': 'AM', 'Air Canada': 'AC', 'Air China': 'CA', 'Air Europa': 'UX', 'Air France': 'AF', 'Air India': 'AI',
  'Air New Zealand': 'NZ', 'Air Premia': 'YP', 'Air Serbia': 'JU', 'Air Tahiti Nui': 'TN', 'Alaska Airlines': 'AS', 'Allegiant Air': 'G4',
  'All Nippon Airways': 'NH', 'American Airlines': 'AA', 'Arajet': 'DM', 'Asiana Airlines': 'OZ', 'Austrian Airlines': 'OS', 'Avelo Airlines': 'XP',
  'Avianca': 'AV', 'Azores Airlines': 'S4', 'Azul': 'AD', 'Bahamasair': 'UP', 'Breeze Airways': 'MX', 'British Airways': 'BA',
  'Brussels Airlines': 'SN', 'Cape Air': '9K', 'Caribbean Airlines': 'BW', 'Cathay Pacific': 'CX', 'Cayman Airways': 'KX', 'China Airlines': 'CI',
  'China Eastern': 'MU', 'China Southern': 'CZ', 'Condor': 'DE', 'Contour Airlines': 'LF', 'Copa Airlines': 'CM', 'Delta Air Lines': 'DL',
  'Discover Airlines': '4Y', 'EgyptAir': 'MS', 'El Al': 'LY', 'Emirates': 'EK', 'Ethiopian Airlines': 'ET', 'Etihad Airways': 'EY', 'EVA Air': 'BR',
  'Fiji Airways': 'FJ', 'Finnair': 'AY', 'Flair Airlines': 'F8', 'French Bee': 'BF', 'Frontier Airlines': 'F9', 'Gol': 'G3', 'Gulf Air': 'GF',
  'Hainan Airlines': 'HU', 'Hawaiian Airlines': 'HA', 'Iberia': 'IB', 'Icelandair': 'FI', 'ITA Airways': 'AZ', 'Japan Airlines': 'JL',
  'JetBlue': 'B6', 'JSX': 'XE', 'Kenya Airways': 'KQ', 'KLM': 'KL', 'Korean Air': 'KE', 'Kuwait Airways': 'KU', 'LATAM': 'LA', 'LOT Polish Airlines': 'LO',
  'Lufthansa': 'LH', 'Neos': 'NO', 'Norse Atlantic': 'N0', 'Philippine Airlines': 'PR', 'Porter Airlines': 'PD', 'Qantas': 'QF', 'Qatar Airways': 'QR',
  'Royal Air Maroc': 'AT', 'Royal Jordanian': 'RJ', 'SAS': 'SK', 'Saudia': 'SV', 'Sichuan Airlines': '3U', 'Singapore Airlines': 'SQ',
  'Southwest Airlines': 'WN', 'Starlux': 'JX', 'Sun Country Airlines': 'SY', 'Swiss': 'LX', 'TAP Air Portugal': 'TP', 'Turkish Airlines': 'TK',
  'United Airlines': 'UA', 'Uzbekistan Airways': 'HY', 'Virgin Atlantic': 'VS', 'Viva': 'VB', 'Volaris': 'Y4', 'WestJet': 'WS', 'XiamenAir': 'MF',
  'Zipair': 'ZG', 'Vietnam Airlines': 'VN', 'Edelweiss': 'WK',
};

const list = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);

export const AIRPORT_DETAILS: AirportDetail[] = [
  {
    code: 'SAN',
    photo: { file: 'KSAN.jpg', path: '9/9e', credit: 'Moshimoxh, CC BY-SA' },
    intro:
      'One of the closest big airports to a downtown anywhere in the US: a single runway on San Diego Bay, about 3 miles from the Gaslamp. The brand-new Terminal 1 opened in September 2025 and is still growing.',
    passengers: '25.3 million (2025)',
    toCentre: '10 min by car',
    terminals: [
      { name: 'Terminal 1 (new)', airlines: 'Southwest, Frontier, JetBlue, Breeze, Sun Country, Air Canada, WestJet', note: 'Opened Sept 2025; more gates by 2028' },
      { name: 'Terminal 2 East', airlines: 'Alaska, American' },
      { name: 'Terminal 2 West', airlines: 'Delta, United, Hawaiian and the international airlines (British Airways, Japan Airlines, KLM, Lufthansa, Copa)', note: 'International arrivals' },
    ],
    terminalNote: 'The road between the two terminals is closed while Terminal 1 is built, so use the free Inter-Terminal Shuttle. Delta moves to Terminal 1 in 2028.',
    airlines: list('Air Canada, Alaska Airlines, American Airlines, British Airways, Copa Airlines, Delta Air Lines, Frontier Airlines, Hawaiian Airlines, Japan Airlines, JetBlue, KLM, Lufthansa, Southwest Airlines, Sun Country Airlines, United Airlines, WestJet'),
    seasonal: ['Breeze Airways'],
    airlineNews: 'Air France starts flying to Paris on 3 May 2027.',
    ways: [
      { icon: 'bus', title: 'MTS bus 992', text: 'Runs from both terminals to downtown and Santa Fe Depot (Amtrak, Coaster, trolley), about every 15 minutes from 5 AM to 12:30 AM.', time: '20–25 min', cost: '$2.50' },
      { icon: 'shuttle', title: 'San Diego Flyer (free)', text: 'A free airport shuttle to Old Town Transit Center every 20–25 minutes, timed to meet the trolley, Coaster and Amtrak trains.', time: '15–20 min', cost: 'Free' },
      { icon: 'train', title: 'Trolley to Terminal shuttle (free)', text: 'The free rental car shuttle also stops on Admiral Boland Way, about 800 ft from Middletown trolley station. Tell the driver you want that stop.', cost: 'Free' },
      { icon: 'car', title: 'Taxi or rideshare', text: 'Downtown, Little Italy and the Gaslamp are close. Mission Beach and La Jolla are 15–25 minutes away.', time: '10 min downtown' },
    ],
    pickup: [
      { title: 'Rideshare', text: 'Terminal 1: from baggage claim, take the crosswalk and follow the signs. Terminal 2: cross to the Transportation Plaza; ride apps pick up in the second lane.', tag: 'Uber, Lyft, Wingz' },
      { title: 'Taxis', text: 'Taxis wait at the Transportation Plaza outside each terminal.' },
      { title: 'Cell phone lot', text: 'Free for up to an hour at 2311 McCain Road, a couple of minutes from both terminals.', tag: 'Free' },
    ],
    parking: [
      { title: 'Terminal 1 Parking Plaza', text: 'Five storeys right across from Terminal 1. Good for short visits and pick-ups.', tag: '$40/day max' },
      { title: 'Terminal 2 Parking Plaza', text: 'Across from Terminal 2, for short and long stays.', tag: '$40/day max' },
      { title: 'Valet', text: 'At the curb of both terminals.', tag: '$60/day' },
    ],
    security: [
      'TSA PreCheck lanes at both terminals: add your Known Traveler Number to your booking.',
      'CLEAR is in Terminal 1 after check-in, and at both the East and West checkpoints in Terminal 2 (4 AM to 7:30 PM).',
      'You need a REAL ID or a passport at security.',
    ],
    comfort: [
      'Free wifi: join **#Official SAN Wi-fi**. Sessions last 2 hours and you can reconnect.',
      'About half the seats in the new Terminal 1 have power outlets, and Fuel Rod charger kiosks are in both terminals.',
      'Lounges: see below.',
    ],
    families: [
      'Pet relief rooms after security across from Gate 117 (Terminal 1) and near Gate 46 (Terminal 2), plus outdoor areas at both Transportation Plazas.',
      'Six nursing rooms after security: five in Terminal 1, one in Terminal 2 West near Gates 34–35.',
      'Need a wheelchair or help to the gate? Ask your airline when you book.',
    ],
    tips: [
      'Flying from Terminal 2 but parked at Terminal 1 (or the other way round)? Allow 10 extra minutes for the Inter-Terminal Shuttle.',
      'The airport is so close to town that a taxi to the Gaslamp often costs less than a day of parking.',
      'Watch the planes land over downtown from the Harbor Island waterfront across the bay.',
    ],
    hotels: [
      { name: 'Sheraton San Diego Hotel & Marina', note: 'On Harbor Island, a few minutes away, with a free airport shuttle' },
      { name: 'Hilton San Diego Airport/Harbor Island', note: 'On Harbor Island facing the bay, with a free airport shuttle' },
    ],
    wifi: 'Free',
    site: { label: 'san.org', url: 'https://www.san.org' },
  },
  {
    code: 'ATL',
    photo: { file: 'Atlanta Hartsfield-Jackson.jpg', path: '2/21', credit: 'Craig Butz, CC BY-SA' },
    intro:
      "The world's busiest airport and Delta's home. One long airside spine joins seven concourses, so most connections are a short ride on the Plane Train, even if you land at T and leave from F.",
    passengers: '106.3 million (2025)',
    toCentre: '20 min by MARTA',
    terminals: [
      { name: 'Domestic Terminal (North and South)', airlines: 'Check-in for Delta (South) and most other US airlines (North)', note: 'MARTA station between them' },
      { name: 'Concourses T, A, B', airlines: 'Delta (A, B and half of T); other US airlines on the north side of T' },
      { name: 'Concourse C', airlines: 'Southwest (south side), Delta Connection (north side)' },
      { name: 'Concourses D, E', airlines: 'Delta and other airlines; Frontier at the north end of E; Aeroméxico in E' },
      { name: 'International Terminal and Concourse F', airlines: 'Most international airlines; Delta international flights use E and F' },
    ],
    terminalNote: 'Every concourse is joined after security by the Plane Train (every 2 minutes) and the Transportation Mall walkway.',
    airlines: list('Aeroméxico, Air Canada, Air France, Alaska Airlines, American Airlines, Avelo Airlines, British Airways, Copa Airlines, Delta Air Lines, Ethiopian Airlines, Etihad Airways, Frontier Airlines, JetBlue, KLM, Korean Air, LATAM, Lufthansa, Qatar Airways, SAS, Southwest Airlines, Turkish Airlines, United Airlines, Virgin Atlantic, Volaris, WestJet'),
    seasonal: ['Sun Country Airlines'],
    ways: [
      { icon: 'train', title: 'MARTA Red and Gold lines', text: 'The station is inside the Domestic Terminal, at the west end between North and South baggage claim. Trains run to Five Points, Midtown and Buckhead.', time: '20 min downtown', cost: '$2.50' },
      { icon: 'shuttle', title: 'ATL SkyTrain (free)', text: 'Links the Domestic Terminal to the Rental Car Center and the Gateway Center hotels.', cost: 'Free' },
      { icon: 'car', title: 'Taxi or rideshare', text: 'Downtown is about 10 miles north on I-75/85; traffic can double the time at rush hour.', time: '20–40 min' },
    ],
    pickup: [
      { title: 'Rideshare (Domestic)', text: "Pick-ups are in one zone in the North Economy lot. From baggage claim take the lower-level escalators between doors N2 and N3 and follow the orange signs.", tag: 'Uber, Lyft' },
      { title: 'Rideshare (International)', text: 'Follow the Rideshare signs outside International Terminal arrivals.' },
      { title: 'Taxis', text: 'Taxi stands are outside baggage claim at both the Domestic and International terminals.' },
    ],
    parking: [
      { title: 'Hourly decks', text: 'Next to the Domestic Terminal, North and South. Most expensive, shortest walk.' },
      { title: 'Daily and Economy', text: 'North and South decks and lots with shuttles. Economy is the cheapest on-airport choice.' },
      { title: 'ATL West and Park-Ride', text: 'Big decks reached by the SkyTrain or shuttle. About 33,000 spaces on airport in all.' },
    ],
    security: [
      'The Domestic Terminal has a main checkpoint and North and South checkpoints; TSA PreCheck and CLEAR are at the main ones.',
      'Long lines? The International Terminal checkpoint is often quieter, and the Plane Train takes you from F to every other concourse.',
      'You need a REAL ID or a passport at security.',
    ],
    food: [
      'One Flew South in Concourse E is often called the best airport restaurant in the US.',
      "Chick-fil-A, born in Atlanta, has spots in several concourses (closed Sundays).",
    ],
    comfort: [
      'Free wifi everywhere in the airport.',
      'Walk the Transportation Mall between T and A instead of riding: the Flight Paths installation turns it into a rainforest of light and sound.',
      'Art and exhibits line the walkways between concourses.',
    ],
    families: [
      'Pet relief areas are in every concourse after security.',
      'Nursing rooms and pods are in each concourse.',
      'Ask your airline for wheelchair help to the gate when you book; the Plane Train is step-free.',
    ],
    tips: [
      'Arriving international passengers clear customs at F; Delta connections then go back through security.',
      'Leave 15 minutes to get between far-apart concourses like T and F.',
    ],
    hotels: [{ name: 'Renaissance Atlanta Airport Gateway Hotel', note: 'At the Gateway Center, one stop from the terminal on the free ATL SkyTrain' }],
    wifi: 'Free',
    site: { label: 'atl.com', url: 'https://www.atl.com' },
  },
  {
    code: 'DFW',
    photo: { file: 'DFWAirportOverview.jpg', path: 'e/e8', credit: 'Todd MacDonald, CC BY' },
    intro:
      "American Airlines' biggest hub, about halfway between Dallas and Fort Worth. Five horseshoe terminals sit along one road, and the Skylink train joins them all after security.",
    passengers: '85.7 million (2025)',
    toCentre: '25–30 min to Dallas or Fort Worth',
    terminals: [
      { name: 'Terminal A', airlines: 'American', note: 'DART Orange Line station' },
      { name: 'Terminal B', airlines: 'American and American Eagle', note: 'TEXRail and DART Silver Line station' },
      { name: 'Terminal C', airlines: 'American' },
      { name: 'Terminal D', airlines: 'American international flights and most international airlines', note: 'Customs; Grand Hyatt inside' },
      { name: 'Terminal E', airlines: 'Most other US airlines (Alaska, Delta, JetBlue, United, Southwest, Frontier) and some Canadian flights' },
    ],
    terminalNote: 'Skylink runs every 2 minutes inside security and reaches any terminal in about 7 minutes. A new Terminal F opens in 2027.',
    airlines: list('Aeroméxico, Air Canada, Air France, Alaska Airlines, American Airlines, Avelo Airlines, Avianca, Breeze Airways, British Airways, Cathay Pacific, Contour Airlines, Delta Air Lines, Emirates, EVA Air, Fiji Airways, Finnair, Frontier Airlines, Iberia, Japan Airlines, JetBlue, Korean Air, Lufthansa, Qantas, Qatar Airways, Royal Jordanian, Sun Country Airlines, Turkish Airlines, United Airlines, Viva, Volaris'),
    ways: [
      { icon: 'train', title: 'DART Orange Line', text: 'From Terminal A to Las Colinas and downtown Dallas.', time: '50 min to downtown Dallas', cost: 'A few dollars' },
      { icon: 'train', title: 'TEXRail', text: 'From Terminal B to downtown Fort Worth (T&P Station).', time: '50 min to Fort Worth', cost: 'A few dollars' },
      { icon: 'train', title: 'DART Silver Line', text: 'From Terminal B across the northern suburbs to Addison, Richardson and Plano.' },
      { icon: 'car', title: 'Taxi or rideshare', text: 'Both downtowns are 16–20 miles away.', time: '25–40 min' },
    ],
    pickup: [
      { title: 'Rideshare', text: 'On the upper level curb at each terminal; follow the Ride App signs.', tag: 'Uber, Lyft' },
      { title: 'Taxis', text: 'Lower level outside baggage claim at each terminal.' },
      { title: 'Cell phone lots', text: 'Free waiting lots at the north and south ends of the airport, a few minutes from every terminal.', tag: 'Free' },
    ],
    parking: [
      { title: 'Terminal parking', text: 'Garages inside each horseshoe, steps from your gate.' },
      { title: 'Express North and South', text: 'Covered and open lots with a shuttle that stops at your car. From about $10 a day booked in the DFW app.' },
      { title: 'Remote North and South', text: 'The cheapest on-airport choice, with shuttles to every terminal.' },
    ],
    security: [
      'Every terminal has several checkpoints. If one is busy, go through at another terminal and ride Skylink to your gate.',
      'TSA PreCheck lanes are in every terminal; CLEAR at the busiest checkpoints.',
      'You need a REAL ID or a passport at security.',
    ],
    comfort: ['Free wifi across the airport.', 'Skylink trains have big windows over the airfield: a good ride for plane-spotters.'],
    families: [
      'Kids play areas in several terminals, including Terminal D near Gate D8.',
      'Pet relief areas inside security in every terminal.',
      'The airport has its own free-standing emergency room on site.',
    ],
    tips: [
      'Check which terminal you land in and leave from: a tight connection may mean Skylink plus a long walk.',
      'Terminal E has most non-American flights; if you fly another airline home, you may change terminals.',
    ],
    hotels: [
      { name: 'Grand Hyatt DFW', note: 'Inside Terminal D, above the gates' },
      { name: 'Hyatt Regency DFW International Airport', note: 'Next to Terminal C, with a 24-hour shuttle to every terminal' },
    ],
    wifi: 'Free',
    site: { label: 'dfwairport.com', url: 'https://www.dfwairport.com' },
  },
  {
    code: 'DEN',
    photo: { file: 'Denver International Airport (DEN) (52735460613).jpg', path: '1/1e', credit: 'Matt Walter, CC BY' },
    intro:
      "A hub for United, Southwest and Frontier, under a white peaked roof that echoes the Rockies. One big terminal (the Jeppesen Terminal) and three concourses out on the airfield, joined by an underground train.",
    passengers: '82.4 million (2025, a record)',
    toCentre: '37 min by A Line train',
    terminals: [
      { name: 'Concourse A', airlines: 'Alaska, Delta, Frontier, JetBlue and all international airlines', note: 'Walk the bridge or take the train' },
      { name: 'Concourse B', airlines: 'United only' },
      { name: 'Concourse C', airlines: 'Southwest, American and most regional flights' },
    ],
    terminalNote: 'Check in and go through security in the Jeppesen Terminal, then take the train under the airfield to your concourse.',
    airlines: list('Aeroméxico, Air Canada, Alaska Airlines, Allegiant Air, American Airlines, British Airways, Contour Airlines, Copa Airlines, Delta Air Lines, Frontier Airlines, Icelandair, JetBlue, Lufthansa, Southwest Airlines, Sun Country Airlines, Turkish Airlines, United Airlines, Viva, Volaris'),
    seasonal: list('Aer Lingus, Air France, Breeze Airways, Cayman Airways, WestJet'),
    ways: [
      { icon: 'train', title: 'RTD A Line', text: 'From the train station under the Westin hotel to Denver Union Station, about every 15 minutes.', time: '37 min', cost: '$10' },
      { icon: 'bus', title: 'Buses and ski shuttles', text: 'RTD buses go to Boulder and the suburbs; vans and shuttles run to the ski resorts, Fort Collins and Wyoming.' },
      { icon: 'car', title: 'Taxi or rideshare', text: 'Downtown is about 25 miles away on Peña Boulevard and I-70.', time: '30–45 min' },
    ],
    pickup: [
      { title: 'Rideshare', text: 'On Level 5, Island 5, on either side of the terminal (east or west). Wait until you are there before you request.', tag: 'Uber, Lyft' },
      { title: 'Taxis', text: 'Also on Level 5, outside baggage claim.' },
      { title: 'Cell phone lot', text: 'Free waiting lot on Peña Boulevard, about 5 minutes from the terminal.', tag: 'Free' },
    ],
    parking: [
      { title: 'Garages (East and West)', text: 'Attached to the terminal. Park on the side that matches your airline.' },
      { title: 'Economy lots', text: 'Cheaper lots with frequent shuttles to the terminal.' },
      { title: 'Pikes Peak shuttle lot', text: 'The cheapest airport-run lot, farther out with a shuttle.' },
    ],
    security: [
      'All security checkpoints are now on Level 6 of the Jeppesen Terminal, East and West.',
      'TSA PreCheck and CLEAR are at both checkpoints; lines can be long early morning and Sunday afternoon in ski season.',
      'You need a REAL ID or a passport at security.',
    ],
    comfort: [
      'Free wifi across the airport.',
      'The terminal is being rebuilt (the Great Hall project), with work going on until 2027.',
    ],
    families: [
      'Look for the art: the 32-foot Blue Mustang ("Blucifer") by Luis Jiménez on Peña Boulevard, Leo Tanguma\'s big murals, and the talking gargoyle in the terminal.',
      'Pet relief areas are in each concourse.',
      'Ask your airline for wheelchair help; the train and bridges are step-free.',
    ],
    tips: [
      'Denver sits a mile high: drink water, and go easy on the alcohol on day one.',
      'Allow 10 minutes for the train out to Concourse B or C.',
    ],
    hotels: [{ name: 'The Westin Denver International Airport', note: 'Joined to the terminal, right above the A Line train station' }],
    wifi: 'Free',
    site: { label: 'flydenver.com', url: 'https://www.flydenver.com' },
  },
  {
    code: 'ORD',
    photo: { file: 'Chicago OHare International Airport (10712969245).jpg', path: '7/73', credit: 'Archangel12, CC BY' },
    intro:
      'A hub for both United and American, with eight runways (more than any other airport) and more flights than anywhere else in the world in 2025. Terminals 1, 2 and 3 are joined after security; Terminal 5 is a short train ride away.',
    passengers: '84.9 million (2025)',
    toCentre: '45 min by CTA Blue Line',
    terminals: [
      { name: 'Terminal 1', airlines: 'United, Lufthansa, ANA' },
      { name: 'Terminal 2', airlines: 'United Express, Air Canada, JetBlue, some United' },
      { name: 'Terminal 3', airlines: 'American, Alaska, Aer Lingus, British Airways, Iberia, Japan Airlines, some United' },
      { name: 'Terminal 5', airlines: 'Delta, Frontier and most other international airlines', note: 'Customs for all international arrivals' },
    ],
    terminalNote: 'The free Airport Transit System train runs 24 hours between Terminals 1–3, Terminal 5 and the Multi-Modal Facility (rental cars, Metra, Economy parking).',
    airlines: list('Aer Lingus, Aeroméxico, Air Canada, Air France, Air India, Air Serbia, Alaska Airlines, All Nippon Airways, American Airlines, Arajet, Austrian Airlines, Avianca, British Airways, Cathay Pacific, Contour Airlines, Copa Airlines, Delta Air Lines, EgyptAir, Emirates, Ethiopian Airlines, Etihad Airways, EVA Air, Frontier Airlines, Iberia, Icelandair, Japan Airlines, JetBlue, KLM, Korean Air, LOT Polish Airlines, Lufthansa, Philippine Airlines, Porter Airlines, Qatar Airways, Royal Jordanian, SAS, Sun Country Airlines, Swiss, TAP Air Portugal, Turkish Airlines, United Airlines, Viva, Volaris'),
    seasonal: list('Avelo Airlines, Condor, Finnair, ITA Airways, WestJet'),
    ways: [
      { icon: 'train', title: 'CTA Blue Line', text: 'Trains leave from under the Terminal 1–3 parking garage, around the clock, to the Loop.', time: '45 min', cost: '$5' },
      { icon: 'train', title: 'Metra North Central Service', text: 'From the Multi-Modal Facility to Union Station, but only weekday peak trains.' },
      { icon: 'car', title: 'Taxi or rideshare', text: 'The Loop is about 17 miles away on I-90; the Kennedy Expressway is often slow.', time: '30–60 min' },
    ],
    pickup: [
      { title: 'Rideshare', text: 'Upper level: Terminal 2 at the orange poles 2A–2G, Terminal 3 at the green poles 3G–3K. At Terminals 1 and 5, follow the Rideshare signs.', tag: 'Uber, Lyft' },
      { title: 'Taxis', text: 'Lower level outside baggage claim at every terminal.' },
      { title: 'Cell phone lot', text: 'Free waiting lot near the terminals with flight boards.', tag: 'Free' },
    ],
    parking: [
      { title: 'Main garage', text: 'Hourly and daily parking in the middle of Terminals 1–3.' },
      { title: 'Terminal 5 lot', text: 'Next to Terminal 5 for Delta and international flights.' },
      { title: 'Economy lots', text: 'Cheaper lots including one at the Multi-Modal Facility, on the 24-hour train.' },
    ],
    security: [
      'Terminals 1, 2 and 3 are joined after security, so you can clear security at whichever checkpoint is shortest.',
      'TSA PreCheck and CLEAR are at the main checkpoints.',
      'You need a REAL ID or a passport at security.',
    ],
    comfort: [
      'Free wifi across the airport.',
      "Walk the Terminal 1 tunnel between Concourses B and C under its famous neon light show.",
      "Say hello to the Brachiosaurus skeleton from the Field Museum in Terminal 1's B Concourse.",
    ],
    families: ['Pet relief areas inside security in every terminal.', 'Nursing rooms in every terminal.', 'Ask your airline for wheelchair help to the gate.'],
    tips: [
      'Winter storms and summer thunderstorms cause delays: book the first flight of the day if you can.',
      'Changing to or from Terminal 5? Allow extra time for the train and, often, security again.',
    ],
    hotels: [{ name: 'Hilton Chicago O’Hare Airport', note: 'The only hotel on airport grounds, across from Terminal 2 and joined by an underground walkway' }],
    wifi: 'Free',
    site: { label: 'flychicago.com', url: 'https://www.flychicago.com/ohare' },
  },
  {
    code: 'LAX',
    photo: { file: 'LAX, Theme Building, Tower and Virgina America jet (10072280714).jpg', path: '3/35', credit: 'Atomic Taco, CC BY-SA' },
    intro:
      "Southern California's main gateway, with nine terminals around a one-way horseshoe. A big rebuild for the 2028 Olympics is under way, including a people mover due in 2027.",
    passengers: '73.7 million (2025)',
    toCentre: '30–60 min by car',
    terminals: [
      { name: 'Terminal 1', airlines: 'Southwest, Frontier, JetBlue, Sun Country, Viva, Cayman Airways' },
      { name: 'Terminal 2', airlines: 'WestJet, Virgin Atlantic, LATAM' },
      { name: 'Terminal 3', airlines: 'Delta, Aeroméxico' },
      { name: 'Terminal 4', airlines: 'American, British Airways, Japan Airlines, Contour' },
      { name: 'Terminal 5', airlines: 'Closed for rebuilding' },
      { name: 'Terminal 6', airlines: 'Alaska, Hawaiian, Air Canada, Breeze, Porter' },
      { name: 'Terminals 7 and 8', airlines: 'United and United Express' },
      { name: 'Tom Bradley International (B)', airlines: 'Most international airlines, from Air New Zealand to Zipair', note: 'Plus the West Gates' },
    ],
    terminalNote: 'Most terminals are joined after security, but not all: if you change terminals, check the signs before you leave the secure area.',
    airlines: list('Aer Lingus, Aeroméxico, Air Canada, Air China, Air France, Air New Zealand, Air Premia, Air Tahiti Nui, Alaska Airlines, All Nippon Airways, American Airlines, Asiana Airlines, Avianca, Breeze Airways, British Airways, Cathay Pacific, Cayman Airways, China Airlines, China Eastern, China Southern, Contour Airlines, Copa Airlines, Delta Air Lines, EgyptAir, El Al, Emirates, EVA Air, Fiji Airways, Finnair, Flair Airlines, Frontier Airlines, Hawaiian Airlines, Iberia, ITA Airways, Japan Airlines, JetBlue, JSX, KLM, Korean Air, LATAM, LOT Polish Airlines, Lufthansa, Philippine Airlines, Porter Airlines, Qantas, Qatar Airways, Royal Air Maroc, SAS, Saudia, Sichuan Airlines, Singapore Airlines, Southwest Airlines, Starlux, Sun Country Airlines, Swiss, TAP Air Portugal, Turkish Airlines, United Airlines, Virgin Atlantic, Viva, Volaris, WestJet, XiamenAir, Zipair'),
    seasonal: list('Austrian Airlines, Condor, French Bee, Level'),
    ways: [
      { icon: 'bus', title: 'FlyAway bus', text: 'Nonstop buses from the arrivals level of every terminal to Union Station downtown (and Van Nuys).', time: '40–60 min', cost: 'About $10' },
      { icon: 'train', title: 'Metro (K and C lines)', text: 'The free LAX Shuttle (Route M) runs to the new LAX/Metro Transit Center station until the people mover opens.', time: '60+ min downtown', cost: '$1.75' },
      { icon: 'car', title: 'Taxi or rideshare', text: 'Downtown, Santa Monica and Hollywood are all 30–60 minutes depending on traffic.', time: '30–60 min' },
    ],
    pickup: [
      { title: 'LAX-it (taxis and Uber/Lyft)', text: 'Standard taxis and ride apps pick up at the LAX-it lot next to Terminal 1. Walk from Terminals 1, 2 and 7, or take the free green LAX-it shuttle from the arrivals level outside any terminal.', tag: 'Uber, Lyft, taxis' },
      { title: 'At the curb', text: 'Only premium rides (Uber Black, Lyft Lux), limos and private cars pick up at the terminal curbs.' },
      { title: 'Cell phone lot', text: 'Free waiting lot on 96th Street near the terminals.', tag: 'Free' },
    ],
    parking: [
      { title: 'Terminal garages (P1–P7)', text: 'Inside the horseshoe, close to every terminal. Pricey, and getting out can be slow.' },
      { title: 'Economy Parking', text: 'A big structure east of the terminals with a free shuttle. Book ahead online for the best price.' },
    ],
    security: [
      'TSA PreCheck in every terminal and CLEAR in most.',
      'The horseshoe road jams at peak times: leave extra time to get to the curb, not just through security.',
      'You need a REAL ID or a passport at security.',
    ],
    comfort: [
      'Free wifi across the airport.',
      'The 1961 Theme Building, the spider-legged landmark in the middle of the horseshoe, is the best photo at LAX.',
    ],
    families: ['Pet relief areas inside security in every terminal.', 'Nursing rooms and pods in every terminal.', 'Ask your airline for wheelchair help; LAX-it shuttles kneel for wheelchairs.'],
    tips: [
      'Getting picked up? Meet your ride at LAX-it rather than circling the terminals.',
      'The LAX Rental Car Center is reached by shuttle from the arrivals level.',
    ],
    wifi: 'Free',
    site: { label: 'flylax.com', url: 'https://www.flylax.com' },
  },
  {
    code: 'JFK',
    photo: { file: 'JFK Aerial Nov 14 2018.jpg', path: 'b/b9', credit: 'KenzieAbraham, CC BY-SA' },
    intro:
      "New York's main international airport and a hub for JetBlue, Delta and American, in Queens about 16 miles from Midtown. It is in the middle of a huge rebuild: Terminal 6 opened on 3 December 2026 and the New Terminal One follows in 2027.",
    passengers: '62.6 million (2025)',
    toCentre: '45–75 min to Midtown',
    terminals: [
      { name: 'Terminal 1', airlines: 'Lufthansa, Swiss, Austrian, Brussels, Air France, Korean Air, Turkish and others', note: 'Being replaced by the New Terminal One (2027)' },
      { name: 'Terminal 4', airlines: 'Delta, KLM, Virgin Atlantic, Emirates, Etihad, Singapore Airlines, El Al, Air India and others' },
      { name: 'Terminal 5', airlines: 'JetBlue, Cape Air, Sun Country', note: 'TWA Hotel next door' },
      { name: 'Terminal 6 (new)', airlines: 'Aer Lingus, ANA, Cathay Pacific (since 15 Dec 2026), Condor, Ethiopian, Icelandair', note: 'Opened 3 Dec 2026; Avianca and TAP early 2027' },
      { name: 'Terminal 8', airlines: 'American, British Airways, Qatar, Japan Airlines, Qantas, Iberia and other oneworld airlines' },
    ],
    terminalNote: 'Terminal 7 closed on 3 December 2026, and more airlines move to Terminal 6 in 2027 (Lufthansa group in spring). Always check your terminal the day before.',
    airlines: list('Aer Lingus, Aeroméxico, Air China, Air Europa, Air France, Air India, Air New Zealand, Air Serbia, Alaska Airlines, All Nippon Airways, American Airlines, Asiana Airlines, Austrian Airlines, Avianca, Azores Airlines, British Airways, Brussels Airlines, Cape Air, Caribbean Airlines, Cathay Pacific, Cayman Airways, China Airlines, China Eastern, China Southern, Condor, Copa Airlines, Delta Air Lines, EgyptAir, El Al, Emirates, Ethiopian Airlines, Etihad Airways, EVA Air, Finnair, Frontier Airlines, Gol, Gulf Air, Hawaiian Airlines, Iberia, Icelandair, ITA Airways, Japan Airlines, JetBlue, Kenya Airways, KLM, Korean Air, Kuwait Airways, LATAM, Level, LOT Polish Airlines, Lufthansa, Neos, Philippine Airlines, Qantas, Qatar Airways, Royal Air Maroc, Royal Jordanian, Saudia, SAS, Singapore Airlines, Sun Country Airlines, Swiss, TAP Air Portugal, Turkish Airlines, Uzbekistan Airways, Virgin Atlantic, Viva, WestJet, XiamenAir'),
    ways: [
      { icon: 'train', title: 'AirTrain + LIRR', text: 'AirTrain to Jamaica, then the Long Island Rail Road to Penn Station or Grand Central.', time: '45–50 min', cost: 'AirTrain ~$8.50 + LIRR' },
      { icon: 'train', title: 'AirTrain + subway', text: 'AirTrain to Jamaica (E, J, Z trains) or Howard Beach (A train). Cheapest way into Manhattan.', time: '60–75 min', cost: 'AirTrain ~$8.50 + $2.90' },
      { icon: 'car', title: 'Taxi', text: 'Yellow cabs charge a flat $70 to Manhattan, plus tolls, tip and a few dollars of surcharges.', time: '45–75 min', cost: '$70 + extras' },
    ],
    pickup: [
      { title: 'Taxis', text: 'Use the official taxi stand outside arrivals at your terminal. Ignore anyone offering rides inside.' },
      { title: 'Rideshare', text: 'Each terminal has a marked ride app pick-up area; follow the signs from baggage claim.', tag: 'Uber, Lyft' },
      { title: 'Cell phone lot', text: 'Free waiting lot near the airport entrance with flight boards.', tag: 'Free' },
    ],
    parking: [
      { title: 'Terminal lots and garages', text: 'Next to each terminal. Expensive, and roads around them change often during the rebuild.' },
      { title: 'Long Term parking', text: 'Cheaper, on the AirTrain line.' },
    ],
    security: [
      'TSA PreCheck in every terminal and CLEAR in most.',
      'Terminals are NOT joined after security: changing terminals means AirTrain and security again.',
      'You need a REAL ID or a passport at security.',
    ],
    comfort: ['Free wifi across the airport.', 'Port Authority welcome centres in each arrivals hall help with transport.'],
    families: ['Pet relief areas inside security in most terminals.', 'Nursing rooms and pods in every terminal.', 'Ask your airline for wheelchair help when you book.'],
    tips: [
      'Construction means roads and pick-up spots move often: the AirTrain avoids most of it.',
      'Have a drink at the TWA Hotel, Eero Saarinen\'s 1962 terminal turned hotel, with a 1958 Lockheed Constellation cocktail bar outside.',
    ],
    hotels: [{ name: 'TWA Hotel', note: 'In the restored TWA Flight Center, joined to Terminal 5' }],
    wifi: 'Free',
    site: { label: 'jfkairport.com', url: 'https://www.jfkairport.com' },
  },
  {
    code: 'LAS',
    photo: { file: 'Harry Reid International Airport, 2025 - 01.jpg', path: '7/79', credit: 'Another Believer, CC BY-SA' },
    intro:
      "Las Vegas's airport, a few minutes south of the Strip, with slot machines at the gates. Southwest is by far the biggest airline here.",
    passengers: '55 million (2025)',
    toCentre: '10–15 min to the Strip',
    terminals: [
      { name: 'Terminal 1 (A, B, C, D gates)', airlines: 'Southwest, American, Delta, Allegiant, Sun Country' },
      { name: 'Terminal 3 (D and E gates)', airlines: 'Alaska, United, JetBlue, Frontier, Hawaiian, Breeze, Avelo and all international airlines' },
    ],
    terminalNote: 'Trams link Terminal 1 to the C and D gates and Terminal 3 to the D gates. Shuttles run between the terminals outside security.',
    airlines: list('Aer Lingus, Aeroméxico, Air Canada, Alaska Airlines, Allegiant Air, American Airlines, Avelo Airlines, Breeze Airways, British Airways, Contour Airlines, Copa Airlines, Delta Air Lines, Discover Airlines, Edelweiss, Frontier Airlines, Hawaiian Airlines, JetBlue, JSX, KLM, Korean Air, Porter Airlines, Southwest Airlines, Sun Country Airlines, United Airlines, Virgin Atlantic, Viva, Volaris, WestJet'),
    seasonal: list('Air France, Condor, Flair Airlines, Qantas'),
    ways: [
      { icon: 'car', title: 'Taxi or rideshare', text: 'The quickest way to your hotel: the Strip is 10–15 minutes away. Taxis use set zones and rates.', time: '10–15 min' },
      { icon: 'bus', title: 'RTC buses', text: 'Buses leave from Level Zero at both terminals, towards the Strip and downtown.', time: '30–60 min', cost: '$2 for 2 hours' },
      { icon: 'shuttle', title: 'Shared shuttles', text: 'Shared vans to Strip hotels leave from outside baggage claim.' },
    ],
    pickup: [
      { title: 'Rideshare, Terminal 1', text: 'Level 2 of the parking garage. From baggage claim take the elevator near Door 2 to Level 2, cross the bridge and turn right.', tag: 'Uber, Lyft' },
      { title: 'Rideshare, Terminal 3', text: 'Valet Level of the garage. Take the elevator near Doors 52, 54 or 56 to Level 1, cross the bridge, then go down to the Valet Level.' },
      { title: 'Taxis', text: 'Outside baggage claim at both terminals; lines move fast.' },
    ],
    parking: [
      { title: 'Terminal garages', text: 'Garages at Terminal 1 and Terminal 3, a short walk across the bridges.' },
      { title: 'Economy lot', text: 'Cheaper, with shuttles to both terminals.' },
    ],
    security: [
      'TSA PreCheck and CLEAR at both terminals; lines peak on Sunday and Monday mornings after big weekends.',
      'You need a REAL ID or a passport at security.',
    ],
    comfort: ['Free wifi across the airport.', 'Slot machines at the gates and in baggage claim: Nevada law allows them in the terminal.'],
    families: [
      'The Howard W. Cannon Aviation Museum has displays in Terminal 1 and the D gates.',
      'Pet relief areas inside security in both terminals.',
      'Ask your airline for wheelchair help to the gate.',
    ],
    tips: [
      'The Rental Car Center is 3 miles away; free blue-and-white shuttles leave from outside baggage claim.',
      'Check which terminal your airline uses before you ask the driver: they are far apart by road.',
    ],
    wifi: 'Free',
    site: { label: 'harryreidairport.com', url: 'https://www.harryreidairport.com' },
  },
  {
    code: 'MCO',
    photo: { file: 'Orlando International Airport terminal from arriving airplane.jpg', path: '3/33', credit: 'Dough4872, public domain' },
    intro:
      "Florida's busiest airport and the gateway to Walt Disney World, Universal and the Space Coast. The main terminal has a hotel inside it, and Terminal C (2022) has a Brightline train station.",
    passengers: '57.7 million (2025)',
    toCentre: '25–30 min to the theme parks',
    terminals: [
      { name: 'Terminal A (gates 1–59)', airlines: 'Southwest, Frontier, Avelo' },
      { name: 'Terminal B (gates 70–129)', airlines: 'American, Delta, United, Alaska, Allegiant, Breeze, Sun Country, Air Canada, WestJet, Volaris and other airlines' },
      { name: 'Terminal C (gates 230–254)', airlines: 'JetBlue and most international airlines', note: 'Brightline station' },
    ],
    terminalNote: 'Terminals A and B share one building; the Terminal Link train joins them to Terminal C.',
    airlines: list('Aer Lingus, Aeroméxico, Air Canada, Air France, Alaska Airlines, Allegiant Air, American Airlines, Avelo Airlines, Avianca, Azul, Bahamasair, Breeze Airways, British Airways, Caribbean Airlines, Copa Airlines, Delta Air Lines, Discover Airlines, Emirates, Frontier Airlines, Gol, Iberia, Icelandair, JetBlue, LATAM, Porter Airlines, Southwest Airlines, Sun Country Airlines, TAP Air Portugal, United Airlines, Virgin Atlantic, Viva, Volaris, WestJet'),
    seasonal: list('Flair Airlines'),
    ways: [
      { icon: 'train', title: 'Brightline', text: 'Fast trains from Terminal C to West Palm Beach, Fort Lauderdale and Miami.', time: '3.5 hours to Miami' },
      { icon: 'shuttle', title: 'Theme park shuttles', text: 'Shared and private shuttles (such as Mears Connect) run to Disney, Universal and International Drive hotels from the ground transportation level.' },
      { icon: 'bus', title: 'LYNX buses', text: 'Local buses to downtown Orlando and International Drive; slow but cheap.', cost: '$2' },
      { icon: 'car', title: 'Taxi or rideshare', text: 'Disney is about 20 miles away, Universal and I-Drive about 15. Toll roads (SR 528, SR 417) are quickest.', time: '20–35 min' },
    ],
    pickup: [
      { title: 'Rideshare', text: 'Follow the Ride App signs from baggage claim to the pick-up curb at each end of the terminal.', tag: 'Uber, Lyft' },
      { title: 'Taxis and shuttles', text: 'On the ground transportation level outside baggage claim.' },
      { title: 'Cell phone lot', text: 'Free waiting lot near the airport entrance.', tag: 'Free' },
    ],
    parking: [
      { title: 'Terminal garages', text: 'Garages for Terminals A/B and for Terminal C. They take E-PASS and SunPass.' },
      { title: 'Economy lots', text: 'Cheaper North and South lots with shuttles.' },
    ],
    security: [
      'Security is at the gate areas, not in the main hall: go to the checkpoint for your gate numbers.',
      'TSA PreCheck and CLEAR at the main checkpoints. Families with strollers and theme-park crowds make lines slow at weekends and school holidays.',
      'You need a REAL ID or a passport at security.',
    ],
    comfort: ['Free wifi across the airport.', 'The main terminal has an open-air atrium, palm trees and a chapel behind the Gates 1–59 checkpoint.'],
    families: [
      'Theme park shops (Disney, Universal, SeaWorld) inside the terminal if you forgot a souvenir.',
      'Pet relief areas and nursing rooms in every terminal.',
      'Ask your airline for wheelchair help when you book.',
    ],
    tips: [
      'Spirit Airlines stopped flying in May 2026; old bookings will not work.',
      'Rental car counters are on the ground level of Terminals A/B and in Terminal C, so no shuttle is needed.',
    ],
    hotels: [{ name: 'Hyatt Regency Orlando International Airport', note: 'Inside the main terminal, above the A and B check-in halls' }],
    wifi: 'Free',
    site: { label: 'flymco.com', url: 'https://flymco.com' },
  },
  {
    code: 'CLT',
    photo: { file: 'Charlotte Douglas Airport December 2022.jpg', path: 'd/de', credit: 'SunDawn, CC BY-SA' },
    intro:
      "American Airlines' second-biggest hub, where most passengers are changing planes. The rocking chairs in the atrium are its trademark, and a big terminal expansion is wrapping up.",
    passengers: '53.6 million (2025)',
    toCentre: '15 min to Uptown',
    terminals: [
      { name: 'Concourse A', airlines: 'American, plus United, Southwest, Delta, Frontier, Sun Country and Air Canada in A North' },
      { name: 'Concourses B and C', airlines: 'American' },
      { name: 'Concourse D', airlines: 'International: American, Lufthansa, Volaris' },
      { name: 'Concourse E', airlines: 'American Eagle regional flights, Contour (E1–E3)' },
    ],
    terminalNote: 'All five concourses meet at the central atrium after security, so connections are on foot.',
    airlines: list('Air Canada, American Airlines, Contour Airlines, Delta Air Lines, Etihad Airways, Frontier Airlines, JetBlue, Lufthansa, Southwest Airlines, United Airlines, Volaris'),
    seasonal: ['Sun Country Airlines'],
    ways: [
      { icon: 'bus', title: 'CATS Sprinter (route 5)', text: 'Buses from the terminal to Uptown and the Charlotte Transportation Center.', time: '20–25 min', cost: '$2.20' },
      { icon: 'car', title: 'Taxi or rideshare', text: 'Uptown is about 7 miles away.', time: '15–20 min' },
    ],
    pickup: [
      { title: 'Rideshare', text: 'Follow the Ride App signs from baggage claim to the pick-up zone.', tag: 'Uber, Lyft' },
      { title: 'Taxis', text: 'Outside baggage claim on the lower level.' },
      { title: 'Cell phone lot', text: 'Free waiting lot near the airport entrance.', tag: 'Free' },
    ],
    parking: [
      { title: 'Hourly Deck', text: 'Right across from the terminal. Rental car counters are on its lower levels, so you can walk to your car.' },
      { title: 'Daily decks and Long Term lots', text: 'Cheaper, with shuttles to the terminal.' },
    ],
    security: [
      'The terminal expansion merges the old checkpoints into three bigger ones; follow the signs for the shortest line.',
      'TSA PreCheck and CLEAR at the main checkpoints.',
      'You need a REAL ID or a passport at security.',
    ],
    comfort: ['Free wifi across the airport.', 'Grab a white rocking chair in the atrium and watch the planes.'],
    families: [
      'The Overlook, a free viewing area by the runways, has food trucks, a playground and a restored F-4 Phantom.',
      'The Sullenberger Aviation Museum next to the airport has the "Miracle on the Hudson" plane.',
      'Pet relief areas and nursing rooms inside security.',
    ],
    tips: ['Connections here are often tight but walkable: allow 15 minutes from the far end of E to D.'],
    wifi: 'Free',
    site: { label: 'cltairport.com', url: 'https://www.cltairport.com' },
  },
  {
    code: 'MIA',
    photo: { file: 'Aerial view of Miami International Airport in 2026.jpg', path: 'a/ad', credit: 'Quintin Soloviev, CC BY' },
    intro:
      "American Airlines' gateway to Latin America and the Caribbean, and the busiest US airport for international flights. One long horseshoe terminal with six concourses.",
    passengers: '55.3 million (2025)',
    toCentre: '15 min by Metrorail',
    terminals: [
      { name: 'North Terminal (Concourse D)', airlines: 'American', note: 'Skytrain inside security' },
      { name: 'Central Terminal (E, F, G)', airlines: 'E: American partners and some Latin American airlines; F and G: other US and Canadian airlines' },
      { name: 'South Terminal (H, J)', airlines: 'Delta and most non-oneworld international airlines' },
    ],
    terminalNote: 'Concourse G is the only one with no customs gates, so international arrivals never use it.',
    airlines: list('Aeroméxico, Air Canada, Air Europa, Air France, Alaska Airlines, American Airlines, Arajet, Avianca, Bahamasair, British Airways, Caribbean Airlines, Cayman Airways, Condor, Copa Airlines, Delta Air Lines, El Al, Emirates, French Bee, Frontier Airlines, Gol, Iberia, ITA Airways, KLM, LATAM, Level, LOT Polish Airlines, Lufthansa, Qatar Airways, Royal Air Maroc, Southwest Airlines, Swiss, TAP Air Portugal, Turkish Airlines, United Airlines, Virgin Atlantic, Viva, Volaris'),
    seasonal: list('Aer Lingus, Finnair, Icelandair, Porter Airlines, SAS, Sun Country Airlines'),
    ways: [
      { icon: 'train', title: 'MIA Mover + Metrorail', text: 'The free MIA Mover runs to the Miami Intermodal Center, where the Orange Line goes to downtown.', time: '15 min downtown', cost: '$2.25' },
      { icon: 'bus', title: 'Airport Flyer to Miami Beach', text: 'Express bus from the Intermodal Center over the causeway to South Beach.', time: '40–60 min', cost: '$2.25' },
      { icon: 'train', title: 'Tri-Rail', text: 'Commuter trains from the Intermodal Center to Fort Lauderdale and West Palm Beach.' },
      { icon: 'car', title: 'Taxi or rideshare', text: 'Downtown is 8 miles away; Miami Beach is about 25 minutes. Taxis have flat fares to the beach zones.', time: '15–30 min' },
    ],
    pickup: [
      { title: 'Rideshare', text: 'On the arrivals level (1): exit, cross to the middle median and look for the Ride App signs.', tag: 'Uber, Lyft' },
      { title: 'Taxis', text: 'Outside arrivals at every concourse.' },
    ],
    parking: [
      { title: 'Dolphin and Flamingo garages', text: 'Garages in the middle of the horseshoe.' },
      { title: 'Park and ride', text: 'Cheaper lots farther out with shuttles.' },
    ],
    security: ['TSA PreCheck and CLEAR at the main checkpoints.', 'You need a REAL ID or a passport at security.'],
    comfort: ['Free wifi across the airport.', 'Cuban coffee (cafecito) stands everywhere: the best cheap pick-me-up in any US airport.'],
    families: ['Pet relief areas and nursing rooms in every concourse.', 'Ask your airline for wheelchair help when you book.'],
    tips: [
      'The Rental Car Center is at the Intermodal Center, one stop on the MIA Mover.',
      'Allow plenty of time at customs: MIA is one of the busiest entry points in the US.',
    ],
    hotels: [{ name: 'Miami International Airport Hotel', note: 'Inside the terminal at Concourse E' }],
    wifi: 'Free',
    site: { label: 'miami-airport.com', url: 'https://www.miami-airport.com' },
  },
  {
    code: 'SEA',
    photo: { file: 'SeaTacMtRainier.jpg', path: '2/25', credit: 'Bernstea, CC BY-SA' },
    intro:
      "Alaska Airlines' home and a growing Delta hub, with Mount Rainier on the horizon on clear days. Concourses A–D are in the main building; the North and South satellites are a short train ride away.",
    passengers: '52.7 million (2025, a record)',
    toCentre: '40 min by light rail',
    terminals: [
      { name: 'Concourse A', airlines: 'Delta and other airlines', note: 'International Arrivals Facility next door' },
      { name: 'Concourse B', airlines: 'Delta, United, Southwest' },
      { name: 'Concourses C and D', airlines: 'Alaska (C); Alaska, American and other US airlines (D)' },
      { name: 'North Satellite', airlines: 'Alaska' },
      { name: 'South Satellite', airlines: 'Most international flights' },
    ],
    terminalNote: 'The SEA Underground train links the main terminal to both satellites inside security.',
    airlines: list('Aeroméxico, Air Canada, Air France, Alaska Airlines, All Nippon Airways, American Airlines, Asiana Airlines, British Airways, Cathay Pacific, China Airlines, Condor, Delta Air Lines, Emirates, EVA Air, Frontier Airlines, Hainan Airlines, Hawaiian Airlines, Icelandair, Japan Airlines, Korean Air, Lufthansa, Philippine Airlines, Qatar Airways, Singapore Airlines, Southwest Airlines, Starlux, Sun Country Airlines, Turkish Airlines, United Airlines, Virgin Atlantic, Volaris, WestJet'),
    seasonal: list('Aer Lingus, Finnair, JetBlue, SAS'),
    ways: [
      { icon: 'train', title: 'Link light rail (1 Line)', text: 'From SeaTac/Airport station (a walk across the garage) to downtown Seattle and the University of Washington.', time: '40 min', cost: '$3' },
      { icon: 'bus', title: 'Buses', text: 'RapidRide A Line and Sound Transit buses to Burien, Renton, Bellevue and Tacoma.' },
      { icon: 'car', title: 'Taxi or rideshare', text: 'Downtown is 14 miles north on I-5.', time: '25–45 min' },
    ],
    pickup: [
      { title: 'Rideshare', text: 'On the third floor of the parking garage: cross the skybridges from baggage claim and follow the Ride App signs.', tag: 'Uber, Lyft' },
      { title: 'Taxis', text: 'Also on the third floor of the garage.' },
      { title: 'Cell phone lot', text: 'Free waiting lot just north of the airport.', tag: 'Free' },
    ],
    parking: [
      { title: 'SEA parking garage', text: 'One big garage right across from the terminal; book online for lower rates.' },
      { title: 'Nearby private lots', text: 'Many cheaper lots along International Boulevard run free shuttles.' },
    ],
    security: [
      'Six checkpoints along the terminal, all with CLEAR and two with TSA PreCheck.',
      'Book a free security time slot ahead with **SEA Spot Saver** to skip most of the line.',
      'You need a REAL ID or a passport at security.',
    ],
    comfort: ['Free wifi across the airport.', 'The Central Terminal has big windows over the airfield and local food and shops.'],
    families: ['Pet relief areas inside security.', 'Nursing rooms in every concourse.', 'Ask your airline for wheelchair help when you book.'],
    tips: [
      'The Rental Car Facility is 5 minutes away by shuttle from the garage.',
      'Sit on the left side flying south for a view of Mount Rainier.',
    ],
    wifi: 'Free',
    site: { label: 'portseattle.org/sea-tac', url: 'https://www.portseattle.org/sea-tac' },
  },
  {
    code: 'SFO',
    photo: { file: 'SFO - San Francisco International Airport - panoramio.jpg', path: '5/57', credit: 'Bohao Zhao, CC BY' },
    intro:
      "United's hub across the Pacific, on the bay 13 miles south of downtown. Four terminals sit around a loop joined by the free AirTrain, and the airport has its own museum.",
    passengers: '54.5 million (2025)',
    toCentre: '30 min by BART',
    terminals: [
      { name: 'Harvey Milk Terminal 1', airlines: 'Alaska, American, Delta, JetBlue, Frontier, Hawaiian, Sun Country, Porter, Aer Lingus' },
      { name: 'Terminal 2', airlines: 'Southwest, Air Canada, Breeze, WestJet, some United' },
      { name: 'Terminal 3', airlines: 'United domestic' },
      { name: 'International (A and G)', airlines: 'G: United international and Star Alliance; A: most other international airlines' },
    ],
    terminalNote: 'All terminals are joined after security, so you can walk between them.',
    airlines: list('Aer Lingus, Aeroméxico, Air Canada, Air China, Air France, Air India, Air New Zealand, Air Premia, Alaska Airlines, All Nippon Airways, American Airlines, Asiana Airlines, Avianca, Breeze Airways, British Airways, Cathay Pacific, China Airlines, China Eastern, China Southern, Copa Airlines, Delta Air Lines, El Al, Emirates, EVA Air, Fiji Airways, Flair Airlines, French Bee, Frontier Airlines, Hawaiian Airlines, ITA Airways, Japan Airlines, JetBlue, KLM, Korean Air, Lufthansa, Philippine Airlines, Porter Airlines, Qantas, Qatar Airways, SAS, Singapore Airlines, Southwest Airlines, Starlux, Sun Country Airlines, Swiss, TAP Air Portugal, Turkish Airlines, United Airlines, Vietnam Airlines, Virgin Atlantic, WestJet, Zipair'),
    seasonal: list('Condor, Iberia, Level, LOT Polish Airlines'),
    ways: [
      { icon: 'train', title: 'BART', text: 'The station is at the International Terminal; trains run to downtown San Francisco and the East Bay.', time: '30 min downtown', cost: 'About $10' },
      { icon: 'train', title: 'Caltrain', text: 'Take BART one stop to Millbrae for Caltrain down the Peninsula to Palo Alto and San José.' },
      { icon: 'car', title: 'Taxi or rideshare', text: 'Downtown is about 13 miles north on US-101.', time: '20–40 min' },
    ],
    pickup: [
      { title: 'Rideshare (domestic)', text: 'On Level 5 of the domestic parking garage: Zone B for Terminal 1, D for Terminal 2, E for Terminal 3.', tag: 'Uber, Lyft' },
      { title: 'Rideshare (international)', text: 'On Level 3, the departures level, of the International Terminal.' },
      { title: 'Taxis', text: 'Outside arrivals on the lower level of every terminal.' },
    ],
    parking: [
      { title: 'Domestic and International garages', text: 'Next to the terminals.' },
      { title: 'Long-term parking', text: 'Cheaper, on the AirTrain line.' },
    ],
    security: ['TSA PreCheck and CLEAR in every terminal.', 'You need a REAL ID or a passport at security.'],
    comfort: [
      'Free wifi across the airport.',
      'SFO Museum exhibits are all over the terminals, and the Aviation Museum and Library is in the International Terminal.',
      'Yoga rooms in Terminals 2 and 3 for a quiet stretch.',
    ],
    families: [
      'The Wag Brigade: therapy dogs (and a pig) walk the terminals to calm nervous flyers.',
      'Pet relief areas and nursing rooms in every terminal.',
      'Ask your airline for wheelchair help when you book.',
    ],
    tips: ['The AirTrain is free and runs to the Rental Car Center, the garages, BART and the Grand Hyatt.', 'Fog delays are common on summer mornings.'],
    hotels: [{ name: 'Grand Hyatt at SFO', note: 'On the airport, with its own free AirTrain stop' }],
    wifi: 'Free',
    site: { label: 'flysfo.com', url: 'https://www.flysfo.com' },
  },
  {
    code: 'EWR',
    photo: { file: 'Newark Airport 2026.jpg', path: 'd/d2', credit: 'Antony-22, CC BY-SA' },
    intro:
      "United's East Coast hub, in New Jersey about 16 miles from Manhattan. The new Terminal A (2023) won a five-star rating from Skytrax; Terminal B is being renovated.",
    passengers: '47 million (2025)',
    toCentre: '30 min to Penn Station by train',
    terminals: [
      { name: 'Terminal A', airlines: 'Air Canada, American, Delta, JetBlue, some United', note: 'Opened 2023' },
      { name: 'Terminal B', airlines: 'Alaska, Allegiant, Frontier, Sun Country and most international airlines', note: 'Renovation 2026–2029' },
      { name: 'Terminal C', airlines: 'United' },
    ],
    terminalNote: 'The terminals are not joined after security: AirTrain Newark links them outside.',
    airlines: list('Aer Lingus, Aeroméxico, Air Canada, Air France, Air India, Air Premia, Alaska Airlines, Allegiant Air, American Airlines, Arajet, Austrian Airlines, Breeze Airways, British Airways, Delta Air Lines, EgyptAir, El Al, Emirates, Ethiopian Airlines, French Bee, Frontier Airlines, Icelandair, JetBlue, Korean Air, La Compagnie, LOT Polish Airlines, Lufthansa, Porter Airlines, SAS, Singapore Airlines, Sun Country Airlines, Swiss, TAP Air Portugal, Turkish Airlines, United Airlines, Volaris'),
    seasonal: ['Iberia'],
    ways: [
      { icon: 'train', title: 'AirTrain + NJ Transit or Amtrak', text: 'AirTrain to Newark Airport station, then NJ Transit to New York Penn Station (Amtrak also stops).', time: '30–40 min', cost: 'About $16' },
      { icon: 'bus', title: 'Express buses', text: 'Buses to Port Authority Bus Terminal and Grand Central.', time: '45–75 min' },
      { icon: 'car', title: 'Taxi or rideshare', text: 'Midtown is 16 miles away through the Lincoln or Holland tunnel; tolls are extra.', time: '40–75 min' },
    ],
    pickup: [
      { title: 'Rideshare', text: 'Follow the Ride App signs from baggage claim to the pick-up area for your terminal.', tag: 'Uber, Lyft' },
      { title: 'Taxis', text: 'Use the official taxi stand outside arrivals.' },
      { title: 'Cell phone lot', text: 'Free waiting lot near the airport entrance.', tag: 'Free' },
    ],
    parking: [
      { title: 'Terminal garages', text: 'Next to each terminal; Terminal A has the biggest solar roof of any US airport garage.' },
      { title: 'Economy lots', text: 'Cheaper, on the AirTrain.' },
    ],
    security: ['TSA PreCheck and CLEAR in every terminal.', 'You need a REAL ID or a passport at security.'],
    comfort: ['Free wifi across the airport.', 'Terminal A has local New York and New Jersey food and lots of seating with power.'],
    families: ['Pet relief areas and nursing rooms in every terminal.', 'Ask your airline for wheelchair help when you book.'],
    tips: [
      'AirTrain Newark is old and sometimes breaks down: leave extra time, and check for replacement buses.',
      'Changing terminals means going through security again.',
    ],
    hotels: [{ name: 'Newark Liberty International Airport Marriott', note: 'On airport grounds, with a free shuttle to the terminals' }],
    wifi: 'Free',
    site: { label: 'newarkairport.com', url: 'https://www.newarkairport.com' },
  },
  {
    code: 'PHX',
    photo: { file: 'Phoenix Sky Harbor International Airport 3 2024-06-27.jpg', path: 'e/ea', credit: 'Fastily, CC BY-SA' },
    intro:
      "A big hub for American and Southwest, just 3 miles from downtown Phoenix. The free PHX Sky Train links the terminals, parking, rental cars and light rail.",
    passengers: '51.6 million (2025)',
    toCentre: '10 min by car',
    terminals: [
      { name: 'Terminal 3', airlines: 'Alaska, Delta, Frontier, United and most smaller US airlines' },
      { name: 'Terminal 4', airlines: 'American, Southwest and most international flights' },
    ],
    terminalNote: 'Terminal 2 has closed. The free PHX Sky Train links Terminals 3 and 4 outside security.',
    airlines: list('Aeroméxico, Air Canada, Air France, Alaska Airlines, Allegiant Air, American Airlines, Breeze Airways, British Airways, China Airlines, Contour Airlines, Delta Air Lines, Frontier Airlines, Hawaiian Airlines, JetBlue, Porter Airlines, Southwest Airlines, Starlux, Sun Country Airlines, United Airlines, Volaris, WestJet'),
    ways: [
      { icon: 'train', title: 'Sky Train + Valley Metro Rail', text: 'Ride the free PHX Sky Train to the 44th Street/Washington station, then light rail to downtown Phoenix and Tempe.', time: '25 min downtown', cost: '$2' },
      { icon: 'car', title: 'Taxi or rideshare', text: 'Downtown is 3 miles away; Scottsdale about 20 minutes.', time: '10–25 min' },
    ],
    pickup: [
      { title: 'Rideshare', text: 'Follow the Ride App signs from baggage claim to the pick-up zone at your terminal.', tag: 'Uber, Lyft' },
      { title: 'Taxis', text: 'Outside baggage claim at both terminals.' },
      { title: 'Cell phone lot', text: 'Free waiting lot close to the terminals.', tag: 'Free' },
    ],
    parking: [
      { title: 'Terminal garages', text: 'Garages at Terminals 3 and 4.' },
      { title: 'East Economy', text: 'Cheaper, with its own Sky Train stop.' },
    ],
    security: ['TSA PreCheck and CLEAR at both terminals.', 'You need a REAL ID or a passport at security.'],
    comfort: ['Free wifi across the airport.', 'The Wall Street Journal has ranked Sky Harbor the best big airport in the US (2019 and 2023).'],
    families: ['Pet relief areas and nursing rooms in both terminals.', 'Ask your airline for wheelchair help when you book.'],
    tips: ['The Rental Car Center is on the Sky Train, a few minutes from either terminal.', 'Summer afternoons top 110°F: book morning flights in July and August.'],
    wifi: 'Free',
    site: { label: 'skyharbor.com', url: 'https://www.skyharbor.com' },
  },
  {
    code: 'IAH',
    photo: { file: 'Bush airport.jpg', path: '5/52', credit: 'Hequals2henry, CC0' },
    intro:
      "United's hub for Latin America, about 23 miles north of downtown Houston. Five terminals are joined inside security by the Skyway train, and more than 130 artworks hang around the airport.",
    passengers: '48.1 million (2025)',
    toCentre: '30–45 min by car',
    terminals: [
      { name: 'Terminal A', airlines: 'Most non-United US airlines (Alaska, American, Delta, Frontier, JetBlue)' },
      { name: 'Terminal B', airlines: 'United Express and some United flights', note: 'New North concourse (22 gates, big United Club) opened October 2026' },
      { name: 'Terminal C', airlines: 'United' },
      { name: 'Terminal D', airlines: 'International airlines other than United', note: 'Being rebuilt as the new international terminal' },
      { name: 'Terminal E', airlines: 'United, including international flights', note: 'All international check-in since March 2026' },
    ],
    terminalNote: 'The Skyway train links all terminals inside security; the landside Subway train links them and the Marriott outside security.',
    airlines: list('Aeroméxico, Air Canada, Air France, Air New Zealand, Alaska Airlines, All Nippon Airways, American Airlines, Avelo Airlines, Avianca, British Airways, Delta Air Lines, Emirates, EVA Air, Frontier Airlines, ITA Airways, JetBlue, KLM, Lufthansa, Qatar Airways, Turkish Airlines, United Airlines, Viva, Volaris, WestJet, Zipair'),
    ways: [
      { icon: 'bus', title: 'METRO 500 (IAH Downtown Direct)', text: 'Express bus from Terminal E to downtown Houston, about every 30 minutes.', time: '40 min', cost: '$4.50' },
      { icon: 'bus', title: 'METRO 102', text: 'Slower local bus to downtown.', cost: '$1.25' },
      { icon: 'car', title: 'Taxi or rideshare', text: 'Downtown is 23 miles south via I-69, I-45 or the Hardy Toll Road.', time: '30–45 min' },
    ],
    pickup: [
      { title: 'Rideshare', text: 'Follow the Ride App signs from baggage claim to the pick-up zone at your terminal.', tag: 'Uber, Lyft' },
      { title: 'Taxis', text: 'Outside baggage claim at every terminal.' },
      { title: 'Cell phone lot', text: 'Free waiting lot near the airport entrance.', tag: 'Free' },
    ],
    parking: [
      { title: 'Terminal garages', text: 'Garages beside the terminals.' },
      { title: 'Economy and Ecopark lots', text: 'Cheaper, with shuttles.' },
    ],
    security: ['TSA PreCheck and CLEAR at the main checkpoints.', 'You need a REAL ID or a passport at security.'],
    comfort: ['Free wifi across the airport.', 'Look out for the Dale Chihuly glass sculpture among more than 130 artworks.', 'Minute Suites (private rooms for a nap) in Terminal C North.'],
    families: ['Pet relief areas and nursing rooms in every terminal.', 'Ask your airline for wheelchair help when you book.'],
    tips: ['Spirit Airlines stopped flying in May 2026.', 'Houston has a second airport, Hobby (HOU), closer to downtown and mostly Southwest.'],
    hotels: [{ name: 'Houston Airport Marriott at George Bush Intercontinental', note: 'In the middle of the airport, on the free Subway train' }],
    wifi: 'Free',
    site: { label: 'fly2houston.com', url: 'https://www.fly2houston.com/iah' },
  },
  {
    code: 'BOS',
    photo: { file: 'Logan Airport aerial view.jpg', path: '1/16', credit: 'David Wilson, CC BY' },
    intro:
      "Boston's airport, right across the harbour from downtown, and JetBlue's biggest base in New England. Few big airports are this close to the city: you can even get there by boat.",
    passengers: '43.2 million (2025)',
    toCentre: '15–25 min by T',
    terminals: [
      { name: 'Terminal A', airlines: 'Delta' },
      { name: 'Terminal B', airlines: 'American, Alaska, Southwest, United, Air Canada' },
      { name: 'Terminal C', airlines: 'JetBlue, Aer Lingus, Cape Air; TAP departures' },
      { name: 'Terminal E', airlines: 'Most international airlines', note: 'Customs for most international arrivals' },
    ],
    airlines: list('Aer Lingus, Aeroméxico, Air Canada, Air France, Alaska Airlines, Allegiant Air, American Airlines, Arajet, Austrian Airlines, Avianca, Azores Airlines, British Airways, Cape Air, Cathay Pacific, Copa Airlines, Delta Air Lines, El Al, Emirates, Etihad Airways, Frontier Airlines, Hainan Airlines, Iberia, Icelandair, ITA Airways, Japan Airlines, JetBlue, KLM, Korean Air, LATAM, Level, Lufthansa, Porter Airlines, Qatar Airways, SAS, Southwest Airlines, Sun Country Airlines, Swiss, TAP Air Portugal, Turkish Airlines, United Airlines, Virgin Atlantic, Volaris'),
    seasonal: list('Condor, WestJet'),
    airlineNews: 'Breeze Airways starts flying here in May 2027.',
    ways: [
      { icon: 'bus', title: 'Silver Line SL1 (free)', text: 'Free from every terminal to South Station (Red Line, Amtrak, commuter rail).', time: '20–25 min', cost: 'Free' },
      { icon: 'train', title: 'Blue Line', text: 'Free shuttle buses 22, 33 and 55 run to Airport station; trains reach Government Center downtown.', time: '15 min', cost: '$2.40' },
      { icon: 'shuttle', title: 'Water taxi and ferry', text: 'The free airport shuttle stops at the Logan dock; boats cross the harbour to the waterfront.', time: '10 min crossing' },
      { icon: 'bus', title: 'Logan Express', text: 'Buses to park-and-rides in Back Bay, Braintree, Framingham, Woburn and Danvers.' },
      { icon: 'car', title: 'Taxi or rideshare', text: 'Downtown is 3 miles away through the harbour tunnels.', time: '10–30 min' },
    ],
    pickup: [
      { title: 'Rideshare, Terminals A, C, E', text: 'In the Central Parking garage: take the pedestrian bridge from Level 4, then the elevator down and follow the Ride App signs.', tag: 'Uber, Lyft' },
      { title: 'Rideshare, Terminal B', text: 'Go up to the departures level, exit through doors B201–B212 and cross to the Terminal B garage.' },
      { title: 'Taxis', text: 'Outside baggage claim at every terminal.' },
    ],
    parking: [
      { title: 'Central and Terminal B garages', text: 'Close to every terminal and often full at holidays: book ahead.' },
      { title: 'Economy and Logan Express lots', text: 'Cheaper; Logan Express parking is out in the suburbs with a bus in.' },
    ],
    security: ['TSA PreCheck and CLEAR in every terminal.', 'You need a REAL ID or a passport at security.'],
    comfort: ['Free wifi across the airport.', 'Terminal A was the first US terminal certified as green (LEED).'],
    families: ['Pet relief areas and nursing rooms in every terminal.', 'Ask your airline for wheelchair help when you book.'],
    tips: [
      'Delta and JetBlue travellers can check bags and clear security at the Logan Express terminal in Framingham, then ride straight to the gate area (since June 2026).',
      'The free Silver Line beats a taxi when the tunnels jam.',
    ],
    hotels: [{ name: 'Hilton Boston Logan Airport', note: 'On the airport, joined to the terminals by covered walkways' }],
    wifi: 'Free',
    site: { label: 'massport.com/logan-airport', url: 'https://www.massport.com/logan-airport' },
  },
];

const byCode = new Map(AIRPORT_DETAILS.map((d) => [d.code, d]));
export const airportDetail = (code: string) => byCode.get(code.toUpperCase());
