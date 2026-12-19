/**
 * The trip assistant's edits as plain data (api/trip-assistant.ts makes them, components/trip-assistant.tsx
 * saves them): what a plan looks like after an edit, how a swapped stay splits around the nights that
 * changed, and moving a plan by whole days. No saving here, so each piece is easy to check on its own.
 */
import type { PlanChange } from './ai-assistant';
import type { NewItem } from './store';
import type { ItineraryItem } from './types';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** "2027-06-05" moved by `days` (negative = earlier). Anything that isn't a day comes back as it was. */
export function shiftDate<T extends string | null | undefined>(day: T, days: number): T {
  if (!day || !DAY.test(day) || !days) return day;
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10) as T;
}

/** A plan moved by whole days: its day, end day, idea date, connections and free-cancel date. */
export function shiftedInput(input: NewItem, days: number): NewItem {
  const d = input.details;
  return {
    ...input,
    day: shiftDate(input.day, days),
    details: {
      ...d,
      ...(d.endDay ? { endDay: shiftDate(d.endDay, days) } : {}),
      ...(d.ideaDay ? { ideaDay: shiftDate(d.ideaDay, days) } : {}),
      ...(d.freeCancelUntil ? { freeCancelUntil: shiftDate(d.freeCancelUntil, days) } : {}),
      ...(d.legs ? { legs: d.legs.map((l) => ({ ...l, day: shiftDate(l.day, days), endDay: shiftDate(l.endDay, days) })) } : {}),
    },
  };
}

/** The plan after an edit (day, time, end day and the edit's fields); the price is saved separately. */
export function editedInput(input: NewItem, c: PlanChange, fromEndDay: string | undefined): NewItem {
  const e = c.edit ?? {};
  const details = { ...input.details };
  // A new end day wins; otherwise the end day moves with the plan, as with a move.
  const moved = input.day && c.day && input.day !== c.day ? Math.round((Date.parse(c.day) - Date.parse(input.day)) / 864e5) : 0;
  if (c.endDay) details.endDay = c.endDay;
  else if (fromEndDay && moved) details.endDay = shiftDate(fromEndDay, moved);
  if (e.notes !== undefined) details.notes = e.notes;
  if (e.confirmation !== undefined) details.confirmation = e.confirmation;
  if (e.who !== undefined) details.who = e.who.length ? e.who : undefined;
  if (e.toBook === true) {
    details.toBook = true;
    details.bookBy = e.bookBy ?? undefined;
    details.booked = undefined;
  } else if (e.toBook === false) {
    details.toBook = undefined;
    details.bookBy = undefined;
    details.booked = true;
  }
  if (e.title !== undefined) {
    // A new name may be a new place: link it to the one it matched, or to none.
    details.placeName = e.placeName && e.placeName !== e.title ? e.placeName : undefined;
    details.googlePlaceId = e.googlePlaceId || undefined;
    details.address = undefined;
  }
  return {
    ...input,
    title: e.title ?? input.title,
    day: c.day,
    time: c.time,
    details: Object.fromEntries(Object.entries(details).filter(([, v]) => v !== undefined)) as NewItem['details'],
  };
}

/**
 * How a stay is split when only some of its nights change ("night 2 at the Ace instead"): the part before
 * the new stay keeps the plan, and the part after becomes a copy. Null when the new stay covers all of it
 * (or either isn't a stay with dates): then the old plan is simply replaced.
 */
export function splitStay(
  old: Pick<ItineraryItem, 'category' | 'day' | 'details'>,
  next: { category: string; day: string; endDay: string },
): { before: [string, string] | null; after: [string, string] | null } | null {
  const a = old.day;
  const b = old.details.endDay;
  const c = next.day;
  const d = next.endDay;
  if (old.category !== 'stay' || next.category !== 'stay' || !a || !b || !DAY.test(c) || !DAY.test(d)) return null;
  // Only when the new nights sit inside the old stay and leave some of it.
  if (c < a || d > b || d <= c || (c <= a && d >= b)) return null;
  return { before: a < c ? [a, c] : null, after: d < b ? [d, b] : null };
}

/** A stable poll id for one answer's poll, so options added one at a time land in the same poll. */
export function pollId(messageId: string, name: string): string {
  let h = 0;
  for (const ch of `${messageId}|${name.trim().toLowerCase()}`) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return `ai${(h >>> 0).toString(36)}`;
}
