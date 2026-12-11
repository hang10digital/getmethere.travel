import { itemTime } from './item-types';
import type { NewItem } from './store';
import type { ItineraryItem } from './types';

/** A change to save: an item and its new fields. */
export type ItemPatch = { item: ItineraryItem; input: NewItem };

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
const keyMin = (i: ItineraryItem | undefined, fallback: number) => (i ? toMin(itemTime(i)) : fallback);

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
 * Moves an item one place up or down within its day (`list` is that day's items in shown order).
 * Two timed plans swap times; an untimed one (a stay, a "sometime" plan) gets a hidden sort key that
 * puts it on the other side of its neighbour, so nobody's real time changes. At the top or bottom of
 * a day, it moves to the previous or next day instead (keeping its time, and its length if it spans days).
 */
export function moveItem(list: ItineraryItem[], item: ItineraryItem, dir: -1 | 1, days: string[]): ItemPatch[] {
  const i = list.findIndex((x) => x.id === item.id);
  const other = list[i + dir];
  if (!other) {
    const dayIndex = item.day ? days.indexOf(item.day) : -1;
    const target = days[dayIndex + dir];
    if (!item.day || !target) return [];
    const end = item.details.endDay ? addDays(item.details.endDay, dir) : undefined;
    // An untimed item moving down a day becomes that day's first thing; moving up, its last.
    const details = { ...item.details, endDay: end, sortAt: item.time ? undefined : dir === 1 ? '00:00' : undefined };
    return [{ item, input: asInput(item, { day: target, details }) }];
  }
  if (item.time && other.time) {
    return [
      { item, input: asInput(item, { time: other.time, details: { ...item.details, sortAt: undefined } }) },
      { item: other, input: asInput(other, { time: item.time, details: { ...other.details, sortAt: undefined } }) },
    ];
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

/** A sensible time for a new plan on a day: an hour after its last timed plan, else mid-morning. */
export function nextFreeTime(list: ItineraryItem[]): string {
  const times = list.map((i) => i.time).filter((t): t is string => !!t).sort();
  const last = times[times.length - 1];
  if (!last) return '10:00';
  const min = Math.min(toMin(last) + 60, 22 * 60);
  return toKey(Math.round(min / 30) * 30);
}
