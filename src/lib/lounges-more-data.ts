/**
 * More airport lounges (December 2026): the next set of airports after the starter list.
 * Every row here was checked against an official or Priority Pass/Amex/Chase page on 16 Dec 2026 (rows we couldn't confirm were dropped). Facts are limited to what's stable: which lounge is at which airport and terminal,
 * and who gets in (card networks, alliance status, ticket). No opening hours: lounge hours move too often,
 * so the lounge page shows typical hours for its kind. Anything we weren't sure of was left out.
 * Compact rows keep this file readable; lounges.ts expands them into full Lounge records.
 */
import type { AllianceLevel, Network } from './wallet';

export type MoreAirport = { code: string; name: string; city: string; country: string; aliases: string[] };

export const MORE_AIRPORTS: MoreAirport[] = [
  { code: 'PHX', name: 'Phoenix Sky Harbor International', city: 'Phoenix', country: 'United States', aliases: ['phoenix', 'sky harbor'] },
  { code: 'CLT', name: 'Charlotte Douglas International', city: 'Charlotte', country: 'United States', aliases: ['charlotte'] },
  { code: 'LGA', name: 'New York LaGuardia', city: 'New York', country: 'United States', aliases: ['new york', 'nyc', 'laguardia'] },
  { code: 'PHL', name: 'Philadelphia International', city: 'Philadelphia', country: 'United States', aliases: ['philadelphia', 'philly'] },
  { code: 'SLC', name: 'Salt Lake City International', city: 'Salt Lake City', country: 'United States', aliases: ['salt lake city', 'salt lake'] },
  { code: 'PDX', name: 'Portland International', city: 'Portland', country: 'United States', aliases: ['portland'] },
  { code: 'DCA', name: 'Ronald Reagan Washington National', city: 'Washington', country: 'United States', aliases: ['washington', 'washington dc', 'reagan', 'national'] },
  { code: 'IAD', name: 'Washington Dulles International', city: 'Washington', country: 'United States', aliases: ['washington', 'washington dc', 'dulles'] },
  { code: 'RDU', name: 'Raleigh-Durham International', city: 'Raleigh', country: 'United States', aliases: ['raleigh', 'durham', 'raleigh durham'] },
  { code: 'ANC', name: 'Ted Stevens Anchorage International', city: 'Anchorage', country: 'United States', aliases: ['anchorage', 'alaska'] },
  { code: 'YYZ', name: 'Toronto Pearson International', city: 'Toronto', country: 'Canada', aliases: ['toronto', 'pearson'] },
  { code: 'YVR', name: 'Vancouver International', city: 'Vancouver', country: 'Canada', aliases: ['vancouver'] },
  { code: 'YUL', name: 'Montréal-Trudeau International', city: 'Montréal', country: 'Canada', aliases: ['montreal', 'montréal', 'trudeau'] },
  { code: 'YYC', name: 'Calgary International', city: 'Calgary', country: 'Canada', aliases: ['calgary'] },
  { code: 'YEG', name: 'Edmonton International', city: 'Edmonton', country: 'Canada', aliases: ['edmonton'] },
  { code: 'YOW', name: 'Ottawa Macdonald-Cartier International', city: 'Ottawa', country: 'Canada', aliases: ['ottawa'] },
  { code: 'LGW', name: 'London Gatwick', city: 'London', country: 'United Kingdom', aliases: ['london', 'gatwick'] },
  { code: 'DUB', name: 'Dublin Airport', city: 'Dublin', country: 'Ireland', aliases: ['dublin'] },
  { code: 'AMS', name: 'Amsterdam Schiphol', city: 'Amsterdam', country: 'Netherlands', aliases: ['amsterdam', 'schiphol'] },
  { code: 'MAD', name: 'Madrid-Barajas', city: 'Madrid', country: 'Spain', aliases: ['madrid', 'barajas'] },
  { code: 'BCN', name: 'Barcelona El Prat', city: 'Barcelona', country: 'Spain', aliases: ['barcelona', 'el prat'] },
  { code: 'FCO', name: 'Rome Fiumicino', city: 'Rome', country: 'Italy', aliases: ['rome', 'roma', 'fiumicino'] },
  { code: 'ZRH', name: 'Zürich Airport', city: 'Zürich', country: 'Switzerland', aliases: ['zurich', 'zürich'] },
  { code: 'ICN', name: 'Seoul Incheon International', city: 'Seoul', country: 'South Korea', aliases: ['seoul', 'incheon'] },
  { code: 'TPE', name: 'Taiwan Taoyuan International', city: 'Taipei', country: 'Taiwan', aliases: ['taipei', 'taoyuan'] },
  { code: 'KUL', name: 'Kuala Lumpur International', city: 'Kuala Lumpur', country: 'Malaysia', aliases: ['kuala lumpur', 'klia'] },
  { code: 'DEL', name: 'Delhi Indira Gandhi International', city: 'Delhi', country: 'India', aliases: ['delhi', 'new delhi', 'indira gandhi'] },
  { code: 'JNB', name: 'Johannesburg O. R. Tambo International', city: 'Johannesburg', country: 'South Africa', aliases: ['johannesburg', 'or tambo', 'joburg'] },
  { code: 'MEX', name: 'Mexico City International', city: 'Mexico City', country: 'Mexico', aliases: ['mexico city', 'benito juarez', 'ciudad de mexico'] },
];

/** Compact access codes. Networks: pp priority-pass, cx centurion, cs chase, co capital-one, uc, sc, ac, al. */
export type MoreLounge = {
  a: string; // airport
  n: string; // name
  t: string; // terminal
  net?: string; // space-separated network codes
  /** Alliance status: star / ow (oneworld Sapphire) / owe (Emerald) / sky (Elite Plus); "!" = international trips only. */
  st?: 'star' | 'star!' | 'ow' | 'ow!' | 'owe' | 'sky' | 'sky!';
  tk?: string; // ticket
  w?: string; // where
  h?: string; // highlight
  so?: boolean; // standout
};

export const NETWORK_CODES: Record<string, Network> = {
  pp: 'priority-pass',
  cx: 'centurion',
  cs: 'chase-sapphire',
  co: 'capital-one',
  uc: 'united-club',
  sc: 'sky-club',
  ac: 'admirals-club',
  al: 'alaska-lounge',
};

export const STATUS_CODES: Record<string, { alliance: 'star' | 'oneworld' | 'skyteam'; min: AllianceLevel; international?: boolean }> = {
  star: { alliance: 'star', min: 'Star Alliance Gold' },
  'star!': { alliance: 'star', min: 'Star Alliance Gold', international: true },
  ow: { alliance: 'oneworld', min: 'oneworld Sapphire' },
  'ow!': { alliance: 'oneworld', min: 'oneworld Sapphire', international: true },
  owe: { alliance: 'oneworld', min: 'oneworld Emerald' },
  sky: { alliance: 'skyteam', min: 'SkyTeam Elite Plus' },
  'sky!': { alliance: 'skyteam', min: 'SkyTeam Elite Plus', international: true },
};

export const MORE_LOUNGES: MoreLounge[] = [
  { a: 'PHX', n: 'The Centurion Lounge', t: 'Terminal 4', net: 'cx', w: 'Terminal 4, upper level, across from gate B22' },
  { a: 'PHX', n: 'Chase Sapphire Lounge by The Club', t: 'Terminal 4', net: 'cs', w: 'Terminal 4, near gate D11' },
  { a: 'PHX', n: 'Admirals Club', t: 'Concourse A', net: 'ac', w: 'Concourse A, above gates A7–A9 and between gates A19–A21' },
  { a: 'PHX', n: 'Admirals Club', t: 'Concourse B', net: 'ac', w: 'Concourse B, above gates B5 and B7' },
  { a: 'CLT', n: 'Admirals Club', t: 'Concourse B', net: 'ac', w: 'Concourse B, after security, between gates 3 and 5' },
  { a: 'CLT', n: 'Admirals Club', t: 'Concourse D', net: 'ac', w: 'At the intersection of Concourses C and D, after security' },
  { a: 'CLT', n: 'Delta Sky Club', t: 'Concourse A', net: 'sc', st: 'sky!', w: 'Concourse A, past security' },
  { a: 'LGA', n: 'Admirals Club', t: 'Terminal B', net: 'ac', w: 'Terminal B, past security' },
  { a: 'LGA', n: 'United Club', t: 'Terminal B', net: 'uc', w: 'Terminal B, Eastern Concourse' },
  { a: 'LGA', n: 'Chase Sapphire Lounge by The Club', t: 'Terminal B', net: 'cs', w: 'Terminal B, on the bridge before gates 40–59' },
  { a: 'LGA', n: 'The Centurion Lounge', t: 'Terminal B', net: 'cx', w: 'Terminal B, fourth floor, past security' },
  { a: 'PHL', n: 'Admirals Club', t: 'Terminal A', net: 'ac', w: 'A West, mezzanine level between gates A15 and A16' },
  { a: 'PHL', n: 'Admirals Club', t: 'Terminal B/C', net: 'ac', w: 'Third floor between Terminals B and C' },
  { a: 'PHL', n: 'Admirals Club', t: 'Terminal F', net: 'ac', w: 'Level 2, above the food court' },
  { a: 'PHL', n: 'Chase Sapphire Lounge by The Club', t: 'Terminal D/E connector', net: 'cs', w: 'Terminal D/E connector' },
  { a: 'PHL', n: 'The Centurion Lounge', t: 'Terminal A West', net: 'cx', w: 'Terminal A West, by gate A14' },
  { a: 'SLC', n: 'Delta Sky Club', t: 'Concourse B', net: 'sc', st: 'sky!', w: 'Concourse B, past security' },
  { a: 'SLC', n: 'The Centurion Lounge', t: 'Concourse B', net: 'cx', w: 'Concourse B, next to gate B31' },
  { a: 'PDX', n: 'Alaska Lounge', t: 'South Hall', net: 'al', w: 'South Hall, mezzanine level' },
  { a: 'LAX', n: 'Delta One Lounge', t: 'Terminal 2', tk: 'Same-day Delta One ticket, or Delta 360 members on a same-day Delta First ticket', w: 'Terminal 2, mezzanine level' },
  { a: 'SFO', n: 'Admirals Club', t: 'Terminal 1', net: 'ac', w: 'Terminal 1, after security, near gate B13' },
  { a: 'SFO', n: 'Alaska Lounge', t: 'Terminal 1', net: 'al', w: 'Terminal 1, across from gate B6' },
  { a: 'DFW', n: 'Admirals Club', t: 'Terminal A', net: 'ac', w: 'Terminal A, past security' },
  { a: 'DFW', n: 'Admirals Club', t: 'Terminal B', net: 'ac', w: 'Terminal B, after security, between gates B3 and B4' },
  { a: 'DFW', n: 'Admirals Club', t: 'Terminal C', net: 'ac', w: 'Terminal C, past security' },
  { a: 'DFW', n: 'Admirals Club', t: 'Terminal E', net: 'ac', w: 'E Satellite Terminal, mezzanine level' },
  { a: 'DFW', n: 'Chase Sapphire Lounge by The Club', t: 'Terminal D', net: 'cs', w: 'Terminal D, near gate D25' },
  { a: 'DEN', n: 'Admirals Club', t: 'Concourse C', net: 'ac', w: 'Concourse C, mezzanine level after security, near gate 32' },
  { a: 'DEN', n: 'Delta Sky Club', t: 'Concourse A', net: 'sc', st: 'sky!', w: 'Concourse A, past security' },
  { a: 'ORD', n: 'Delta Sky Club', t: 'Terminal 5', net: 'sc', st: 'sky!', w: 'Terminal 5, past security' },
  { a: 'ATL', n: 'Delta Sky Club', t: 'Concourse D', net: 'sc', st: 'sky!', w: 'Concourse D, past security' },
  { a: 'ATL', n: 'The Centurion Lounge', t: 'Concourse E', net: 'cx', w: 'Concourse E, next to gate E11' },
  { a: 'BOS', n: 'Admirals Club', t: 'Terminal B', net: 'ac', w: 'Terminal B, past security' },
  { a: 'BOS', n: 'Delta Sky Club', t: 'Terminal E', net: 'sc', st: 'sky!', w: 'Terminal E, near gate E13' },
  { a: 'BOS', n: 'Delta One Lounge', t: 'Terminal E', tk: 'Same-day Delta One ticket, or Delta 360 members on a same-day Delta First ticket', w: 'Terminal E, entered through the E13 Delta Sky Club' },
  { a: 'DCA', n: 'Admirals Club', t: 'Terminal 2, Concourse C', net: 'ac', w: 'Terminal 2, Concourse C, mezzanine level, near gate C24' },
  { a: 'DCA', n: 'Admirals Club', t: 'Terminal 2, Concourse E', net: 'ac', w: 'Terminal 2, Concourse E, mezzanine level, near gate E46' },
  { a: 'DCA', n: 'The Centurion Lounge', t: 'Terminal 2', net: 'cx', w: 'Terminal 2, off the main departure hall, near the A and B gates' },
  { a: 'IAD', n: 'Capital One Lounge', t: 'Main Terminal', net: 'co', w: 'Main Terminal, after the TSA PreCheck and CLEAR checkpoints' },
  { a: 'RDU', n: 'Admirals Club', t: 'Terminal 2', net: 'ac', w: 'Terminal 2, after security, across from gates C1 and C3' },
  { a: 'ANC', n: 'Alaska Lounge', t: 'Concourse C', net: 'al', w: 'Concourse C, near gate C-1' },
  { a: 'YYZ', n: 'Air Canada Maple Leaf Lounge', t: 'Terminal 1', st: 'star', tk: 'Business class on Air Canada or a Star Alliance flight', w: 'Terminal 1, international departures, past security' },
  { a: 'YVR', n: 'Air Canada Maple Leaf Lounge', t: 'International (Pier D)', st: 'star', tk: 'Business class on Air Canada or a Star Alliance flight', w: 'International departures, Pier D, past security' },
  { a: 'YUL', n: 'Air Canada Maple Leaf Lounge', t: 'International', st: 'star', tk: 'Business class on Air Canada or a Star Alliance flight', w: 'International departures, past security' },
  { a: 'YYC', n: 'Air Canada Maple Leaf Lounge', t: 'Concourse A', st: 'star', tk: 'Business class on Air Canada or a Star Alliance flight', w: 'Concourse A, past security (domestic and international)' },
  { a: 'YEG', n: 'Air Canada Maple Leaf Lounge', t: 'South Terminal', st: 'star', tk: 'Business class on Air Canada or a Star Alliance flight', w: 'South Terminal, past security' },
  { a: 'YOW', n: 'Air Canada Maple Leaf Lounge', t: 'Domestic', st: 'star', tk: 'Business class on Air Canada or a Star Alliance flight', w: 'Domestic departures, past security' },
  { a: 'CDG', n: 'Air Canada Maple Leaf Lounge', t: 'Terminal 2A', st: 'star', tk: 'Business class on Air Canada or a Star Alliance flight', w: 'Terminal 2A, past security' },
  { a: 'LHR', n: 'No1 Lounge', t: 'Terminal 2', net: 'pp', w: 'Terminal 2' },
  { a: 'LHR', n: 'My Lounge', t: 'Terminal 3', net: 'pp', w: 'Terminal 3' },
  { a: 'LHR', n: 'Plaza Premium Lounge', t: 'Terminal 3', net: 'pp', w: 'Terminal 3' },
  { a: 'LHR', n: 'Plaza Premium Lounge', t: 'Terminal 4', net: 'pp', w: 'Terminal 4' },
  { a: 'LHR', n: 'Plaza Premium Lounge', t: 'Terminal 5', net: 'pp', w: 'Terminal 5' },
  { a: 'LGW', n: 'No1 Lounge', t: 'South Terminal', net: 'pp', w: 'South Terminal, past security' },
  { a: 'LGW', n: 'No1 Lounge', t: 'North Terminal', net: 'pp', w: 'North Terminal' },
  { a: 'LGW', n: 'My Lounge', t: 'North Terminal', net: 'pp', w: 'North Terminal' },
  { a: 'LGW', n: 'My Lounge', t: 'South Terminal', net: 'pp', w: 'South Terminal' },
  { a: 'LGW', n: 'Plaza Premium Lounge', t: 'North Terminal', net: 'pp', w: 'North Terminal' },
  { a: 'LGW', n: 'Club Aspire Lounge', t: 'South Terminal', net: 'pp', w: 'South Terminal' },
  { a: 'DUB', n: 'Aer Lingus Lounge', t: 'Terminal 2', tk: 'Aer Lingus passengers who qualify; check Aer Lingus for the rules', w: 'Terminal 2, down the escalator past the retail area' },
  { a: 'DUB', n: 'Liffey Lounge', t: 'Between Terminals 1 and 2', net: 'pp', w: 'Between Terminals 1 and 2' },
  { a: 'AMS', n: 'Aspire Lounge (No. 26)', t: 'Departure Hall 1', net: 'pp', w: 'Departure Hall 1' },
  { a: 'AMS', n: 'Aspire Lounge (No. 41)', t: 'Departure Hall 2', net: 'pp', w: 'Departure Hall 2' },
  { a: 'FRA', n: 'LuxxLounge', t: 'Terminal 1', net: 'pp', w: 'Terminal 1' },
  { a: 'IST', n: 'IGA Lounge', t: 'International Terminal', net: 'pp', w: 'International Terminal' },
  { a: 'MAD', n: 'Sala VIP Cibeles', t: 'Terminal 1', net: 'pp', w: 'Terminal 1' },
  { a: 'MAD', n: 'Sala VIP Puerta de Alcalá', t: 'Terminal 2', net: 'pp', w: 'Terminal 2' },
  { a: 'MAD', n: 'Sala VIP Puerta del Sol', t: 'Terminal 3', net: 'pp', w: 'Terminal 3' },
  { a: 'MAD', n: 'Sala VIP Plaza Mayor', t: 'Terminal 4', net: 'pp', w: 'Terminal 4' },
  { a: 'MAD', n: 'Neptuno Lounge', t: 'Terminal 4 (Satellite)', net: 'pp', w: 'Terminal 4 Satellite' },
  { a: 'BCN', n: 'Premium VIP Lounge', t: 'Terminal 1', net: 'pp', w: 'Terminal 1' },
  { a: 'BCN', n: 'Sala VIP Pau Casals', t: 'Terminal 1', net: 'pp', w: 'Terminal 1' },
  { a: 'BCN', n: 'Sala VIP Miró', t: 'Terminal 1', net: 'pp', w: 'Terminal 1' },
  { a: 'BCN', n: 'Sala VIP Canudas', t: 'Terminal 2', net: 'pp', w: 'Terminal 2' },
  { a: 'FCO', n: 'Prima Vista Lounge', t: 'Terminal 1', net: 'pp', w: 'Terminal 1' },
  { a: 'FCO', n: 'Plaza Premium Lounge', t: 'Terminal 1', net: 'pp', w: 'Terminal 1' },
  { a: 'FCO', n: 'Prima Vista Lounge Portus', t: 'Terminal 3', net: 'pp', w: 'Terminal 3' },
  { a: 'FCO', n: 'Plaza Premium Lounge', t: 'Terminal 3', net: 'pp', w: 'Terminal 3' },
  { a: 'ZRH', n: 'Marhaba Lounge', t: 'Main Terminal', net: 'pp', w: 'Main Terminal' },
  { a: 'ZRH', n: 'Aspire Lounge', t: 'Main Terminal', net: 'pp', w: 'Main Terminal' },
  { a: 'ZRH', n: 'Primeclass Lounge', t: 'Main Terminal', net: 'pp', w: 'Main Terminal' },
  { a: 'DXB', n: 'Plaza Premium Lounge', t: 'Terminal 3', net: 'pp', w: 'Concourse A, between gates A2 and A3, Level 4 (lift from Duty Free)' },
  { a: 'HKG', n: 'The Centurion Lounge', t: 'Terminal 1', net: 'cx', w: 'Terminal 1, near gate 60' },
  { a: 'HKG', n: 'Cathay Pacific The Deck', t: 'Terminal 1', tk: 'Business class on Cathay Pacific', w: 'Level 7, Terminal 1, near gate 6' },
  { a: 'HKG', n: 'Qantas Hong Kong Lounge', t: 'Terminal 1', tk: 'Eligible Qantas and oneworld passengers; check Qantas for the rules', w: 'Level 7, Terminal 1, near gate 5' },
  { a: 'ICN', n: 'Sky Hub Lounge', t: 'Terminal 2', net: 'pp', w: 'East Wing, 4th floor, next to gate 268' },
  { a: 'TPE', n: 'Plaza Premium Lounge (Zone A1)', t: 'Terminal 2', net: 'pp', w: 'Level 4 departure hall, past security and passport control' },
  { a: 'KUL', n: 'Plaza Premium Lounge', t: 'Terminal 1', net: 'pp', w: 'Contact Pier, international departures, near gate G2' },
  { a: 'DEL', n: 'Domestic Lounge', t: 'Terminal 3', net: 'pp' },
  { a: 'JNB', n: 'Bidvest Premier Lounge', t: 'Terminal B (domestic)', net: 'pp', w: 'After security, escalators behind the sweet shop down to the lower level' },
  { a: 'MEX', n: 'The Centurion Lounge', t: 'Terminal 1', net: 'cx' },
  { a: 'MEX', n: 'The Centurion Lounge', t: 'Terminal 2', net: 'cx' },
];
