import type { TravelHowto } from './travel-howtos';
import { CHECKED_HOWTOS } from './travel-howtos-checked';

/** An article rewritten in the Data health pass (travel-howtos-checked.ts), kept in its place in this list. */
function checked(id: string): TravelHowto {
  const g = CHECKED_HOWTOS.find((x) => x.id === id);
  if (!g) throw new Error(`No rewritten article ${id}`);
  return g;
}

/**
 * Third batch of comparisons (December 2026): seat width, meals and family seating by airline, budget airlines
 * in Europe and Asia, hotel loyalty programs, cards with no foreign transaction fee, and plug adapters and power
 * banks. All of them are now rewritten in travel-howtos-checked.ts. Checked December 2026; recheck in the weekly slot.
 */

export const THIRD_COMPARES: TravelHowto[] = [
  checked('seat-width-by-plane'),
  checked('airline-meals'),
  checked('family-seating-by-airline'),
  checked('budget-airlines-europe-asia'),
  checked('hotel-programs-compared'),
  checked('no-foreign-fee-cards'),
  checked('adapters-and-power-banks'),
];
