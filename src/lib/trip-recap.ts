import { daysBetween } from './dates';
import { itemTime, tripTownOn } from './item-types';
import { flightsOf } from './travel-stats';
import { tripCountries, tripDestinations, tripRoute, type RouteStop } from './trip-stats';
import type { ItineraryItem, Trip } from './types';

/**
 * A trip's recap, worked out from its plans once it's over: the numbers, the route, each day with what was
 * done, and the photo reel. Nothing here is stored; the journal (trip-journal.ts) is the only thing people add.
 */

export type RecapDay = { day: string; index: number; town?: string; plans: ItineraryItem[] };
export type ReelSlide = { key: string; url: string; title: string; caption: string; day?: string };

export type TripRecap = {
  days: number;
  nights: number;
  /** Places stayed and things done, each once. */
  places: number;
  flights: number;
  flightKm: number;
  /** ISO codes, in trip order. */
  countries: string[];
  /** Destinations (not home), in order. */
  stops: RouteStop[];
  dayList: RecapDay[];
};

const sorted = (items: ItineraryItem[]) => [...items].sort((a, b) => `${a.day ?? '9999'}${itemTime(a)}`.localeCompare(`${b.day ?? '9999'}${itemTime(b)}`));

/** Whether a trip has ended (its last day is before `today`). */
export const tripEnded = (trip: Pick<Trip, 'startDate' | 'endDate'>, today: string) => !!trip.startDate && (trip.endDate ?? trip.startDate) < today;

export function tripRecap(trip: Trip, items: ItineraryItem[]): TripRecap {
  // Only what happened: plans on a day, not loose ideas or options nobody picked.
  const done = sorted(items.filter((i) => i.day && !i.details.idea && !(i.details.choice && !i.details.picked)));
  const start = trip.startDate ?? done[0]?.day ?? null;
  const end = trip.endDate ?? done[done.length - 1]?.details.endDay ?? done[done.length - 1]?.day ?? start;
  const days = start && end ? daysBetween(start, end) : [];
  const flights = flightsOf(done);
  const placeKeys = new Set(
    done.filter((i) => i.category === 'activity' || i.category === 'stay').map((i) => i.details.googlePlaceId ?? (i.details.placeName ?? i.title).trim().toLowerCase()),
  );
  const dayList: RecapDay[] = days.map((day, index) => ({
    day,
    index: index + 1,
    town: tripTownOn(done, day, trip.destination),
    plans: done.filter((i) => i.day === day),
  }));
  return {
    days: days.length,
    nights: Math.max(0, days.length - 1),
    places: placeKeys.size,
    flights: flights.length,
    flightKm: flights.reduce((s, f) => s + (f.km ?? 0), 0),
    countries: tripCountries(tripDestinations(done)),
    stops: tripRoute(done).filter((s) => !s.home),
    dayList,
  };
}

/**
 * The reel: the trip's cover, then a photo for each stay and thing done, in trip order, each once.
 * `photoOf` is the trip page's photo pick (so it matches what the itinerary shows).
 */
export function reelSlides(trip: Trip, recap: TripRecap, photoOf: (item: ItineraryItem) => string | null | undefined): ReelSlide[] {
  const slides: ReelSlide[] = [];
  const seen = new Set<string>();
  const add = (s: ReelSlide) => {
    if (seen.has(s.url)) return;
    seen.add(s.url);
    slides.push(s);
  };
  if (trip.coverUrl?.startsWith('http')) add({ key: 'cover', url: trip.coverUrl, title: trip.title, caption: recap.stops.map((s) => s.name.split(',')[0]).join(' · ') });
  for (const d of recap.dayList) {
    for (const i of d.plans) {
      if (i.category !== 'stay' && i.category !== 'activity') continue;
      const url = photoOf(i);
      if (!url) continue;
      const where = (i.details.location ?? d.town ?? '').split(',')[0].trim();
      add({ key: i.id, url, title: i.details.placeName ?? i.title, caption: [`Day ${d.index}`, where].filter(Boolean).join(' · '), day: d.day });
    }
  }
  return slides;
}
