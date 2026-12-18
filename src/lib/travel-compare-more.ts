import { CHECKED_HOWTOS } from './travel-howtos-checked';
import type { TravelHowto } from './travel-howtos';

/**
 * Second batch of comparisons (December 2026). 'compare' = airline-by-airline tables; 'services' = the things
 * around a trip (eSIMs, insurance, booking sites, rental cars, luggage, rail passes, lounge passes, getting
 * into town). Prices only where comparing them is the point, each with "Checked <month>", refreshed in the
 * weekly slot (project memory travel-howtos.md). Provider names are facts, not endorsements: no paid placement.
 */

/** An article rewritten in the Data health pass (travel-howtos-checked.ts), kept in its place in this list. */
function checked(id: string): TravelHowto {
  const a = CHECKED_HOWTOS.find((x) => x.id === id);
  if (!a) throw new Error(`No checked article ${id}`);
  return a;
}

export const MORE_COMPARES: TravelHowto[] = [
  // ---------------------------------------------------------------- Compare airlines
  checked('seat-and-change-fees'),
  checked('pets-by-airline'),
  checked('babies-by-airline'),
  checked('premium-economy-compared'),
  checked('airline-status-compared'),
  // ---------------------------------------------------------------- Compare services
  checked('esim-providers'),
  checked('travel-insurance-providers'),
  checked('hotel-booking-sites'),
  checked('rental-car-companies'),
  checked('lounge-day-passes'),
  checked('carry-on-luggage-compared'),
  checked('rail-passes'),
  checked('airport-to-city'),
];
