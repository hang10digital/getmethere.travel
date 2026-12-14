import type { Category, ItemDetails, ItineraryItem } from './types';

export type Subtype = { value: string; label: string; icon: string };

export const CATEGORIES: { value: Category; label: string; icon: string; subtypes: Subtype[] }[] = [
  {
    value: 'travel',
    label: 'Travel',
    icon: '✈️',
    subtypes: [
      { value: 'flight', label: 'Flight', icon: '✈️' },
      { value: 'train', label: 'Train', icon: '🚆' },
      { value: 'bus', label: 'Bus', icon: '🚌' },
      { value: 'car', label: 'Drive', icon: '🚗' },
      { value: 'ferry', label: 'Ferry', icon: '⛴️' },
      { value: 'other', label: 'Other', icon: '🧭' },
    ],
  },
  {
    value: 'stay',
    label: 'Stay',
    icon: '🏨',
    subtypes: [
      { value: 'hotel', label: 'Hotel', icon: '🏨' },
      { value: 'hostel', label: 'Hostel', icon: '🛏️' },
      { value: 'rental', label: 'Airbnb / rental', icon: '🏠' },
      { value: 'camping', label: 'Camping', icon: '⛺' },
      { value: 'other', label: 'Other', icon: '🛌' },
    ],
  },
  {
    value: 'activity',
    label: 'Activity',
    icon: '📍',
    subtypes: [
      { value: 'hike', label: 'Hike', icon: '🥾' },
      { value: 'tour', label: 'Tour', icon: '🗺️' },
      { value: 'food', label: 'Food & drink', icon: '🍽️' },
      { value: 'beach', label: 'Beach', icon: '🏖️' },
      { value: 'museum', label: 'Museum', icon: '🏛️' },
      { value: 'nightlife', label: 'Nightlife', icon: '🎶' },
      { value: 'other', label: 'Other', icon: '🎟️' },
    ],
  },
  {
    value: 'other',
    label: 'Other',
    icon: '📌',
    subtypes: [
      { value: 'car-rental', label: 'Car rental', icon: '🚙' },
      { value: 'insurance', label: 'Insurance', icon: '🛡️' },
      { value: 'reservation', label: 'Reservation', icon: '🎫' },
      { value: 'note', label: 'Note', icon: '📝' },
      { value: 'lounge', label: 'Lounge', icon: '🛋️' },
      { value: 'other', label: 'Other', icon: '📌' },
    ],
  },
];

export function categoryOf(category: Category) {
  return CATEGORIES.find((c) => c.value === category) ?? CATEGORIES[3];
}

export function subtypeOf(category: Category, subtype: string): Subtype {
  const c = categoryOf(category);
  return c.subtypes.find((s) => s.value === subtype) ?? c.subtypes[c.subtypes.length - 1];
}

/** Sort key so items within a day appear in time order; untimed items go last. */
export const itemTime = (item: Pick<ItineraryItem, 'time'> & { details?: ItemDetails }) => item.time ?? item.details?.sortAt ?? '99:99';

/** The trip's first and last day, from its items. */
export function tripDates(items: ItineraryItem[]): { start: string | null; end: string | null } {
  const days = items.flatMap((i) => [i.day, i.details.endDay]).filter((d): d is string => !!d).sort();
  return { start: days[0] ?? null, end: days[days.length - 1] ?? null };
}

/** Places the trip visits, in itinerary order, from travel destinations and item locations. */
export function tripPlaces(items: ItineraryItem[]): string[] {
  const ordered = [...items].sort((a, b) => `${a.day ?? '9999'}${itemTime(a)}`.localeCompare(`${b.day ?? '9999'}${itemTime(b)}`));
  const places: string[] = [];
  for (const i of ordered) {
    const place = i.category === 'travel' ? i.details.to : i.details.location;
    if (place && !places.includes(place.trim())) places.push(place.trim());
  }
  return places;
}

/** Is a plan a rental car? Older trips sometimes saved it as a "Drive" called "Pick up the rental". */
export const isCarRental = (i: Pick<ItineraryItem, 'category' | 'subtype' | 'title'>) =>
  (i.category === 'other' && i.subtype === 'car-rental') || (i.category === 'travel' && i.subtype === 'car' && /rent|hire|pick ?up/i.test(i.title));

/**
 * The town a trip is in on a day, so place search looks there first: the stay that night, else the trip's
 * destination, else where that day's plans are, else the first place the trip visits.
 */
export function tripTownOn(items: ItineraryItem[], day: string | null, destination?: string): string | undefined {
  const at = (s?: string) => s?.trim() || undefined;
  if (day) {
    const stay = items.find((i) => i.category === 'stay' && i.day && i.day <= day && (i.details.endDay ?? i.day) > day && at(i.details.location));
    if (stay) return at(stay.details.location);
  }
  if (at(destination)) return at(destination);
  if (day) {
    const there = items.find((i) => i.day === day && i.category !== 'travel' && at(i.details.location));
    if (there) return at(there.details.location);
  }
  return tripPlaces(items)[0];
}
