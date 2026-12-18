/**
 * Rental cars: where travellers think about them (landing at an airport, an airport's page, a city's
 * "do I need a car here?"), never a Discover tab of their own.
 *
 * Prices go through our Travelpayouts partners (api/go): EconomyBookings opens with the airport already
 * filled in (its documented `idpickval` link), then Localrent, GetRentacar, Auto Europe or QEEQ by country
 * (partner-links.ts). None of them document links with dates, so the dates are typed on their site.
 *
 * The airport and city lines below are hand-written (December 2026) from airport and tourism sites.
 * They say how you reach the cars and whether a visitor needs one, nothing that changes week to week.
 * Airports and cities that aren't listed simply show no line.
 */
import { airportInfo } from './airport-guide';
import { originCode } from './fares';
import { carPricesUrl } from './car-prices';
import { moreCarLinks } from './partner-links';
import { isCarRental } from './item-types';
import type { ItineraryItem } from './types';

export { isCarRental };
export { carPricesUrl };

/**
 * Second places to compare, after EconomyBookings, for an airport: Localrent, GetRentacar, Auto Europe or QEEQ
 * depending on the country (partner-links.ts). Only programs we've joined.
 */
export const moreCarsAt = (code: string | undefined) => moreCarLinks(code ? airportInfo(code)?.country : undefined);


// ---------------------------------------------------------------------------------------------------
// Airports: how you get to the rental cars.

/** walk = desks and cars in or beside the terminal; train = airport train to a rental center; shuttle = bus. */
export type CarAccess = 'walk' | 'train' | 'shuttle';

export type AirportCars = {
  access: CarAccess;
  note: string;
  /** Companies with desks at the airport or its rental car center. */
  companies: string[];
  /** Companies off the airport that pick you up (or a short note about them). */
  offsite: string[];
};

/**
 * code | walk/train/shuttle | one line | companies at the airport's rental center | off-airport companies.
 * Company lists were checked against the airports' own pages (or a dated guide that quotes them) in
 * December 2026, for the 15 airports that have them; the rest leave those fields empty.
 */
const AIRPORT_CARS = `
ATL|train|Take the SkyTrain from the west end of the domestic terminal to the Rental Car Center, about 5 minutes.|ACE, Alamo, Avis, Budget, Dollar, Enterprise, Fox, Hertz, National, Payless, Sixt, Thrifty|
DFW|shuttle|Rental Car shuttles leave the lower level of every terminal for the Rental Car Center, about 10 minutes away.|ACE, Alamo, Avis, Budget, Dollar, Enterprise, Fox, Hertz, National, Payless, Sixt, Thrifty|
DEN|shuttle|Rental car shuttles leave Level 5, Island 4 of the terminal for each company's lot along Peña Boulevard.|Alamo, Avis, Budget, Dollar, Enterprise, Fox, Hertz, National, Payless, Sixt, Thrifty|
LAX|shuttle|Courtesy buses leave the lower arrivals level (purple "Rental Car Shuttles" signs) for the consolidated rental car center.|Alamo, Avis, Budget, Dollar, Enterprise, Europcar, Fox, Hertz, National, Payless, Sixt, Thrifty, Zipcar|ACE, Airport Van Rentals, Allied, Midway, Priceless
ORD|train|The free ATS train runs to the Multi-Modal Facility, where the rental desks and cars are.|Alamo, Avis, Budget, Dollar, Enterprise, Fox, Hertz, National, Payless, Sixt, Thrifty|ACE, Routes
JFK|train|Take the AirTrain (free between terminals) to Federal Circle, where the rental companies are.|Alamo, Avis, Budget, Dollar, Enterprise, Hertz, National, Payless, Sixt, Thrifty|
MCO|walk|Desks are on Level 1 of Terminals A, B and C, with the cars in the garages next door.|Alamo, Avis, Budget, Dollar, Enterprise, Hertz, National, Payless, Sixt, Thrifty|
LAS|shuttle|Rental Car Shuttles run to the Rent-A-Car Center: from Terminal 1 outside doors 10 and 11, from Terminal 3 at either end of Level Zero.|Alamo, Avis, Budget, Dollar, Enterprise, Hertz, National, Payless, Sixt, Thrifty|
CLT|walk|Desks and cars are in the hourly parking deck, a short walk from baggage claim.||
MIA|train|The MIA Mover runs from the third level of the terminal to the Rental Car Center in about 4 minutes.|ACE, Alamo, Avis, Budget, Carnival, Dollar, Enterprise, Hertz, National, Payless, Royal, Sixt, Thrifty|Fox and 11 more
SEA|shuttle|Shuttles leave from the north and south ends of the terminal for the rental car facility, about 5 minutes away.|Alamo, Avis, Budget, Dollar, Enterprise, Fox, Hertz, National, Payless, Rent-A-Wreck, Sixt, Thrifty|
SFO|train|Take AirTrain (Blue line) from any terminal to the Rental Car Center.|Alamo, Avis, Budget, Dollar, Enterprise, Hertz, National, Sixt, Thrifty|
EWR|train|Take the AirTrain to Station P3 for the rental car companies.||
PHX|shuttle|The Rental Car Center is just south of the airport; follow the signs to the rental car shuttle.|Alamo, Avis, Budget, Dollar, Enterprise, Fox, Hertz, National, Payless, Sixt, Thrifty|Aombre, City Car and Truck Rentals, Drive, Easirent, NÜ, Routes, Surprice
IAH|shuttle|Buses run from every terminal to the Rental Car Center.||
BOS|shuttle|Blue-and-white shuttles leave the lower level of every terminal for the Rental Car Center, about every 5 minutes.|Alamo, Avis, Budget, Dollar, Enterprise, Hertz, National, Payless, Sixt, Thrifty|
FLL|walk|The Rental Car Center is next to Terminals 1 to 3; Terminal 4 has a shuttle.||
MSP|walk|From Terminal 1 the rental counters are a walk away in the parking ramps; Terminal 2 has its own.||
DTW|shuttle|Each company runs a shuttle from the terminals to its lot.||
LGA|shuttle|Each company runs a shuttle from the arrivals level to its lot.||
PHL|shuttle|Each company runs a shuttle from the baggage claim areas to its lot.||
SLC|walk|Desks and cars are in the garage across from the terminal.||
BWI|shuttle|Buses run from the lower level to the Rental Car Facility.||
DCA|walk|Desks and cars are in the parking garage next to the terminal.||
IAD|shuttle|Each company runs a shuttle from the lower level to its lot.||
SAN|shuttle|A free shuttle runs around the clock from both terminals to the Rental Car Center, about 5 minutes away.|Alamo, Avis, Budget, Dollar, Enterprise, Fox, Hertz, National, Payless, Sixt, Thrifty, Zipcar|U-Save
TPA|train|The SkyConnect train runs from the main terminal to the Rental Car Center.||
AUS|walk|Desks and cars are in the garage next to the terminal.||
BNA|walk|Desks and cars are in the garage next to the terminal.||
HNL|walk|From Terminal 2 (baggage claims 19 to 31) walk across to the rental car center; from Terminal 1, Terminal 3 and international arrivals take the shuttle.|Alamo, Avis, Budget, Dollar, Enterprise, Hertz, National, Payless, Sixt, Thrifty|
PDX|walk|Desks and cars are in the garage across from the terminal.||
MDW|shuttle|Each company runs a shuttle to its lot.||
DAL|walk|Desks and cars are in the garage next to the terminal.||
YYZ|walk|Desks and cars are in the parking garages beside Terminals 1 and 3.||
YVR|walk|Desks and cars are in the parkade across from the terminal.||
YUL|walk|Desks are in the terminal and the cars are in the parking garage next door.||
LHR|shuttle|Desks are in each terminal and buses run to the companies' lots near the airport.||
LGW|walk|Desks are in both terminals and the cars are in nearby car parks.||
CDG|walk|Desks are in the terminals and the cars are in the car parks beside them.||
AMS|walk|Desks are in Schiphol Plaza and the cars are in the car park outside.||
FRA|walk|Desks are in both terminals and the cars are in the car parks beside them.||
MUC|walk|Desks are in the central area between the terminals, with cars in the car park next to it.||
MAD|walk|Desks are in the arrivals halls and the cars are in the car parks beside the terminals.||
BCN|walk|Desks are in both terminals and the cars are in the car parks beside them.||
FCO|walk|Desks and cars are in the multi-storey car park across from the terminals.||
KEF|shuttle|Most companies are a short shuttle ride from the terminal; a few are in the car park.||
`;

let airportCars: Map<string, AirportCars> | null = null;

/** How you reach the rental cars at an airport, when we've written it down. */
export function carsAtAirport(code: string | undefined): AirportCars | undefined {
  if (!airportCars) {
    airportCars = new Map();
    for (const line of AIRPORT_CARS.split('\n')) {
      const [c, access, note, companies = '', offsite = ''] = line.split('|').map((s) => s.trim());
      const list = (v: string) => v.split(',').map((x) => x.trim()).filter(Boolean);
      if (c && note) airportCars.set(c, { access: access as CarAccess, note, companies: list(companies), offsite: list(offsite) });
    }
  }
  return code ? airportCars.get(code.toUpperCase()) : undefined;
}

export const ACCESS_LABEL: Record<CarAccess, string> = {
  walk: 'Walk to the cars',
  train: 'Airport train to the cars',
  shuttle: 'Shuttle bus to the cars',
};

// ---------------------------------------------------------------------------------------------------
// Cities: do you need a car?

/** yes = most visitors want one; some = only for trips out of town; no = leave it, parking is the problem. */
export type CarNeed = 'yes' | 'some' | 'no';

export type CityCars = { need: CarNeed; note: string };

/** city key | yes/some/no | one line. */
const CITY_CARS = `
san diego|yes|The trolley covers downtown and Old Town, but the beaches, La Jolla and the hills are much easier with a car.
los angeles|yes|The city is spread out and transit is slow for visitors, so most people drive.
las vegas|some|You can skip it on the Strip, but you'll want one for Red Rock, Valley of Fire or the Hoover Dam.
phoenix|yes|Phoenix and Scottsdale are spread out, and the hiking is out of town.
orlando|yes|The theme parks, beaches and outlet malls are far apart.
miami|some|Fine without one in South Beach and Brickell; rent one for the Keys or the Everglades.
honolulu|some|Waikīkī works on foot and by bus; rent one for a day or two to get round O'ahu.
maui|yes|Buses are sparse, and the Road to Hana and Haleakalā need a car.
big island|yes|The island is big and the sights are far apart. You need a car.
denver|some|Downtown is walkable and the train runs to the airport; rent one for the mountains.
seattle|some|Downtown and Capitol Hill are walkable; rent one for Mount Rainier or the Olympic Peninsula.
portland|some|The center is walkable with good light rail; rent one for the Gorge or the coast.
salt lake city|yes|The national parks and ski resorts are a drive away.
austin|yes|Transit is thin outside downtown, and Hill Country needs a car.
nashville|some|Downtown is walkable and rideshares cover the rest; rent one for day trips.
new orleans|no|The French Quarter, Marigny and Garden District work on foot and by streetcar, and parking is a pain.
new york|no|The subway goes almost everywhere, and parking is expensive and hard to find.
chicago|no|The L and buses cover the city, and downtown parking is expensive.
boston|no|The T and your feet cover the city, and driving in it is famously stressful.
washington|no|The Metro covers the sights, and parking downtown is hard.
san francisco|some|Skip it in the city, where parking is hard and expensive; rent one for Napa, Big Sur or Yosemite.
santa barbara|some|Downtown and the waterfront are walkable; wine country needs a car.
lake tahoe|yes|The towns around the lake are far apart, and buses are sparse.
mammoth lakes|yes|You need a car to get there and around, and chains in winter storms.
grand canyon|yes|There's no practical way to reach the park without a car or a tour.
death valley|yes|There's no public transport in the park. Carry water and fill up before you go.
vancouver|some|The center is walkable with good transit; rent one for Whistler or the islands.
toronto|no|The subway and streetcars cover the center, and parking is expensive.
montreal|no|The métro and your feet cover the center.
quebec city|no|Old Québec is compact and best on foot.
mexico city|no|Use the metro, Ubers and your feet; traffic is heavy.
cancun|some|The hotel zone has buses; rent one for Tulum, cenotes and the ruins, or use tours.
los cabos|some|Many stay put at their resort; rent one to explore Todos Santos or the East Cape.
london|no|The Tube and buses go everywhere, and there's a daily charge to drive in the center.
paris|no|The Métro covers the city, and parking is scarce.
rome|no|The historic center limits cars (ZTL zones with fines); walk and use the metro.
florence|no|The center is closed to most cars, with fines for entering; rent one only for Tuscany.
venice|no|There are no cars in Venice.
amsterdam|no|Walk, bike or take the tram; parking is very expensive.
barcelona|no|The metro and your feet cover the city.
madrid|no|The metro is excellent and the center limits cars.
lisbon|no|Hills, trams and narrow streets make driving hard; rent one only for the Algarve or the Alentejo.
porto|no|The center is compact; rent one only for the Douro Valley.
douro valley|yes|The wineries and villages are spread out along the river.
tuscany|yes|The hill towns and wineries are far apart and poorly linked by bus.
lake como|some|Ferries link the lake towns better than the narrow roads do.
amalfi coast|no|The road is narrow and parking is scarce; ferries and buses are easier.
iceland|yes|Almost everyone rents a car to drive the Ring Road or the Golden Circle.
reykjavik|some|The center is small and walkable; rent one to see the rest of Iceland.
scottish highlands|yes|The best of it is a drive away from the train lines.
edinburgh|no|The center is compact and the buses are good.
dublin|no|Walk, take the bus or the Luas tram.
berlin|no|The U-Bahn and S-Bahn cover the city.
munich|no|The U-Bahn and S-Bahn cover the city; rent one only for the Alps.
vienna|no|Public transport is excellent.
prague|no|The center is compact, with good trams.
budapest|no|The metro and trams cover the city.
copenhagen|no|Bike, walk or take the metro.
stockholm|no|The tunnelbana and ferries cover the city.
oslo|no|The center is compact with good transit.
athens|no|The metro covers the sights; rent one only for the mainland.
santorini|some|Buses link the main villages; a car or quad helps for beaches.
crete|yes|The island is big and the best beaches and gorges need a car.
mallorca|yes|Rent one for the coves and mountain villages.
istanbul|no|Traffic is heavy; use the tram, metro and ferries.
dubai|no|The metro and taxis are cheap and easy.
tokyo|no|The trains go everywhere and parking is scarce.
kyoto|no|Buses, trains and walking cover the city.
osaka|no|The trains cover the city.
seoul|no|The subway is excellent.
hong kong|no|The MTR, trams and ferries cover everything.
singapore|no|The MRT is excellent and cars are expensive.
bangkok|no|Traffic is heavy; use the BTS, MRT and river boats.
bali|some|Most visitors hire a driver for the day rather than drive themselves.
sydney|no|Trains, ferries and buses cover the city; rent one for the Blue Mountains or the coast.
melbourne|no|The trams cover the center; rent one for the Great Ocean Road.
gold coast|some|The light rail runs along the coast; rent one for the hinterland.
byron bay|yes|The town is small, but the beaches and hinterland need a car.
auckland|some|The center works on foot and by ferry; rent one to see the rest of New Zealand.
queenstown|yes|The lakes, wineries and Milford Sound road need a car or a tour.
cape town|some|Ubers are easy in town; rent one for the Cape Peninsula and the winelands.
marrakech|no|The medina is car-free; take taxis or hire a driver for trips out.
buenos aires|no|The subte, buses and taxis cover the city.
rio de janeiro|no|Use the metro, Ubers and your feet.
lima|no|Traffic is heavy; use taxis or Ubers.
cusco|no|The center is walkable; use tours or trains for the Sacred Valley.
`;

let cityCars: Map<string, CityCars> | null = null;

/** Whether a visitor needs a car in a city (by city key, "san diego"), when we've written it down. */
export function carsInCity(cityKey: string | undefined): CityCars | undefined {
  if (!cityCars) {
    cityCars = new Map();
    for (const line of CITY_CARS.split('\n')) {
      const [k, need, note] = line.split('|').map((s) => s.trim());
      if (k && note) cityCars.set(k, { need: need as CarNeed, note });
    }
  }
  return cityKey ? cityCars.get(cityKey.trim().toLowerCase()) : undefined;
}

export const NEED_LABEL: Record<CarNeed, string> = {
  yes: 'You’ll want a car',
  some: 'Only for trips out of town',
  no: 'You won’t need a car',
};

// ---------------------------------------------------------------------------------------------------
// Trips: "Need a car in X?" after a flight lands.

export type CarPrompt = {
  /** The flight it follows (also the key for dismissing it). */
  itemId: string;
  code: string;
  city: string;
  /** Pick-up: about 45 minutes after landing. */
  day: string;
  time?: string;
  /** Drop-off: about 2 hours before the next flight out, at its airport. */
  endDay?: string;
  endTime?: string;
  dropoffCode?: string;
  need?: CarNeed;
};

const addMinutes = (time: string, minutes: number) => {
  const [h, m] = time.split(':').map(Number);
  const t = Math.min(Math.max(h * 60 + m + minutes, 0), 23 * 60 + 45);
  const q = Math.round(t / 15) * 15;
  return `${String(Math.floor(q / 60)).padStart(2, '0')}:${String(q % 60).padStart(2, '0')}`;
};

const nextDay = (iso: string) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};

/**
 * Where a quiet "Need a car in X?" belongs: after each upcoming flight that lands somewhere the trip
 * goes on from (not the flight home), unless the city is one where you don't need a car, or the trip
 * already has a rental car around then. At most two, so it never takes over the itinerary.
 */
export function carPrompts(items: ItineraryItem[], today = new Date().toISOString().slice(0, 10)): CarPrompt[] {
  return arrivalPrompts(items, today).filter((p) => p.need !== 'no');
}

/**
 * The same arrivals, including cities where you won't want a car: there the trip page offers a ride into town
 * instead (Welcome Pickups, Kiwitaxi). A city's arrival is skipped when the trip already has a car, taxi or
 * transfer that day. Still at most two.
 */
export function arrivalPrompts(items: ItineraryItem[], today = new Date().toISOString().slice(0, 10)): CarPrompt[] {
  const dated = items.filter((i) => i.day);
  const flights = dated
    .filter((i) => i.category === 'travel' && i.subtype === 'flight')
    .sort((a, b) => `${a.day}${a.time ?? ''}`.localeCompare(`${b.day}${b.time ?? ''}`));
  const cars = dated.filter(isCarRental);
  const lastDay = dated.map((i) => i.details.endDay ?? i.day!).sort().pop() ?? '';
  const out: CarPrompt[] = [];
  for (const [n, f] of flights.entries()) {
    const d = f.details;
    const code = d.toCode || originCode(d.to);
    const day = d.endDay || f.day!;
    if (!code || day < today) continue;
    const next = flights.slice(n + 1).find((g) => `${g.day}${g.time ?? ''}` > `${day}${d.endTime ?? ''}`);
    // The flight home: nothing on the trip after it lands.
    if (!next && lastDay <= day) continue;
    const until = next?.day ?? lastDay;
    if (cars.some((c) => c.day! >= day && c.day! <= (until > day ? until : nextDay(day)))) continue;
    const info = airportInfo(code);
    const city = info?.city ?? d.to ?? code;
    const need = carsInCity(city)?.need;
    // Car-free cities: a ride into town, unless one's already on the trip that day.
    if (need === 'no' && dated.some((i) => i.day === day && i.category === 'travel' && i.subtype !== 'flight')) continue;
    out.push({
      itemId: f.id,
      code,
      city,
      day,
      time: d.endTime ? addMinutes(d.endTime, 45) : undefined,
      endDay: until > day ? until : undefined,
      endTime: next?.time ? addMinutes(next.time, -120) : undefined,
      dropoffCode: next ? (next.details.fromCode || originCode(next.details.from)) : undefined,
      need,
    });
    if (out.length === 2) break;
  }
  return out;
}

/** A new rental car plan from a prompt, for the Add form. */
export function carPlanFrom(p: CarPrompt): Pick<ItineraryItem, 'category' | 'subtype' | 'title' | 'day' | 'time' | 'details'> {
  const airport = airportInfo(p.code);
  const dropoff = p.dropoffCode && p.dropoffCode !== p.code ? (airportInfo(p.dropoffCode)?.name ?? p.dropoffCode) : undefined;
  return {
    category: 'other',
    subtype: 'car-rental',
    // Left for the company; an empty name saves as "Car rental".
    title: '',
    day: p.day,
    time: p.time ?? null,
    details: {
      location: airport ? `${airport.name} (${p.code})` : p.code,
      dropoff,
      endDay: p.endDay,
      endTime: p.endTime,
    },
  };
}
