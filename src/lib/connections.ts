import { journey, type Airport } from './flight-times';
import type { ItineraryItem } from './types';

/** How long a gap between two separate flight plans still counts as changing planes (not a stopover). */
const MAX_CONNECTION_MINS = 24 * 60;

export type Connection = { prev: ItineraryItem; at: Airport; minutes: number; inTerminal?: string; outTerminal?: string; fromAbroad: boolean };

/** Arriving from another country into a US airport: customs comes first, so the airside facts don't apply. */
export function arrivesFromAbroad(from: Airport | null | undefined, at: Airport | null | undefined): boolean {
  return !!from && !!at && at.country === 'US' && from.country !== at.country;
}

/**
 * Flights booked as separate plans that connect: for each flight, the latest earlier flight that lands at the
 * airport it leaves from, within a day. (Connections inside one plan's legs show in the flight timeline.)
 */
export function flightConnections(items: ItineraryItem[]): Map<string, Connection> {
  const flights = items
    .filter((i) => i.category === 'travel' && i.subtype === 'flight' && i.day)
    .map((i) => ({ i, j: journey(i) }))
    .filter((x): x is { i: ItineraryItem; j: NonNullable<ReturnType<typeof journey>> } => !!x.j);
  const out = new Map<string, Connection>();
  for (const b of flights) {
    const first = b.j.segments[0];
    if (!first.fromAirport || first.departs === null) continue;
    let best: Connection | null = null;
    for (const a of flights) {
      if (a.i.id === b.i.id) continue;
      const last = a.j.segments[a.j.segments.length - 1];
      if (!last.toAirport || last.arrives === null || last.toAirport.code !== first.fromAirport.code) continue;
      const minutes = Math.round((first.departs - last.arrives) / 60000);
      if (minutes < 0 || minutes > MAX_CONNECTION_MINS || (best && minutes >= best.minutes)) continue;
      best = { prev: a.i, at: last.toAirport, minutes, inTerminal: last.toTerminal, outTerminal: first.fromTerminal, fromAbroad: arrivesFromAbroad(last.fromAirport, last.toAirport) };
    }
    if (best) out.set(b.i.id, best);
  }
  return out;
}
