import { airportByCode, findAirport, toUtc, type Airport } from './flight-times';
import { distance, hoursLabel, tzOffset } from './geo-tools';

/**
 * Time sums for the landing time calculator and the time zone converter (Resources → Tools), and Ask AI.
 * Pure date maths with the airport's IANA time zone, so daylight saving on that date is handled by Intl.
 * No React here: the API imports it too.
 */

/** An airport from a code or a city name. */
export const placeAirport = (text: string): Airport | null => (/^[A-Za-z]{3}$/.test(text.trim()) ? airportByCode(text.trim()) : findAirport(text));

const fmtTime = (tz: string, at: number, hour12 = true) => new Date(at).toLocaleTimeString('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12 });
const fmtDay = (tz: string, at: number) => new Date(at).toLocaleDateString('en-US', { timeZone: tz, weekday: 'short', month: 'short', day: 'numeric' });
const ymd = (tz: string, at: number) => new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date(at));

/** Whole calendar days between two local dates ("2026-12-16"). */
const dayGap = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

export type Landing = {
  /** ms since 1970 */
  departs: number;
  lands: number;
  landTime: string;
  landDay: string;
  /** +1 = the next day where you land, −1 = the day before. */
  dayShift: number;
  /** "8 hours ahead" */
  clock: string;
  /** Rough flying time when none was given. */
  estimated: boolean;
  minutes: number;
};

/** When a flight lands, in local time at the arrival airport. `minutes` empty = our rough estimate from distance. */
export function landingTime(from: Airport, to: Airport, day: string, time: string, minutes?: number | null, hour12 = true): Landing | null {
  const departs = toUtc(day, time, from.tz);
  if (departs === null) return null;
  const est = distance(from.code, to.code)?.minutes ?? null;
  const mins = minutes && minutes > 0 ? minutes : est;
  if (!mins) return null;
  const lands = departs + mins * 60000;
  return {
    departs,
    lands,
    landTime: fmtTime(to.tz, lands, hour12),
    landDay: fmtDay(to.tz, lands),
    dayShift: dayGap(day, ymd(to.tz, lands)),
    clock: hoursLabel(tzOffset(to.tz, new Date(lands)) - tzOffset(from.tz, new Date(departs))),
    estimated: !(minutes && minutes > 0),
    minutes: mins,
  };
}

export type Converted = { airport: Airport; time: string; day: string; dayShift: number; diff: string };

/** A local time in one place, shown in others (on that date, so daylight saving is right). */
export function convertTime(from: Airport, day: string, time: string, to: Airport[], hour12 = true): Converted[] | null {
  const at = toUtc(day, time, from.tz);
  if (at === null) return null;
  return to.map((a) => ({
    airport: a,
    time: fmtTime(a.tz, at, hour12),
    day: fmtDay(a.tz, at),
    dayShift: dayGap(day, ymd(a.tz, at)),
    diff: hoursLabel(tzOffset(a.tz, new Date(at)) - tzOffset(from.tz, new Date(at))),
  }));
}

/** Today's date in a zone, "2026-12-16". */
export const todayIn = (tz: string) => ymd(tz, Date.now());

/** "+1 day", "−1 day", "" */
export const dayShiftLabel = (n: number) => (n === 0 ? '' : `${n > 0 ? '+' : '−'}${Math.abs(n)} day${Math.abs(n) === 1 ? '' : 's'}`);
