import { openTripPicker } from '@/components/trip-pick-state';
import { itemIsListed, placeKeyOf } from '@/lib/discover';
import type { Heartable } from '@/lib/hearts';
import { askToJoin } from '@/lib/join-prompt';
import { itemPlaceName } from '@/lib/plan-kind';
import { getState, selectCurrentUser, type NewItem } from '@/lib/store';
import type { FlightLeg, ItemDetails, ItineraryItem } from '@/lib/types';

/*
 * Taking one plan from someone else's trip into one of yours: the + on each plan and idea of a trip
 * you don't plan, and on the plans in a trip's quick look. It opens the shared Add to trip picker, so
 * it lands in your trip's Ideas (Pick a day then puts it on the itinerary), with Undo.
 */

/**
 * Only what describes the plan itself, never what is the other traveller's: their price, tickets and
 * files (other tables, never read here), confirmation number, notes, tips, who's going, guests, to-dos,
 * bookings, points, polls and their dates. A list of what to keep (not what to drop), so a private
 * field added to plans later stays behind until someone decides it's safe.
 */
export function takeablePlan(item: Pick<ItineraryItem, 'category' | 'subtype' | 'title' | 'time' | 'details'>): NewItem {
  const d = item.details;
  const keep: ItemDetails = {
    // Where it is: the town, the street address, and the real place it happens at (catalog link).
    location: d.location,
    address: d.address,
    placeName: d.placeName,
    googlePlaceId: d.googlePlaceId,
    everyday: d.everyday,
    idea: d.idea,
    loungeId: d.loungeId,
    // Getting there: the route and the operator, without anyone's booking.
    from: d.from,
    to: d.to,
    fromAddress: d.fromAddress,
    toAddress: d.toAddress,
    dropoff: d.dropoff,
    fromCode: d.fromCode,
    toCode: d.toCode,
    airline: d.airline,
    flightNumber: d.flightNumber,
    legs: d.legs?.map(({ day: _d, endDay: _e, ...leg }): FlightLeg => leg),
    timesTypical: d.timesTypical,
    // How long it takes: kept as a time of day and an end time, so it keeps its length once on a day.
    endTime: d.endTime,
    // A photo of the place is fine; one the traveller uploaded to their own plan (or a phone's data URL
    // in demo mode) is theirs, and the plan finds the place's own photo instead.
    photoUrl: d.photoUrl && !/\/storage\/v1\/object\/.*\/items\/|^data:/.test(d.photoUrl) ? d.photoUrl : undefined,
  };
  const details = Object.fromEntries(Object.entries(keep).filter(([, v]) => v !== undefined && v !== '')) as ItemDetails;
  return { category: item.category, subtype: item.subtype, title: item.title.trim(), day: null, time: item.time, details };
}

/** The town for the picker's suggested trips: where it is, or where a journey goes. */
export const planWhere = (item: Pick<ItineraryItem, 'category' | 'details'>) =>
  item.category === 'travel' ? item.details.to : item.details.location ?? item.details.to;

/**
 * Opens Add to trip for one plan of someone else's trip. Signed out: the sign-up sheet first, and the
 * picker opens once they're in (also after an email-confirmation link, from `tripId` and the plan's id).
 */
export function takePlan(item: ItineraryItem) {
  if (!selectCurrentUser(getState())) {
    askToJoin({
      reason: 'add',
      name: item.title.trim(),
      resume: () => takePlan(item),
      persist: { kind: 'take-plan', tripId: item.tripId, itemId: item.id },
    });
    return;
  }
  openTripPicker({ name: item.title.trim(), where: planWhere(item), items: [takeablePlan(item)] });
}

/**
 * What Save keeps for a plan: its real place (a hotel, a sight, a restaurant) or its lounge, the same
 * saved thing as that place's own card and page. Null for drives, flights, towns and loose ideas, and
 * for everyday stops, which have no public page (same rule as hasPlacePage in place-card.tsx).
 */
export function planHeart(plan: Pick<ItineraryItem, 'category' | 'subtype' | 'title' | 'details'>): Heartable | null {
  const d = plan.details;
  if (d.loungeId) return { kind: 'lounge', key: d.loungeId, name: plan.title.trim() };
  const real =
    ((plan.category === 'stay' && plan.subtype !== 'rental') || (plan.category === 'activity' && itemPlaceName(plan) !== null)) && itemIsListed(plan);
  if (!real) return null;
  const name = itemPlaceName(plan) ?? plan.title.trim();
  return { kind: 'place', key: placeKeyOf(name, d.location), name, category: plan.category, subtype: plan.subtype, location: d.location, photoUrl: takeablePlan({ ...plan, time: null }).details.photoUrl };
}
