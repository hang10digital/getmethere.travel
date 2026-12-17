import { getState, selectCurrentUser, type NewItem } from '@/lib/store';
import type { ResourceKind, TripSaveable } from '@/lib/trip-resources';
import { askToJoin } from '@/lib/join-prompt';

/*
 * The trip picker's shared state, apart from the picker itself (trip-picker.tsx), so opening it from any
 * page doesn't need the picker's code until it's actually opened: the root layout loads that on first use.
 */

/** What's being added, and where it's from. Either `items` (places, plans) or a saved `resource`. */
export type TripPick = {
  /** "Hash House A Go Go", or "5 places" when adding several. */
  name: string;
  /** The city it's in: picks the suggested trips and names a new trip. */
  where?: string;
  items?: NewItem[];
  /**
   * A price for the first item, saved to the trip's budget when it's added (a searched fare: the whole
   * round trip goes on the flight out). Skipped quietly if the budget tables aren't there yet.
   */
  cost?: { amount: number; currency: string; perPerson: boolean };
  /** A guide, neighbourhood, city, sample day or fare, kept with the trip. */
  resource?: TripSaveable & { kind: ResourceKind };
  /** Name for a trip started from here (default "<where> trip"). */
  newTripTitle?: string;
  /** Dates for a trip started from here (flights: first take-off to last landing). */
  newTripDates?: { start: string; end: string };
  /** Told when it lands in a trip, and again if that's undone. */
  onAdded?: (trip: { id: string; title: string }) => void;
  onUndone?: () => void;
};

export type Added = {
  trip: { id: string; title: string };
  pick: TripPick;
  itemIds: string[];
  newTrip: boolean;
  /** Set once it's been put on a day from the note. */
  day?: string;
};

// ---------- Shared state: the open picker and the note after adding ----------

let request: TripPick | null = null;
/** Set on the first open: the root layout then mounts the picker (and keeps it, for its Undo note). */
let opened = false;
let added: Added | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());
export const subscribeTripPick = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

/** Opens the trip picker. Signed-out visitors get the sign-up sheet; the picker opens once they're in. */
export function openTripPicker(pick: TripPick) {
  if (!selectCurrentUser(getState())) {
    askToJoin({ reason: 'add', name: pick.name, resume: () => openTripPicker(pick) });
    return;
  }
  request = pick;
  added = null;
  opened = true;
  emit();
}

export const closePicker = () => {
  request = null;
  emit();
};
export const setAdded = (a: Added | null) => {
  added = a;
  emit();
};

/** The open request and the note after adding, for useSyncExternalStore. */
export const currentTripPick = () => request;
export const currentTripAdded = () => added;
export const tripPickerOpened = () => opened;
