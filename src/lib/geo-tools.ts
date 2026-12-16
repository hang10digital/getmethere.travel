import { airportByCode } from './flight-times';
import { airportCoords, kmBetweenAirports } from './airport-coords';

/**
 * Maths for the Resources tools, all offline: flight distance, a rough flight time and CO₂ figure, time
 * zone differences, and sunrise/sunset (NOAA's simplified solar position formulas, good to a minute or two).
 */

export const KM_TO_MI = 0.621371;

/** Rough gate-to-gate time: 30 minutes for take-off and landing plus cruise at about 800 km/h. */
export const flightMinutes = (km: number) => Math.round(30 + (km / 800) * 60);

/** Rough kg CO₂e per passenger, including non-CO₂ effects, by cabin. Economy about 0.15 kg per km. */
const CABIN_FACTOR = { economy: 1, premium: 1.6, business: 2.9, first: 4 } as const;
export type Cabin = keyof typeof CABIN_FACTOR;
export const flightCo2 = (km: number, cabin: Cabin = 'economy') => Math.round(km * 0.15 * CABIN_FACTOR[cabin]);

export function distance(from: string, to: string) {
  const km = kmBetweenAirports(from, to);
  return km === null ? null : { km: Math.round(km), mi: Math.round(km * KM_TO_MI), minutes: flightMinutes(km) };
}

/** Minutes a time zone is ahead of UTC on a date. */
export function tzOffset(tz: string, at = new Date()): number {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(at);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour') % 24, get('minute'));
  return Math.round((asUtc - Math.floor(at.getTime() / 60000) * 60000) / 60000);
}

export const timeIn = (tz: string, at = new Date(), hour12 = true) => at.toLocaleTimeString('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12 });
export const dayIn = (tz: string, at = new Date()) => at.toLocaleDateString('en-US', { timeZone: tz, weekday: 'short', month: 'short', day: 'numeric' });

export function hoursLabel(mins: number): string {
  if (mins === 0) return 'Same time';
  const h = Math.abs(mins) / 60;
  const n = Number.isInteger(h) ? String(h) : h.toFixed(1).replace(/\.0$/, '');
  return `${n} hour${h === 1 ? '' : 's'} ${mins > 0 ? 'ahead' : 'behind'}`;
}

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

/** Sunrise and sunset (UTC ms) at an airport on a date (YYYY-MM-DD), or null in polar day/night. */
export function sunTimes(code: string, date: string): { sunrise: number; sunset: number; dayMinutes: number } | null {
  const p = airportCoords(code);
  if (!p) return null;
  const [lat, lng] = p;
  const d = new Date(`${date}T12:00:00Z`);
  const start = Date.UTC(d.getUTCFullYear(), 0, 0);
  const n = Math.floor((d.getTime() - start) / 86_400_000);
  const g = ((2 * Math.PI) / 365) * (n - 1);
  const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const cosH = Math.cos(rad(90.833)) / (Math.cos(rad(lat)) * Math.cos(decl)) - Math.tan(rad(lat)) * Math.tan(decl);
  if (cosH > 1 || cosH < -1) return null;
  const ha = deg(Math.acos(cosH));
  const midnight = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const rise = 720 - 4 * (lng + ha) - eqt;
  const set = 720 - 4 * (lng - ha) - eqt;
  return { sunrise: midnight + rise * 60000, sunset: midnight + set * 60000, dayMinutes: Math.round(set - rise) };
}

export const airportCity = (code: string) => {
  const a = airportByCode(code);
  return a ? `${a.city} (${a.code})` : code;
};
