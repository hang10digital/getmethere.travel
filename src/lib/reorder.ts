import type { NewItem } from './store';
import type { ItineraryItem } from './types';

const toMin = (key: string) => {
  const [h, m] = key.split(':');
  return Number(h) * 60 + Number(m);
};
/** Minutes (maybe fractional) back to a sort key: "20:29.5". Lexical order matches number order. */
const toKey = (min: number) => {
  const whole = Math.floor(min);
  const frac = min - whole;
  const base = `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`;
  return frac > 0 ? `${base}${String(Number(frac.toFixed(6))).slice(1)}` : base;
};

const asInput = (i: ItineraryItem, patch: Partial<NewItem> & { details?: ItineraryItem['details'] }): NewItem => ({
  category: i.category,
  subtype: i.subtype,
  title: i.title,
  day: i.day,
  time: i.time,
  details: i.details,
  ...patch,
});

const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/**
 * Moves a plan to the day before (-1) or after (1), keeping its time, and its length if it spans days
 * (a 3-night stay still has 3 nights). Within a day, plans always run in time order, so there is no
 * reordering inside a day: change a plan's time to move it there. Returns null at the trip's first or last day.
 */
export function moveToDay(item: ItineraryItem, dir: -1 | 1, days: string[]): NewItem | null {
  const dayIndex = item.day ? days.indexOf(item.day) : -1;
  const target = days[dayIndex + dir];
  if (!item.day || dayIndex < 0 || !target) return null;
  const endDay = item.details.endDay ? addDays(item.details.endDay, dir) : undefined;
  return asInput(item, { day: target, details: { ...item.details, endDay, sortAt: undefined } });
}

/** An item's saved fields, for putting it back the way it was. */
export const itemInput = (i: ItineraryItem): NewItem => asInput(i, {});

/** A sensible time for a new plan on a day: an hour after its last timed plan, else mid-morning. */
export function nextFreeTime(list: ItineraryItem[]): string {
  const times = list.map((i) => i.time).filter((t): t is string => !!t).sort();
  const last = times[times.length - 1];
  if (!last) return '10:00';
  const min = Math.min(toMin(last) + 60, 22 * 60);
  return toKey(Math.round(min / 30) * 30);
}
