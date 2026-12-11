/**
 * Time-sensitive ideas for cities: festivals, events and seasons that only happen part of the year.
 *
 * Curated by hand for now and keyed by city (see `cityKeyOf` in discover.ts). Dates are the usual
 * pattern, not this year's exact dates, so the copy says "usually". When we want real, dated
 * listings this should come from an events API (for example Ticketmaster Discovery or PredictHQ)
 * or a table we curate in Supabase.
 */
import type { Category } from './types';

export type EventKind = 'Festival' | 'Event' | 'Season';

export type CityEvent = {
  id: string;
  cityKey: string;
  title: string;
  kind: EventKind;
  months: number[]; // 1 to 12, the months it usually runs in
  when: string; // "Usually late May to mid June"
  blurb: string;
  category: Category;
  subtype: string; // matches item-types.ts so it can be saved into a trip
  icon: string;
};

export const CITY_EVENTS: CityEvent[] = [
  { id: 'vivid', cityKey: 'sydney', title: 'Vivid Sydney', kind: 'Festival', months: [5, 6], when: 'Usually late May to mid June', blurb: 'Light shows projected on the Opera House and around the harbour, plus music and talks. Best after dark.', category: 'activity', subtype: 'other', icon: '💡' },
  { id: 'nye', cityKey: 'sydney', title: 'New Year’s Eve fireworks', kind: 'Event', months: [12], when: '31 December', blurb: 'Fireworks over the Harbour Bridge at 9pm and midnight. Popular spots fill up by the afternoon.', category: 'activity', subtype: 'nightlife', icon: '🎆' },
  { id: 'sydney-festival', cityKey: 'sydney', title: 'Sydney Festival', kind: 'Festival', months: [1], when: 'Usually most of January', blurb: 'Three weeks of theatre, music and free outdoor events across the city.', category: 'activity', subtype: 'other', icon: '🎭' },
  { id: 'mardi-gras', cityKey: 'sydney', title: 'Sydney Gay and Lesbian Mardi Gras', kind: 'Festival', months: [2, 3], when: 'Usually mid February to early March', blurb: 'A festival that ends with the big parade down Oxford Street.', category: 'activity', subtype: 'nightlife', icon: '🌈' },
  { id: 'whales', cityKey: 'sydney', title: 'Whale watching season', kind: 'Season', months: [5, 6, 7, 8, 9, 10, 11], when: 'Usually May to November', blurb: 'Humpbacks pass the coast on their migration. Take a boat tour or watch from the headlands.', category: 'activity', subtype: 'tour', icon: '🐋' },
  { id: 'sculpture', cityKey: 'sydney', title: 'Sculpture by the Sea', kind: 'Event', months: [10, 11], when: 'Usually late October to early November', blurb: 'Large sculptures along the Bondi to Tamarama stretch of the coastal walk. Free.', category: 'activity', subtype: 'museum', icon: '🗿' },
  { id: 'jacarandas-syd', cityKey: 'sydney', title: 'Jacaranda season', kind: 'Season', months: [10, 11], when: 'Usually mid October to November', blurb: 'Purple jacarandas bloom across the city. Kirribilli is the classic spot.', category: 'activity', subtype: 'other', icon: '💜' },
  { id: 'santo-antonio', cityKey: 'lisbon', title: 'Festas de Lisboa and Santo António', kind: 'Festival', months: [6], when: 'All June, biggest on the night of 12 June', blurb: 'Street parties, grilled sardines and the parade down Avenida da Liberdade. Alfama is the heart of it.', category: 'activity', subtype: 'nightlife', icon: '🐟' },
  { id: 'jacarandas-lis', cityKey: 'lisbon', title: 'Jacaranda season', kind: 'Season', months: [5, 6], when: 'Usually late May to June', blurb: 'Jacarandas turn whole squares purple. Look around Avenida Dom Carlos I and Largo do Carmo.', category: 'activity', subtype: 'other', icon: '💜' },
  { id: 'sao-joao', cityKey: 'porto', title: 'São João festival', kind: 'Festival', months: [6], when: 'The night of 23 June', blurb: 'The whole city parties all night by the river, with fireworks at midnight and plastic hammers everywhere.', category: 'activity', subtype: 'nightlife', icon: '🎉' },
  { id: 'harvest', cityKey: 'porto', title: 'Douro grape harvest', kind: 'Season', months: [9, 10], when: 'Usually September to early October', blurb: 'Harvest season in the Douro Valley. Some quintas let you join the picking and grape stomping.', category: 'activity', subtype: 'food', icon: '🍇' },
];

export const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function eventsFor(cityKey: string, month?: number): CityEvent[] {
  const events = CITY_EVENTS.filter((e) => e.cityKey === cityKey && (!month || e.months.includes(month)));
  // Soonest first, counting from this month.
  const now = new Date().getMonth() + 1;
  const next = (e: CityEvent) => Math.min(...e.months.map((m) => (m - now + 12) % 12));
  return events.sort((a, b) => next(a) - next(b));
}
