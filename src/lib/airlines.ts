import type { ItineraryItem } from './types';

/** Airline names people type, mapped to their two-letter IATA code. Lower-case keys. */
const BY_NAME: Record<string, string> = {
  'aer lingus': 'EI',
  'air europa': 'UX',
  airasia: 'AK',
  'austrian airlines': 'OS',
  austrian: 'OS',
  'brussels airlines': 'SN',
  'indigo': '6E',
  'malaysia airlines': 'MH',
  'saudia': 'SV',
  'scandinavian airlines': 'SK',
  'sun country': 'SY',
  'swiss international air lines': 'LX',
  'vietnam airlines': 'VN',
  'aeroméxico': 'AM',
  aeromexico: 'AM',
  'air canada': 'AC',
  'air china': 'CA',
  'air france': 'AF',
  'air india': 'AI',
  'air new zealand': 'NZ',
  'alaska airlines': 'AS',
  alaska: 'AS',
  alitalia: 'AZ',
  'all nippon airways': 'NH',
  'american airlines': 'AA',
  american: 'AA',
  ana: 'NH',
  avianca: 'AV',
  'british airways': 'BA',
  'cathay pacific': 'CX',
  'china airlines': 'CI',
  'china eastern': 'MU',
  'china southern': 'CZ',
  'copa airlines': 'CM',
  delta: 'DL',
  'delta air lines': 'DL',
  easyjet: 'U2',
  'emirates': 'EK',
  'ethiopian airlines': 'ET',
  etihad: 'EY',
  'eva air': 'BR',
  finnair: 'AY',
  frontier: 'F9',
  'hawaiian airlines': 'HA',
  hawaiian: 'HA',
  iberia: 'IB',
  icelandair: 'FI',
  'ita airways': 'AZ',
  'japan airlines': 'JL',
  jal: 'JL',
  jetblue: 'B6',
  jetstar: 'JQ',
  klm: 'KL',
  'korean air': 'KE',
  latam: 'LA',
  lufthansa: 'LH',
  norwegian: 'DY',
  qantas: 'QF',
  'qatar airways': 'QR',
  ryanair: 'FR',
  sas: 'SK',
  'singapore airlines': 'SQ',
  southwest: 'WN',
  'southwest airlines': 'WN',
  spirit: 'NK',
  swiss: 'LX',
  'tap air portugal': 'TP',
  tap: 'TP',
  'thai airways': 'TG',
  'turkish airlines': 'TK',
  united: 'UA',
  'united airlines': 'UA',
  'virgin atlantic': 'VS',
  'virgin australia': 'VA',
  volaris: 'Y4',
  vueling: 'VY',
  westjet: 'WS',
  'wizz air': 'W6',
};

/** The airline's IATA code for a flight, from its flight number ("NH105") or the airline's name. */
export function airlineCode(item: ItineraryItem): string | null {
  if (item.category !== 'travel' || item.subtype !== 'flight') return null;
  return airlineCodeOf(item.details.airline, item.details.flightNumber);
}

/** The IATA code from a flight number ("NH105") or, failing that, an airline name we know. */
export function airlineCodeOf(airline: string | undefined, flightNumber: string | undefined): string | null {
  const number = (flightNumber ?? '').toUpperCase().replace(/\s+/g, '');
  const fromNumber = number.match(/^([A-Z][A-Z0-9]|[0-9][A-Z])\d{1,4}[A-Z]?$/);
  if (fromNumber) return fromNumber[1];
  const name = airline?.trim().toLowerCase();
  return (name && BY_NAME[name]) || null;
}

/**
 * Logos the CDN gets wrong or lacks: its RX is an older airline that had the code (Regent Airways), and it has
 * no Level. These are the airlines' own logos from their Wikidata items (P154), as Commons PNG renders.
 */
const LOGO_FILES: Record<string, string> = {
  RX: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b1/Riyadh_Air_Logo.svg/250px-Riyadh_Air_Logo.svg.png',
  LL: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/97/Level.svg/250px-Level.svg.png',
};

/** A small airline logo (Aviasales' logo CDN, which has every IATA code). Falls back to the plane icon if it can't be loaded. */
export const airlineLogoUrl = (code: string) => LOGO_FILES[code] ?? `https://pics.avs.io/70/70/${code}.png`;
/** A wide logo for cards (the CDN fits the airline's wordmark into any width × height we ask for; 2× for sharp screens). */
export const airlineWideLogoUrl = (code: string, width = 120, height = 40) => LOGO_FILES[code] ?? `https://pics.avs.io/${width * 2}/${height * 2}/${code}.png`;
/** The second source to try when the first has no logo for an airline. */
export const airlineLogoFallbackUrl = (code: string) => `https://www.gstatic.com/flights/airline_logos/70px/${code}.png`;
