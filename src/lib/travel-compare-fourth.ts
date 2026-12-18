import type { TravelHowto } from './travel-howtos';
import { CHECKED_HOWTOS } from './travel-howtos-checked';

/**
 * Fourth batch of comparisons (December 2026), for the Compare topics beyond airlines: hotel elite perks and
 * award-night rules, what travel cards include, the kinds of travel insurance, phone plans abroad, PreCheck /
 * Global Entry / CLEAR / NEXUS, and lounge networks. Hotel tiers come from rewards-data.ts and card perks from
 * the card guides, so those tables stay in step with the program and card pages. The rest was checked against
 * the sources listed on each, December 2026; recheck in the weekly slot (fees and guest rules move often).
 */

/** An article rewritten in the Data health pass (travel-howtos-checked.ts), kept in its place in this list. */
function checked(id: string): TravelHowto {
  const a = CHECKED_HOWTOS.find((x) => x.id === id);
  if (!a) throw new Error(`No checked article ${id}`);
  return a;
}

export const FOURTH_COMPARES: TravelHowto[] = [
  // ---------------------------------------------------------------- Hotels
  checked('hotel-elite-perks'),
  checked('hotel-award-nights'),

  // ---------------------------------------------------------------- Cards and cover
  checked('travel-card-perks'),
  checked('travel-insurance-types'),

  // ---------------------------------------------------------------- Airports and lounges
  checked('trusted-traveller-programs'),
  checked('lounge-access-compared'),
  // ---------------------------------------------------------------- On the go
  checked('phone-plans-abroad'),
];
