import { formatDay } from './dates';
import { stayNights } from './essentials';
import { formatDuration, journey, routeLabel, stopsLabel } from './flight-times';
import { ideaDateLabel } from './idea-date';
import { formatTime } from './prefs';
import type { ItineraryItem } from './types';

// Apart from essentials.ts because flights need the airport time-zone table (about 150 KB), which pages that
// only count nights or days shouldn't download.

/** Short type-specific facts, in order of importance. */
export function itemFacts(item: ItineraryItem, opts: { place?: boolean; booked?: boolean } = {}): string[] {
  const { place = true, booked = true } = opts;
  const d = item.details;
  const facts: string[] = [];
  // An idea with a date in mind says so first ("For Mon, Apr 5"); it's still only an idea.
  const forDay = item.day ? undefined : ideaDateLabel(item);
  if (forDay) facts.push(`For ${forDay}`);
  if (item.category === 'travel') {
    const j = journey(item);
    const flight = [d.airline, d.flightNumber].filter(Boolean).join(' ');
    if (flight) facts.push(flight);
    // Flights read by airport code ("SAN → MUC"), other travel by place.
    if (place && (d.from || d.to)) facts.push(item.subtype === 'flight' && j ? routeLabel(j) : [d.from, d.to].filter(Boolean).join(' → '));
    if (j?.minutes) facts.push(formatDuration(j.minutes));
    if (j && j.layovers.length) facts.push(stopsLabel(j));
    if (d.endDay && d.endDay !== item.day) facts.push(`arrives ${formatDay(d.endDay)}`);
    if (d.timesTypical && !d.confirmation) facts.push('AI-planned times, check with the operator');
  } else if (item.category === 'stay') {
    const n = stayNights(item);
    if (n) facts.push(`${n} ${n === 1 ? 'night' : 'nights'}`);
    if (d.endDay) facts.push(`out ${formatDay(d.endDay)}${d.endTime ? ` ${formatTime(d.endTime)}` : ''}`);
    if (place && d.location) facts.push(d.location);
  } else if (item.category === 'other' && item.subtype === 'car-rental') {
    if (place && d.location) facts.push(d.dropoff ? `${d.location} → ${d.dropoff}` : d.location);
    if (d.endDay && d.endDay !== item.day) facts.push(`back ${formatDay(d.endDay)}${d.endTime ? ` ${formatTime(d.endTime)}` : ''}`);
  } else {
    if (place && d.location) facts.push(d.location);
    if (d.endDay && d.endDay !== item.day) facts.push(`until ${formatDay(d.endDay)}${d.endTime ? ` ${formatTime(d.endTime)}` : ''}`);
  }
  if (booked && (d.confirmation || d.hasConfirmation)) facts.push('✓ Booked');
  return facts;
}
