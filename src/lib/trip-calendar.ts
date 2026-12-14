import type { ItineraryItem, Trip } from './types';

/**
 * A trip as an .ics calendar file (RFC 5545) that Google Calendar, Apple Calendar and Outlook all open:
 * one all-day event for the whole trip, then each plan on a day. Plans with a time become timed events;
 * stays run from check-in to check-out; plans with a day but no time are all-day.
 *
 * Times are written "floating" (no time zone), so 8:30 AM shows as 8:30 AM wherever the phone is, which is
 * how the itinerary itself shows them. Booking codes are only included for planners.
 */
export function tripIcs(trip: Trip, items: ItineraryItem[], opts: { url: string; bookings: boolean }): string {
  const now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines: string[] = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//getmethere.travel//Trip//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${text(trip.title)}`];

  const event = (uid: string, title: string, when: string[], extra: { location?: string; description?: string } = {}) => {
    lines.push('BEGIN:VEVENT', `UID:${uid}@getmethere.travel`, `DTSTAMP:${now}`, ...when, `SUMMARY:${text(title)}`);
    if (extra.location) lines.push(`LOCATION:${text(extra.location)}`);
    const description = [extra.description, opts.url].filter(Boolean).join('\n');
    lines.push(`DESCRIPTION:${text(description)}`, `URL:${opts.url}`, 'END:VEVENT');
  };

  if (trip.startDate && trip.endDate) {
    event(`trip-${trip.id}`, trip.title, [`DTSTART;VALUE=DATE:${date(trip.startDate)}`, `DTEND;VALUE=DATE:${date(nextDay(trip.endDate))}`]);
  }

  for (const item of items) {
    if (!item.day) continue;
    const d = item.details;
    const end = d.endDay ?? item.day;
    let when: string[];
    if (item.category === 'stay') {
      // Check-in to check-out, all day, so the nights show as a bar across the days.
      const out = d.endDay && d.endDay > item.day ? d.endDay : nextDay(item.day);
      when = [`DTSTART;VALUE=DATE:${date(item.day)}`, `DTEND;VALUE=DATE:${date(out)}`];
    } else if (item.time) {
      const start = `${date(item.day)}T${hhmm(item.time)}00`;
      const finish = d.endTime && `${end}T${d.endTime}` > `${item.day}T${item.time}` ? `${date(end)}T${hhmm(d.endTime)}00` : plusHour(item.day, item.time);
      when = [`DTSTART:${start}`, `DTEND:${finish}`];
    } else {
      when = [`DTSTART;VALUE=DATE:${date(item.day)}`, `DTEND;VALUE=DATE:${date(nextDay(end > item.day ? end : item.day))}`];
    }
    const travel = item.category === 'travel' && (d.from || d.to) ? [d.from, d.to].filter(Boolean).join(' to ') : '';
    const flight = [d.airline, d.flightNumber].filter(Boolean).join(' ');
    const description = [travel && item.title !== travel ? travel : '', flight, opts.bookings && d.confirmation ? `Confirmation: ${d.confirmation}` : '']
      .filter(Boolean)
      .join('\n');
    event(item.id, item.title, when, { location: d.location ?? (item.category === 'travel' ? d.from : undefined), description });
  }

  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

/** A file name for the download: "mammoth-ski-weekend.ics". */
export const icsFileName = (trip: Pick<Trip, 'title'>) =>
  `${trip.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'trip'}.ics`;

const date = (iso: string) => iso.slice(0, 10).replace(/-/g, '');
const hhmm = (t: string) => t.slice(0, 5).replace(':', '');
function nextDay(iso: string): string {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
function plusHour(day: string, time: string): string {
  const d = new Date(`${day}T${time.slice(0, 5)}:00Z`);
  d.setUTCHours(d.getUTCHours() + 1);
  return d.toISOString().slice(0, 16).replace(/[-:]/g, '') + '00';
}
/** Escapes text values: backslashes, commas, semicolons and new lines. */
const text = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
/** Lines longer than 75 characters continue on the next line after a space. */
function fold(line: string): string {
  const chars = Array.from(line);
  if (chars.length <= 74) return line;
  const parts: string[] = [];
  for (let i = 0; i < chars.length; i += 73) parts.push(chars.slice(i, i + 73).join(''));
  return parts.join('\r\n ');
}
