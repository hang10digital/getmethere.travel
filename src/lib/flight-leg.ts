/**
 * A searched flight (Flights → Search, Ask AI, AI trip drafts) as one itinerary item. No app imports beyond
 * plain data, so the server (api/_draft-flights.ts) uses it too.
 */
import { airportWhere } from './geo';
import type { FlightLeg, ItineraryItem } from './types';
import './geo-now';

export type SearchLegLike = {
  from: string;
  to: string;
  depart: string;
  arrive?: string;
  via: string[];
  flights: string[];
  hops?: { from: string; to: string; depart: string; arrive: string; flight: string }[];
};
type NewItem = Omit<ItineraryItem, 'id' | 'tripId' | 'createdBy'>;

export const cityOf = (code: string) => airportWhere(code)?.city ?? code;

/** A searched flight as one itinerary item: first take-off to last landing, with each connection as a leg. */
export function legItem(leg: SearchLegLike, airline: string): NewItem {
  const stops = [leg.from, ...leg.via, leg.to];
  const hops = leg.hops && leg.hops.length > 1 ? leg.hops : undefined;
  const legs: FlightLeg[] | undefined = hops
    ? hops.map((h) => ({
        fromCode: h.from,
        toCode: h.to,
        from: cityOf(h.from),
        to: cityOf(h.to),
        airline,
        flightNumber: h.flight || undefined,
        day: h.depart.slice(0, 10),
        time: h.depart.slice(11, 16),
        endDay: h.arrive.slice(0, 10),
        endTime: h.arrive.slice(11, 16),
      }))
    : leg.flights.length > 1
      ? leg.flights.map((flightNumber, i) => ({
          fromCode: stops[i],
          toCode: stops[i + 1],
          airline,
          flightNumber,
          ...(i === 0 ? { day: leg.depart.slice(0, 10), time: leg.depart.slice(11, 16) } : {}),
          ...(i === leg.flights.length - 1 && leg.arrive ? { endDay: leg.arrive.slice(0, 10), endTime: leg.arrive.slice(11, 16) } : {}),
        }))
      : undefined;
  return {
    category: 'travel',
    subtype: 'flight',
    title: `Fly ${cityOf(leg.from)} to ${cityOf(leg.to)}`,
    day: leg.depart.slice(0, 10),
    time: leg.depart.slice(11, 16),
    details: {
      from: cityOf(leg.from),
      to: cityOf(leg.to),
      fromCode: leg.from,
      toCode: leg.to,
      airline: airline || undefined,
      flightNumber: leg.flights.join(', ') || undefined,
      ...(leg.arrive ? { endDay: leg.arrive.slice(0, 10), endTime: leg.arrive.slice(11, 16) } : {}),
      ...(legs ? { legs } : {}),
    },
  };
}

