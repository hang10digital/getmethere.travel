import { createContext, useContext } from 'react';
import { Text } from 'react-native';

import { costLabel, type ItemCost } from '@/lib/budget';
import { itemWhen } from '@/lib/essentials';
import { itemFacts } from '@/lib/item-facts';
import type { Journey } from '@/lib/flight-times';
import { loungeOfItem } from '@/lib/lounges';
import { bookingWords, isBooked, needsBooking } from '@/lib/trip-todos';
import type { ItineraryItem } from '@/lib/types';

import { useTheme } from '@/hooks/use-theme';

import { planLabel } from './item-icon';

/**
 * One way to describe a plan, in every itinerary view (Cards, Day by day, Photos, List, Calendar, Map),
 * so the same drive or hotel never reads two ways:
 *
 *   [icon] TYPE LABEL                 (its own line where the layout has room; else first in the facts)
 *   Title                             (always the plan's own name: "Drive San Diego to Carlsbad")
 *   when · route or place · length · price · ✓ Booked (or To book · Jess M.) · files · comments · 👍 votes
 *   (faces) Just Ana, Sam / Everyone  (WhoFaces: group trips only, never on a solo trip)
 *
 * Flights draw their route, times and length as a timeline, so their facts line starts at the price.
 */

/** What only the trip page knows about a plan: its price (planners), files, comments and votes. */
export type PlanExtras = {
  cost?: ItemCost;
  files?: number;
  comments?: number;
  up?: number;
  down?: number;
  /**
   * "To book · Jess M." (or "To book") on a plan that still needs booking. Only the trip page sets it, and
   * only for the people on the trip: it's the group's own to-do, not something visitors see.
   */
  toBook?: string;
};

/** The To book tag for a plan that still needs booking; '' otherwise. */
export const toBookLabel = (item: ItineraryItem, extras: PlanExtras) => (needsBooking(item) && extras.toBook ? extras.toBook : '');

export const PlanExtrasContext = createContext<(item: ItineraryItem) => PlanExtras>(() => ({}));

/** The price, files, comments and votes of a plan, from the trip page around it (nothing elsewhere). */
export const usePlanExtras = (item: ItineraryItem): PlanExtras => useContext(PlanExtrasContext)(item);

/** "👍 3 · 👎 1". */
export const voteCounts = (up = 0, down = 0) => [up ? `👍 ${up}` : '', down ? `👎 ${down}` : ''].filter(Boolean).join(' · ');

export function planFacts(
  item: ItineraryItem,
  extras: PlanExtras,
  opts: {
    /** Lead with the type ("Drive", "Hotel"): for layouts without a type line (List rows, photo tiles). */
    label?: boolean;
    /** Leave out the time: the List shows it in its own column. */
    when?: boolean;
    /** The flight timeline above already shows times, airports and length. */
    flightDrawn?: boolean;
    /** Leave out Booked / Idea where a tag on the photo already says it. */
    booked?: boolean;
    idea?: boolean;
    /** Leave out what the open card shows in full below (Booked, files, comments, votes). */
    open?: boolean;
    /** Leave out the price, Booked, files, comments and votes (shown apart: planExtraFacts). */
    extras?: boolean;
  } = {},
): string[] {
  const { label = false, when = true, flightDrawn = false, booked = true, idea = true, open = false } = opts;
  // A lounge says where it is in the airport ("SAN · Terminal 2") instead of a town.
  const lounge = loungeOfItem(item);
  const facts = flightDrawn
    ? itemFacts(item, { booked: false }).filter((f) => f.startsWith('For '))
    : lounge
      ? [[lounge.airport, lounge.terminal].filter(Boolean).join(' · ')]
      : itemFacts(item, { booked: false });
  return [
    when && !flightDrawn ? itemWhen(item) : '',
    label ? planLabel(item) : '',
    ...facts,
    idea && !item.day ? 'Idea' : '',
    ...(opts.extras === false ? [] : planExtraFacts(item, extras, { booked, open })),
  ].filter(Boolean);
}

/** The tail of the facts line: price · ✓ Booked · files · comments · votes (a wide photo shows these at its right). */
export function planExtraFacts(item: ItineraryItem, extras: PlanExtras, { booked = true, open = false }: { booked?: boolean; open?: boolean } = {}): string[] {
  const files = extras.files ?? 0;
  const comments = extras.comments ?? 0;
  return [
    extras.cost ? costLabel(extras.cost) : '',
    booked && !open && isBooked(item) ? bookingWords(item).done : '',
    booked && !open ? toBookLabel(item, extras) : '',
    !open && files ? (files === 1 ? 'Ticket attached' : `${files} files`) : '',
    !open && comments ? `${comments} ${comments === 1 ? 'comment' : 'comments'}` : '',
    !open ? voteCounts(extras.up, extras.down) : '',
  ].filter(Boolean);
}

/** A flight's type line: "Flight · Alaska AS1234", or "Flight · LH467 + LH2034" for a connection. */
export function flightLabel(j: Journey): string {
  const s = j.segments;
  if (s.length > 1) {
    const numbers = s.map((x) => x.flightNumber).filter(Boolean);
    return ['Flight', numbers.length ? numbers.join(' + ') : ''].filter(Boolean).join(' · ');
  }
  const f = [s[0].airline, s[0].flightNumber].filter(Boolean).join(' ');
  return f ? `Flight · ${f}` : 'Flight';
}

/**
 * The flight's type line inside a type-label Text: "FLIGHT · " quiet, then the airline and flight number in
 * full-strength text, so the number reads at a glance on a closed card.
 */
export function FlightLabel({ j }: { j: Journey }) {
  const theme = useTheme();
  const label = flightLabel(j);
  const cut = label.indexOf(' · ');
  if (cut < 0) return <>{label}</>;
  return (
    <>
      {label.slice(0, cut + 3)}
      {/* Plain Text so it keeps the type line's size and caps. */}
      <Text style={{ color: theme.text, fontWeight: '700' }}>{label.slice(cut + 3)}</Text>
    </>
  );
}

/** True if a flight's name says more than its route ("Honeymoon flight"), so it's worth showing over the timeline. */
export function customTitle(title: string, j: Journey): boolean {
  const t = title.toLowerCase();
  const last = j.segments[j.segments.length - 1];
  const places = [last.to, last.toAirport?.city, last.toAirport?.code].filter(Boolean).map((p) => p!.toLowerCase());
  return !places.some((p) => t.includes(p));
}
