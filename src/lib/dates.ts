import { getPrefs } from './prefs';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const isIsoDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));

/** Every date from start to end inclusive, as YYYY-MM-DD. Capped at 60 days. */
export function daysBetween(start: string, end: string): string[] {
  if (!isIsoDate(start) || !isIsoDate(end)) return [];
  const out: string[] = [];
  const d = new Date(`${start}T00:00:00Z`);
  const last = new Date(`${end}T00:00:00Z`);
  while (d <= last && out.length < 60) {
    out.push(d.toISOString().slice(0, 10));
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}

/** "Apr 2", or "2 Apr" when people write the day first. */
const monthDay = (d: Date) => (getPrefs().dateOrder === 'dm' ? `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}` : `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`);

/** "Fri, Apr 2" (or "Fri, 2 Apr") */
export function formatDay(iso: string): string {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  return `${WEEKDAYS[d.getUTCDay()]}, ${monthDay(d)}`;
}

/** "Apr 2 to Apr 11, 2027" */
export function formatRange(start: string, end: string): string {
  const s = new Date(`${start}T00:00:00Z`);
  const e = new Date(`${end}T00:00:00Z`);
  return `${monthDay(s)} to ${monthDay(e)}, ${e.getUTCFullYear()}`;
}

/** "11:40" from "2027-04-02T11:40" */
export const timeOf = (isoDateTime: string) => isoDateTime.slice(11, 16);

/** Whole days from today until the date, or null if it has passed. */
export function daysUntil(iso: string, today = new Date()): number | null {
  const target = Date.parse(`${iso}T00:00:00Z`);
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const diff = Math.round((target - now) / 86_400_000);
  return diff >= 0 ? diff : null;
}

/** "2027-06" → "Jun 2027" (or "June" with long and no year). */
export function monthLabel(month: string, opts: { long?: boolean; year?: boolean } = {}): string {
  const [y, m] = month.split('-').map(Number);
  const name = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-US', { month: opts.long ? 'long' : 'short', timeZone: 'UTC' });
  return opts.year === false ? name : `${name} ${y}`;
}
