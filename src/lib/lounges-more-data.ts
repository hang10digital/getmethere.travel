/**
 * More airport lounges (December 2026): the next set of airports after the starter list.
 * Facts here are limited to what's stable and well known: which lounge is at which airport and terminal,
 * and who gets in (card networks, alliance status, ticket). No opening hours: lounge hours move too often,
 * so the lounge page shows typical hours for its kind. Anything we weren't sure of was left out.
 * Compact rows keep this file readable; lounges.ts expands them into full Lounge records.
 */
import type { AllianceLevel, Network } from './wallet';

export type MoreAirport = { code: string; name: string; city: string; country: string; aliases: string[] };

export const MORE_AIRPORTS: MoreAirport[] = [
  { code: 'PHX', name: 'Phoenix Sky Harbor International', city: 'Phoenix', country: 'United States', aliases: ['phoenix', 'sky harbor'] },
  { code: 'CLT', name: 'Charlotte Douglas International', city: 'Charlotte', country: 'United States', aliases: ['charlotte'] },
  { code: 'EWR', name: 'Newark Liberty International', city: 'Newark', country: 'United States', aliases: ['newark', 'new york', 'nyc'] },
  { code: 'LGA', name: 'New York LaGuardia', city: 'New York', country: 'United States', aliases: ['new york', 'nyc', 'laguardia'] },
  { code: 'DTW', name: 'Detroit Metropolitan Wayne County', city: 'Detroit', country: 'United States', aliases: ['detroit'] },
  { code: 'MSP', name: 'Minneapolis-Saint Paul International', city: 'Minneapolis', country: 'United States', aliases: ['minneapolis', 'saint paul', 'st paul'] },
  { code: 'PHL', name: 'Philadelphia International', city: 'Philadelphia', country: 'United States', aliases: ['philadelphia', 'philly'] },
  { code: 'SLC', name: 'Salt Lake City International', city: 'Salt Lake City', country: 'United States', aliases: ['salt lake city', 'salt lake'] },
  { code: 'PDX', name: 'Portland International', city: 'Portland', country: 'United States', aliases: ['portland'] },
  { code: 'YYZ', name: 'Toronto Pearson International', city: 'Toronto', country: 'Canada', aliases: ['toronto', 'pearson'] },
  { code: 'YVR', name: 'Vancouver International', city: 'Vancouver', country: 'Canada', aliases: ['vancouver'] },
  { code: 'LGW', name: 'London Gatwick', city: 'London', country: 'United Kingdom', aliases: ['london', 'gatwick'] },
  { code: 'DUB', name: 'Dublin Airport', city: 'Dublin', country: 'Ireland', aliases: ['dublin'] },
  { code: 'AMS', name: 'Amsterdam Schiphol', city: 'Amsterdam', country: 'Netherlands', aliases: ['amsterdam', 'schiphol'] },
  { code: 'MUC', name: 'Munich Airport', city: 'Munich', country: 'Germany', aliases: ['munich', 'münchen'] },
  { code: 'HEL', name: 'Helsinki-Vantaa', city: 'Helsinki', country: 'Finland', aliases: ['helsinki', 'vantaa'] },
  { code: 'BKK', name: 'Bangkok Suvarnabhumi', city: 'Bangkok', country: 'Thailand', aliases: ['bangkok', 'suvarnabhumi'] },
  { code: 'KIX', name: 'Osaka Kansai International', city: 'Osaka', country: 'Japan', aliases: ['osaka', 'kansai'] },
  { code: 'MEL', name: 'Melbourne Airport', city: 'Melbourne', country: 'Australia', aliases: ['melbourne', 'tullamarine'] },
  { code: 'AKL', name: 'Auckland Airport', city: 'Auckland', country: 'New Zealand', aliases: ['auckland'] },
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
  // Phoenix
  { a: 'PHX', n: 'The Centurion Lounge', t: 'Terminal 4', net: 'cx', w: 'Terminal 4, past security' },
  { a: 'PHX', n: 'Admirals Club', t: 'Terminal 4', net: 'ac', st: 'ow!', w: 'Terminal 4, past security, near the American gates' },
  { a: 'PHX', n: 'Escape Lounge', t: 'Terminal 4', net: 'pp', w: 'Terminal 4, past security' },
  // Charlotte
  { a: 'CLT', n: 'Admirals Club', t: 'Several concourses', net: 'ac', st: 'ow!', w: 'American runs more than one club across the concourses; check the airport map for the closest to your gate' },
  // New York Newark
  { a: 'EWR', n: 'United Polaris Lounge', t: 'Terminal C', tk: 'Polaris business class on a long-haul flight', w: 'Terminal C, past security', h: 'Sit-down dining, showers and quiet seating for long-haul United passengers.' },
  { a: 'EWR', n: 'United Club', t: 'Terminal C', net: 'uc', st: 'star!', w: 'Terminal C, past security, near the United gates' },
  // New York LaGuardia
  { a: 'LGA', n: 'Delta Sky Club', t: 'Terminal C', net: 'sc', st: 'sky!', w: 'Terminal C, past security, near the Delta gates' },
  { a: 'LGA', n: 'Admirals Club', t: 'Terminal B', net: 'ac', st: 'ow!', w: 'Terminal B, past security' },
  { a: 'LGA', n: 'United Club', t: 'Terminal B', net: 'uc', st: 'star!', w: 'Terminal B, past security' },
  // Detroit
  { a: 'DTW', n: 'Delta Sky Club', t: 'McNamara Terminal', net: 'sc', st: 'sky!', w: 'McNamara Terminal, past security; Delta has several clubs along the concourse' },
  // Minneapolis
  { a: 'MSP', n: 'Delta Sky Club', t: 'Terminal 1', net: 'sc', st: 'sky!', w: 'Terminal 1, past security; Delta has more than one club here' },
  // Philadelphia
  { a: 'PHL', n: 'Admirals Club', t: 'Several terminals', net: 'ac', st: 'ow!', w: 'American has clubs in more than one terminal at its hub; check the airport map for the closest to your gate' },
  // Salt Lake City
  { a: 'SLC', n: 'Delta Sky Club', t: 'Concourse A', net: 'sc', st: 'sky!', w: 'Concourse A, past security; Delta has more than one club here' },
  // Portland
  { a: 'PDX', n: 'Alaska Lounge', t: 'Concourse C', net: 'al', st: 'ow!', w: 'Concourse C, past security' },
  // Los Angeles
  { a: 'LAX', n: 'British Airways Galleries Lounge', t: 'Tom Bradley International', st: 'ow', tk: 'Business class on a oneworld flight', w: 'Tom Bradley International, past security' },
  { a: 'LAX', n: 'Qantas First Lounge', t: 'Tom Bradley International', st: 'owe', tk: 'First class on Qantas or another oneworld airline', w: 'Tom Bradley International, past security', h: 'A quiet first class lounge with a dining room, popular before the long flights to Australia.' },
  // San Francisco
  { a: 'SFO', n: 'Alaska Lounge', t: 'Terminal 2', net: 'al', st: 'ow!', w: 'Terminal 2, past security' },
  { a: 'SFO', n: 'Delta Sky Club', t: 'Terminal 1', net: 'sc', st: 'sky!', w: 'Terminal 1 (Harvey Milk), past security' },
  { a: 'SFO', n: 'Admirals Club', t: 'International A', net: 'ac', st: 'ow!', w: 'International Terminal, A gates, past security' },
  { a: 'SFO', n: 'Lufthansa Business Lounge', t: 'International G', st: 'star', tk: 'Business class on a Star Alliance flight', w: 'International Terminal, G gates, past security' },
  // Dallas, Denver, Chicago, Atlanta, Boston
  { a: 'DFW', n: 'Admirals Club', t: 'Terminal A', net: 'ac', st: 'ow!', w: 'Terminal A, past security' },
  { a: 'DFW', n: 'Admirals Club', t: 'Terminal C', net: 'ac', st: 'ow!', w: 'Terminal C, past security' },
  { a: 'DEN', n: 'Admirals Club', t: 'Concourse A', net: 'ac', st: 'ow!', w: 'Concourse A, past security' },
  { a: 'ORD', n: 'Delta Sky Club', t: 'Terminal 2', net: 'sc', st: 'sky!', w: 'Terminal 2, past security' },
  { a: 'ATL', n: 'Delta Sky Club', t: 'Concourse B', net: 'sc', st: 'sky!', w: 'Concourse B, past security; Delta runs several clubs across the concourses' },
  { a: 'ATL', n: 'Delta Sky Club', t: 'Concourse E', net: 'sc', st: 'sky!', w: 'Concourse E, past security (the international concourse)' },
  { a: 'BOS', n: 'Admirals Club', t: 'Terminal B', net: 'ac', st: 'ow!', w: 'Terminal B, past security' },
  { a: 'BOS', n: 'United Club', t: 'Terminal B', net: 'uc', st: 'star!', w: 'Terminal B, past security' },
  // Canada
  { a: 'YYZ', n: 'Air Canada Maple Leaf Lounge', t: 'Terminal 1', st: 'star', tk: 'Business class on Air Canada or a Star Alliance flight', w: 'Terminal 1, international departures, past security', h: 'Air Canada has several Maple Leaf Lounges at Pearson; the international one is the biggest.' },
  { a: 'YYZ', n: 'Plaza Premium Lounge', t: 'Terminal 1', net: 'pp', w: 'Terminal 1, past security' },
  { a: 'YVR', n: 'Air Canada Maple Leaf Lounge', t: 'International', st: 'star', tk: 'Business class on Air Canada or a Star Alliance flight', w: 'International terminal, past security' },
  // London Heathrow and Gatwick
  { a: 'LHR', n: 'Lufthansa Business Lounge', t: 'Terminal 2', st: 'star', tk: 'Business class on a Star Alliance flight', w: 'Terminal 2, past security' },
  { a: 'LHR', n: 'SilverKris Lounge', t: 'Terminal 2', st: 'star', tk: 'Business class on Singapore Airlines or a Star Alliance flight', w: 'Terminal 2, past security' },
  { a: 'LHR', n: 'Qantas London Lounge', t: 'Terminal 3', st: 'ow', tk: 'Business class on Qantas or another oneworld airline', w: 'Terminal 3, past security' },
  { a: 'LGW', n: 'No1 Lounge', t: 'South Terminal', net: 'pp', w: 'South Terminal, past security', h: 'Gatwick has a No1 Lounge in each terminal; they take Priority Pass and sell day passes.' },
  // Europe
  { a: 'DUB', n: 'Aer Lingus Lounge', t: 'Terminal 2', st: 'ow', tk: 'Business class on Aer Lingus or a oneworld flight', w: 'Terminal 2, past security' },
  { a: 'AMS', n: 'KLM Crown Lounge 25', t: 'Non-Schengen', st: 'sky', tk: 'Business class on KLM or a SkyTeam flight', w: 'Non-Schengen (international) departures, past passport control', h: 'KLM runs a separate Crown Lounge for Schengen flights; this one is for international departures.' },
  { a: 'AMS', n: 'KLM Crown Lounge 52', t: 'Schengen', st: 'sky', tk: 'Business class on KLM or a SkyTeam flight', w: 'Schengen departures, past security' },
  { a: 'MUC', n: 'Lufthansa Senator Lounge', t: 'Terminal 2', st: 'star', tk: 'First class, or Star Alliance Gold status', w: 'Terminal 2, past security' },
  { a: 'MUC', n: 'Lufthansa Business Lounge', t: 'Satellite (Terminal 2)', st: 'star', tk: 'Business class on a Star Alliance flight', w: 'Satellite building of Terminal 2, past security' },
  { a: 'HEL', n: 'Finnair Lounge', t: 'Terminal 2', st: 'ow', tk: 'Business class on Finnair or a oneworld flight', w: 'Terminal 2, past security', h: 'Finnair has more than one lounge here; the main Finnair Lounge has a sauna.' },
  // Middle East, Asia, Pacific
  { a: 'DXB', n: 'Plaza Premium Lounge', t: 'Terminal 3', net: 'pp', w: 'Terminal 3, past security' },
  { a: 'HKG', n: 'The Centurion Lounge', t: 'Terminal 1', net: 'cx', w: 'Terminal 1, past security' },
  { a: 'HKG', n: 'Cathay Pacific The Deck', t: 'Terminal 1', st: 'ow', tk: 'Business class on Cathay Pacific or a oneworld flight', w: 'Terminal 1, past security', h: 'A Cathay business lounge with a noodle bar and an indoor-outdoor terrace feel.' },
  { a: 'HKG', n: 'Qantas Hong Kong Lounge', t: 'Terminal 1', st: 'ow', tk: 'Business class on Qantas or another oneworld airline', w: 'Terminal 1, past security' },
  { a: 'SIN', n: 'SilverKris Lounge', t: 'Terminal 2', st: 'star', tk: 'Business class on Singapore Airlines or a Star Alliance flight', w: 'Terminal 2, past security' },
  { a: 'SIN', n: 'Qantas Singapore Lounge', t: 'Terminal 1', st: 'ow', tk: 'Business class on Qantas or another oneworld airline', w: 'Terminal 1, past security' },
  { a: 'SIN', n: 'Emirates Lounge', t: 'Terminal 1', tk: 'Emirates business or first class, or Skywards Platinum', w: 'Terminal 1, past security' },
  { a: 'BKK', n: 'Thai Airways Royal Silk Lounge', t: 'Concourse D', st: 'star', tk: 'Business class on Thai or a Star Alliance flight', w: 'Concourse D, past security' },
  { a: 'KIX', n: 'JAL Sakura Lounge', t: 'Terminal 1', st: 'ow', tk: 'Business class on JAL or a oneworld flight', w: 'Terminal 1, past security' },
  { a: 'KIX', n: 'ANA Lounge', t: 'Terminal 1', st: 'star', tk: 'Business class on ANA or a Star Alliance flight', w: 'Terminal 1, past security' },
  { a: 'MEL', n: 'Qantas International Business Lounge', t: 'Terminal 2', st: 'ow', tk: 'Business class on Qantas or another oneworld airline', w: 'Terminal 2 (international), past security' },
  { a: 'MEL', n: 'Qantas International First Lounge', t: 'Terminal 2', st: 'owe', tk: 'First class on Qantas or another oneworld airline', w: 'Terminal 2 (international), past security' },
  { a: 'AKL', n: 'Air New Zealand International Lounge', t: 'International', st: 'star', tk: 'Business class on Air New Zealand or a Star Alliance flight', w: 'International terminal, past security' },
];
