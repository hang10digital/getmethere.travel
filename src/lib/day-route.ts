/**
 * Best order for a day's stops, and the time it takes to get between them.
 *
 * A day is split into runs by anything that can't move: flights and other journeys, and stops that are
 * booked for a set time (a ticket at 2 pm stays at 2 pm). Inside each run, the free stops are put in the
 * order with the least travel, starting from where you slept (or the fixed stop before the run) and
 * ending where you sleep tonight (or the fixed stop after it). Up to 8 stops in a run are tried every
 * way round; more use nearest-next plus 2-opt, which is close enough for a day out.
 *
 * Reordering keeps the day's times and swaps which plan is when, the same way ↑↓ does (reorder.ts):
 * the first slot keeps its time and gets the stop that should go first, and so on. Untimed plans keep
 * their hidden sort key. Nothing here talks to the network: travel times come in as a matrix
 * (OpenStreetMap roads via /api/route, or straight-line estimates when that's not reachable).
 */
import type { LatLng } from './geocode';
import { metresBetween } from './geocode';
import { itemTime } from './item-types';
import { planKind } from './plan-kind';
import { coordsQuery } from './place-coords';
import type { ItemPatch } from './reorder';
import type { NewItem } from './store';
import { isBooked } from './trip-todos';
import type { ItineraryItem } from './types';

/** A plan that can be put in another order on its day: a single-day place to go, not a poll option. */
export function orderable(i: ItineraryItem): boolean {
  const d = i.details;
  if (!i.day || d.choice || (d.endDay && d.endDay !== i.day)) return false;
  if (i.category === 'activity') return !!(d.location || d.address || d.placeName);
  if (i.category === 'other') return ['reservation', 'other'].includes(i.subtype) && !d.loungeId && !!(d.address || d.location);
  return false;
}

/** A booked plan with a set time stays where it is. */
export const pinned = (i: ItineraryItem) => !!i.time && isBooked(i);

/** What to look up on the map for a plan: its street address, else its place's name and town. */
export function stopQuery(i: ItineraryItem): string | null {
  const d = i.details;
  if (d.address) return d.address;
  const town = d.location ?? '';
  if (i.category === 'stay') return i.title.trim() ? coordsQuery(i.title.trim(), town) : town || null;
  const k = planKind(i, town);
  // A loose idea ("Dinner in Old Town") is somewhere in its area, or the town.
  if (k.kind === 'idea') return k.area ? coordsQuery(k.area, town) : town || null;
  return coordsQuery(k.name, town);
}

/** One stretch of a day whose free stops can be reordered among themselves. */
export type Run = {
  /** Where the stretch starts: last night's stay, or the fixed stop before it. */
  start?: ItineraryItem;
  /** Where it ends: tonight's stay, or the fixed stop after it. */
  end?: ItineraryItem;
  stops: ItineraryItem[];
};

/**
 * A day's runs. `dayItems` are the plans that start that day, in time order; `all` is the whole trip,
 * for the stays you wake up in and go to sleep in.
 */
export function dayRuns(day: string, dayItems: ItineraryItem[], all: ItineraryItem[]): Run[] {
  const stays = all.filter((i) => i.category === 'stay' && i.day && i.details.endDay);
  const wakeIn = stays.find((s) => s.day! < day && day <= s.details.endDay!);
  const sleepIn = stays.find((s) => s.day! <= day && day < s.details.endDay!);
  const runs: Run[] = [];
  let current: Run = { start: wakeIn, stops: [] };
  for (const i of dayItems) {
    if (orderable(i) && !pinned(i)) {
      current.stops.push(i);
      continue;
    }
    // A journey, or a stop booked for a time, closes the stretch. Stays (checking in) and untimed odds
    // and ends don't.
    const barrier = (i.category === 'travel' && !!i.time) || (orderable(i) && pinned(i));
    if (!barrier) continue;
    const at = orderable(i) ? i : undefined;
    current.end = at;
    runs.push(current);
    current = { start: at, stops: [] };
  }
  current.end = sleepIn;
  runs.push(current);
  return runs.filter((r) => r.stops.length);
}

/** Seconds between two points as the crow flies, as a stand-in for a road: walk if close, else drive. */
export function estimateSeconds(a: LatLng, b: LatLng): { seconds: number; metres: number } {
  const m = metresBetween(a, b) * 1.3;
  if (m < 1500) return { seconds: Math.round(m / 1.3), metres: Math.round(m) };
  const kmh = m > 15000 ? 55 : 30;
  return { seconds: Math.round((m / 1000 / kmh) * 3600), metres: Math.round(m) };
}

/** A leg's travel time in seconds, walking when the road distance is under 1.5 km. */
export function legSeconds(driveSeconds: number, metres: number): number {
  return metres < 1500 ? Math.round(metres / 1.3) : driveSeconds;
}

/** "Next door", "8 min walk", "25 min drive", "1 h 40 min drive". */
export function legLabel(seconds: number, metres: number): string {
  if (metres < 250) return 'Next door';
  const mins = Math.max(1, Math.round(seconds / 60));
  const time = mins >= 60 ? `${Math.floor(mins / 60)} h${mins % 60 ? ` ${mins % 60} min` : ''}` : `${mins} min`;
  return `${time} ${metres < 1500 ? 'walk' : 'drive'}`;
}

/** "45 min", "2 h 10 min". */
export function durationText(seconds: number): string {
  const mins = Math.max(1, Math.round(seconds / 60));
  return mins >= 60 ? `${Math.floor(mins / 60)} h${mins % 60 ? ` ${mins % 60} min` : ''}` : `${mins} min`;
}

/**
 * The cheapest order to visit `n` stops (indexes 0..n-1), given the cost between stops and, optionally,
 * from a fixed start and to a fixed end. Returns the order and its cost.
 */
export function bestPath(
  n: number,
  cost: (a: number, b: number) => number,
  fromStart?: (b: number) => number,
  toEnd?: (a: number) => number,
): { order: number[]; total: number } {
  const total = (order: number[]) => {
    if (!order.length) return 0;
    let t = fromStart ? fromStart(order[0]) : 0;
    for (let k = 1; k < order.length; k++) t += cost(order[k - 1], order[k]);
    return t + (toEnd ? toEnd(order[order.length - 1]) : 0);
  };
  const ids = [...Array(n).keys()];
  if (n <= 1) return { order: ids, total: total(ids) };
  if (n <= 8) {
    // Every order, depth first, dropping any branch already worse than the best so far.
    let best = ids;
    let bestCost = total(ids);
    const used = new Array(n).fill(false);
    const path: number[] = [];
    const go = (sofar: number) => {
      if (sofar >= bestCost) return;
      if (path.length === n) {
        const t = sofar + (toEnd ? toEnd(path[n - 1]) : 0);
        if (t < bestCost - 1e-9) {
          bestCost = t;
          best = [...path];
        }
        return;
      }
      for (let b = 0; b < n; b++) {
        if (used[b]) continue;
        const step = path.length ? cost(path[path.length - 1], b) : fromStart ? fromStart(b) : 0;
        used[b] = true;
        path.push(b);
        go(sofar + step);
        path.pop();
        used[b] = false;
      }
    };
    go(0);
    return { order: best, total: bestCost };
  }
  // Nearest next from each possible first stop, then 2-opt until nothing improves.
  let best = ids;
  let bestCost = total(ids);
  for (let first = 0; first < n; first++) {
    const order = [first];
    const left = new Set(ids.filter((x) => x !== first));
    while (left.size) {
      const at = order[order.length - 1];
      let next = -1;
      for (const b of left) if (next < 0 || cost(at, b) < cost(at, next)) next = b;
      order.push(next);
      left.delete(next);
    }
    let improved = true;
    let rounds = 0;
    while (improved && rounds++ < 50) {
      improved = false;
      for (let a = 0; a < n - 1; a++) {
        for (let b = a + 1; b < n; b++) {
          const tried = [...order.slice(0, a), ...order.slice(a, b + 1).reverse(), ...order.slice(b + 1)];
          if (total(tried) < total(order) - 1e-9) {
            order.splice(0, n, ...tried);
            improved = true;
          }
        }
      }
    }
    const t = total(order);
    if (t < bestCost) {
      best = order;
      bestCost = t;
    }
  }
  return { order: best, total: bestCost };
}

const asInput = (i: ItineraryItem, patch: Partial<NewItem>): NewItem => ({
  category: i.category,
  subtype: i.subtype,
  title: i.title,
  day: i.day,
  time: i.time,
  details: i.details,
  ...patch,
});
const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const toKey = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/**
 * The changes that put a run's stops (`before`, in today's order) into `after`'s order, keeping the
 * day's time slots: the k-th slot's time (or hidden sort key) goes to the k-th stop of the new order,
 * which keeps its own length. Only stops that actually move get a change.
 */
export function reorderPatches(before: ItineraryItem[], after: ItineraryItem[]): ItemPatch[] {
  const slots = before.map((i) => ({ time: i.time, sortAt: i.time ? undefined : i.details.sortAt }));
  const out: ItemPatch[] = [];
  after.forEach((item, k) => {
    const slot = slots[k];
    if (item.time === slot.time && (item.time || item.details.sortAt === slot.sortAt)) return;
    const d = item.details;
    let endTime = d.endTime;
    // Keep a same-day end the same length after the new start; drop it when the plan had no start time.
    if (d.endTime && (!d.endDay || d.endDay === item.day)) {
      if (item.time && slot.time) endTime = toKey(Math.min(toMin(d.endTime) + toMin(slot.time) - toMin(item.time), 23 * 60 + 59));
      else if (!slot.time) endTime = undefined;
    }
    out.push({ item, input: asInput(item, { time: slot.time ?? null, details: { ...d, endTime, sortAt: slot.time ? undefined : slot.sortAt } }) });
  });
  return out;
}

/** The plans of a day, in time order. */
export const inTimeOrder = (list: ItineraryItem[]) => [...list].sort((a, b) => itemTime(a).localeCompare(itemTime(b)));
