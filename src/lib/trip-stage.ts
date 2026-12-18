import type { ItineraryItem, Trip } from './types';

/**
 * Where a trip is in its life. It sets itself from the trip's dates and plans, so nobody has to manage it:
 * - dreaming: no dates yet
 * - planning: has dates, nothing booked
 * - booked: at least one flight/ride or stay on the itinerary is marked ✓ Booked (has a confirmation)
 * - past: the dates are over
 * The owner can pin dreaming, planning or booked from Trip settings (trips.stage, trip-stages.sql).
 * Past always wins once the dates are over.
 */
export type TripStage = 'dreaming' | 'planning' | 'booked' | 'past';
/** The stages an owner can pin by hand. */
export type TripStageOverride = Exclude<TripStage, 'past'>;

export const STAGE_LABEL: Record<TripStage, string> = {
  dreaming: 'Dreaming',
  planning: 'Planning',
  booked: 'Booked',
  past: 'Past',
};

export const STAGE_HINT: Record<TripStage, string> = {
  dreaming: 'Dreaming: no dates yet',
  planning: 'Planning: dates set, nothing booked yet',
  booked: 'Booked: a flight or stay is booked',
  past: 'Past: the dates are over',
};

/** A flight, ride or stay on the itinerary (not an idea) that is marked ✓ Booked. */
export const isBookedItem = (i: ItineraryItem) => !!i.day && (i.category === 'travel' || i.category === 'stay') && (!!i.details?.confirmation || !!i.details?.hasConfirmation || !!i.details?.booked);

/** The stage worked out from dates and plans alone, ignoring any override. */
export function autoStage(trip: Trip, items: ItineraryItem[], today: string): TripStage {
  const end = trip.endDate ?? trip.startDate;
  if (!trip.startDate || !end) return 'dreaming';
  if (end < today) return 'past';
  return items.some((i) => i.tripId === trip.id && isBookedItem(i)) ? 'booked' : 'planning';
}

/** The stage to show: past once the dates are over, else the owner's pick, else the automatic one. */
export function tripStage(trip: Trip, items: ItineraryItem[], today: string): TripStage {
  const auto = autoStage(trip, items, today);
  if (auto === 'past') return 'past';
  return trip.stage ?? auto;
}
