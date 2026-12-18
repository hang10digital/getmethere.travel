import { CHECKED_HOWTOS } from './travel-howtos-checked';
import type { TravelHowto } from './travel-howtos';

/** An article rewritten in the Data health pass (travel-howtos-checked.ts), kept in its place in this list. */
function checked(id: string): TravelHowto {
  const found = CHECKED_HOWTOS.find((h) => h.id === id);
  if (!found) throw new Error(`No checked article ${id}`);
  return found;
}

/**
 * Second batch of travel how-tos (December 2026): bumped flights, driving abroad, medicine, accessible travel,
 * pregnancy, solo trips, long flights, when to book, hotel tips, multi-city trips, food and water, drones,
 * surf trips, the glossary, and "travelling with…" pieces. Same rules as travel-howtos.ts: our own words,
 * facts checked, "Checked <month>", no prices except where the comparison is the point.
 */

export const MORE_HOWTOS: TravelHowto[] = [
  // ---------------------------------------------------------------- At the airport
  checked('bumped-from-a-flight'),
  checked('long-haul-flights'),
  // ---------------------------------------------------------------- Before you go
  checked('when-to-book-flights'),
  checked('multi-city-trips'),
  checked('medication-abroad'),
  checked('driving-abroad'),
  checked('drone-rules'),
  checked('travel-glossary'),
  // ---------------------------------------------------------------- On the trip
  checked('hotel-tips'),
  checked('food-and-water-safety'),
  checked('surf-trips'),
  // ---------------------------------------------------------------- Travelling with…
  checked('accessible-travel'),
  checked('pregnant-travel'),
  checked('solo-travel'),
  checked('health-entry-rules'),
];
