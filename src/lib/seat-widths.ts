/**
 * Economy seat width, read on SEAT_WIDTH_READ. By plane: each aircraft's Wikipedia article (manufacturer figures it
 * cites). By airline: Which? (March 2026, from AeroLOPA seat maps) for European and long-haul airlines, and the
 * airlines' own seat pages for Delta and JetBlue. Behind "Seat width by plane" (/how-to/seat-width-by-plane).
 * No React here.
 */

export const SEAT_WIDTH_READ = '2026-12-18';

export type PlaneWidth = { plane: string; guide?: string; layout: string; across: number; inches: number; note: string };

/** Economy seat width by plane and layout, widest first. */
export const PLANE_WIDTHS: PlaneWidth[] = [
  { plane: 'Boeing 787', guide: 'boeing-787', layout: '2-4-2', across: 8, inches: 19, note: 'Up to 19 in; few airlines choose 8 across' },
  { plane: 'Airbus A220', guide: 'airbus-a220', layout: '2-3', across: 5, inches: 18.5, note: '18.5 in, middle seat 19 in' },
  { plane: 'Airbus A350', guide: 'airbus-a350', layout: '3-3-3', across: 9, inches: 18, note: '18 in, half an inch wider than a 9-across 787' },
  { plane: 'Airbus A330', guide: 'airbus-a330', layout: '2-4-2', across: 8, inches: 18, note: '18 in' },
  { plane: 'Airbus A380', guide: 'airbus-a380', layout: '3-4-3 main deck, 2-4-2 upper', across: 10, inches: 18, note: '18 in on both decks' },
  { plane: 'Boeing 777X', layout: '3-4-3', across: 10, inches: 18, note: 'A wider cabin than older 777s fits 18-in seats 10 across' },
  { plane: 'Boeing 787', guide: 'boeing-787', layout: '3-3-3', across: 9, inches: 17.5, note: '17.5 in, the usual layout' },
  { plane: 'Airbus A350', guide: 'airbus-a350', layout: '3-4-3', across: 10, inches: 17, note: '17 in, on the few airlines that fit 10 across' },
];

/** US airline seats from the airline's own page (inches). */
export const US_SEATS: { airline: string; code: string; plane: string; inches: number; url: string }[] = [
  { airline: 'JetBlue', code: 'B6', plane: 'A321neo', inches: 18, url: 'https://www.jetblue.com/help/seats' },
  { airline: 'Delta', code: 'DL', plane: 'A321neo', inches: 18, url: 'https://www.delta.com/us/en/aircraft/airbus/a321-neo' },
  { airline: 'JetBlue', code: 'B6', plane: 'A320', inches: 17.8, url: 'https://www.jetblue.com/help/seats' },
  { airline: 'Delta', code: 'DL', plane: '737-900ER', inches: 17.3, url: 'https://www.delta.com/us/en/aircraft/boeing/737-900er' },
];

/** Which? (March 2026): economy pitch and width in inches, from AeroLOPA. */
export const WHICH_SHORT: [string, string, string][] = [
  ['Aer Lingus', '29–30', '17–18'], ['British Airways', '29–30', '17–18'], ['easyJet', '29', '18'], ['Jet2', '28–30', '17–18'],
  ['KLM', '28–32', '17–18'], ['Loganair', '30–31', '17'], ['Lufthansa', '29–31', '18'], ['Norwegian', '29–31', '17–18'],
  ['Ryanair', '28–30', '18'], ['SAS', '28–30', '18'], ['TAP Air Portugal', '28–32', '18'], ['TUI', '29', '17–18'],
  ['Turkish Airlines', '30–32', '17–18'], ['Vueling', '28–31', '18'], ['Wizz Air', '28–29', '18'],
];

export const WHICH_LONG: [string, string, string][] = [
  ['Aer Lingus', '31', '18'], ['Air Canada', '31–32', '17–18'], ['Air France', '31', '17–18'], ['American Airlines', '31', '17'],
  ['British Airways', '31', '17–18'], ['Cathay Pacific', '32', '18'], ['Delta', '31–32', '18'], ['Emirates', '31–32', '17–18'],
  ['Etihad', '31–33', '17–18'], ['KLM', '31', '17–18'], ['Lufthansa', '31', '17–18'], ['Qantas', '31–32', '17–18'],
  ['Qatar Airways', '31–32', '17–18'], ['Singapore Airlines', '31–32', '17–18'], ['TUI', '31–32', '17'],
  ['Turkish Airlines', '31', '17–18'], ['United', '31', '17–19'], ['Virgin Atlantic', '31', '17–18'],
];
