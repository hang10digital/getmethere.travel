import { itemTime } from './item-types';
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
 * (a 3-night stay still has 3 nights). Returns null at the trip's first or last day.
 */
export function moveToDay(item: ItineraryItem, dir: -1 | 1, days: string[]): NewItem | null {
  const dayIndex = item.day ? days.indexOf(item.day) : -1;
  const target = days[dayIndex + dir];
  if (!item.day || dayIndex < 0 || !target) return null;
  const endDay = item.details.endDay ? addDays(item.details.endDay, dir) : undefined;
  return asInput(item, { day: target, details: { ...item.details, endDay, sortAt: undefined } });
}

/** A change to save: an item and its new fields. */
export type ItemPatch = { item: ItineraryItem; input: NewItem };

const keyMin = (i: ItineraryItem | undefined, fallback: number) => (i ? toMin(itemTime(i)) : fallback);
const shiftKey = (key: string, by: number) => toKey(Math.min(Math.max(toMin(key) + by, 0), 23 * 60 + 59));

/**
 * Moves a plan one place earlier (-1) or later (1) within its day. `list` is that day's plans in time
 * order. Two timed plans swap start times, each keeping its length; an untimed one (a stay, a
 * "sometime" plan) gets a hidden sort key on the other side of its neighbour, so no real time changes.
 * Empty at the top or bottom of the day.
 */
export function moveWithinDay(item: ItineraryItem, dir: -1 | 1, list: ItineraryItem[]): ItemPatch[] {
  const i = list.findIndex((x) => x.id === item.id);
  const other = i < 0 ? undefined : list[i + dir];
  if (!other) return [];
  if (item.time && other.time) {
    const retime = (x: ItineraryItem, to: string): ItemPatch => {
      const d = x.details;
      // Keep a same-day end time the same distance after the start.
      const end = d.endTime && x.time && (!d.endDay || d.endDay === x.day) ? shiftKey(d.endTime, toMin(to) - toMin(x.time)) : d.endTime;
      return { item: x, input: asInput(x, { time: to, details: { ...d, endTime: end, sortAt: undefined } }) };
    };
    return [retime(item, other.time), retime(other, item.time)];
  }
  // Move whichever is untimed to the other side of the one that stays put.
  const moving = item.time ? other : item;
  const fixed = moving === item ? other : item;
  const movingGoesDown = moving === item ? dir === 1 : dir === -1;
  const fixedIndex = list.indexOf(fixed);
  const at = movingGoesDown
    ? (keyMin(fixed, 0) + keyMin(list[fixedIndex + 1], 24 * 60)) / 2
    : (keyMin(list[fixedIndex - 1], 0) + keyMin(fixed, 0)) / 2;
  return [{ item: moving, input: asInput(moving, { details: { ...moving.details, sortAt: toKey(at) } }) }];
}

/** Takes a plan off the itinerary and back to Ideas, keeping its time and everything else. Its dates stay on as the idea's date. */
export function toIdea(item: ItineraryItem): NewItem {
  const d = item.details;
  const ideaDay = item.day ?? d.ideaDay;
  const ideaEndDay = item.day ? (d.endDay && d.endDay > item.day ? d.endDay : undefined) : d.ideaEndDay;
  return asInput(item, { day: null, details: { ...d, endDay: undefined, sortAt: undefined, ideaDay: ideaDay ?? undefined, ideaEndDay } });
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
