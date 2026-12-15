import { formatDay } from './dates';
import { foldedIds, setOf } from './options';
import { formatTime } from './prefs';
import type { ItineraryItem } from './types';

/**
 * Ideas can carry the date they're meant for (details.ideaDay, and ideaEndDay for a stay's check-out)
 * without being on the itinerary. Moving one to the itinerary is still its own step; there we check it
 * doesn't clash with what's already planned (two stays the same night, two plans at the same time).
 */

const DAY = 86400000;
export const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10);
export const dayDiff = (from: string, to: string) => Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / DAY);

const short = (iso: string) => formatDay(iso).replace(/^\w+, /, '');

/** "Fri, Mar 13", or for a stay "Mar 13 to Mar 15 · 2 nights". Undefined when the idea has no date. */
export function ideaDateLabel(item: ItineraryItem): string | undefined {
  const { ideaDay, ideaEndDay } = item.details;
  if (!ideaDay || item.day) return undefined;
  if (ideaEndDay && ideaEndDay > ideaDay) {
    const n = dayDiff(ideaDay, ideaEndDay);
    return item.category === 'stay' ? `${short(ideaDay)} to ${short(ideaEndDay)} · ${n} ${n === 1 ? 'night' : 'nights'}` : `${short(ideaDay)} to ${short(ideaEndDay)}`;
  }
  return formatDay(ideaDay);
}

const mins = (t?: string | null) => (t && /^\d{2}:\d{2}/.test(t) ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)) : null);

/** The nights a stay covers: check-in up to (not including) check-out; one night when there's no check-out. */
function nights(day: string, endDay?: string): string[] {
  const n = endDay && endDay > day ? dayDiff(day, endDay) : 1;
  return Array.from({ length: n }, (_, k) => addDays(day, k));
}

/** A plan's time on its day as [start, end) minutes. No end time = a moment (one minute), so only the same start clashes. */
function span(i: { day?: string | null; time?: string | null; category: string; details: ItineraryItem['details'] }, day: string): [number, number] | null {
  const start = mins(i.time);
  if (start === null || i.day !== day) return null;
  const end = mins(i.details.endTime);
  const sameDayEnd = end !== null && (!i.details.endDay || i.details.endDay === i.day) && end > start;
  // A journey that lands another day fills the rest of its first day.
  if (i.category === 'travel' && i.details.endDay && i.details.endDay !== i.day) return [start, 24 * 60];
  return [start, sameDayEnd ? end : start + 1];
}

export type MoveClash = {
  kind: 'stay' | 'time';
  /** The plan already there (the poll's first option, when it's in one). */
  other: ItineraryItem;
  /** Every option of `other`'s poll, when it's in an open poll; else just [other]. */
  set: ItineraryItem[];
  /** "Two stays on Fri, Mar 13" */
  title: string;
  /** "Hotel Granvia is already booked for that night." */
  detail: string;
};

/**
 * Whether moving `idea` (now `next`: its day, end day and time once moved) onto the itinerary clashes with
 * a plan already there: another stay on any of the same nights, or a timed plan at an overlapping time on
 * that day. Stays only clash with stays (you can do things while you have a hotel). Picked-away options and
 * the idea's own poll don't count.
 */
export function moveClash(
  idea: ItineraryItem,
  next: { day: string; time?: string | null; details: ItineraryItem['details'] },
  items: ItineraryItem[],
): MoveClash | null {
  const own = new Set((setOf(idea, items) ?? [idea]).map((i) => i.id));
  const folded = foldedIds(items);
  const placed = items.filter((i) => i.day && !own.has(i.id) && !folded.has(i.id));
  const withSet = (other: ItineraryItem) => {
    const set = setOf(other, items)?.filter((i) => !folded.has(i.id) && i.day) ?? [other];
    return { other: set[0] ?? other, set: set.length ? set : [other] };
  };

  if (idea.category === 'stay') {
    const mine = nights(next.day, next.details.endDay);
    for (const s of placed.filter((i) => i.category === 'stay')) {
      const shared = nights(s.day!, s.details.endDay).filter((n) => mine.includes(n));
      if (!shared.length) continue;
      const w = withSet(s);
      const when = shared.length === 1 ? formatDay(shared[0]) : `${short(shared[0])} to ${short(addDays(shared[shared.length - 1], 1))}`;
      return {
        kind: 'stay',
        ...w,
        title: shared.length === 1 ? `Two stays on ${when}` : `Two stays from ${when}`,
        detail:
          w.set.length > 1
            ? `There's already a poll for ${shared.length === 1 ? 'that night' : 'those nights'}: ${w.set.map((i) => i.title).join(' or ')}.`
            : `${w.other.title} is already your stay for ${shared.length === 1 ? 'that night' : `${shared.length} of those nights`}.`,
      };
    }
    return null;
  }

  const mine = span({ ...next, category: idea.category }, next.day);
  if (!mine) return null;
  for (const p of placed) {
    if (p.category === 'stay') continue;
    const theirs = span(p, next.day);
    if (!theirs || !(mine[0] < theirs[1] && theirs[0] < mine[1])) continue;
    const w = withSet(p);
    const at = formatTime(p.time) + (p.details.endTime && theirs[1] - theirs[0] > 1 && theirs[1] < 24 * 60 ? `–${formatTime(p.details.endTime)}` : '');
    return {
      kind: 'time',
      ...w,
      title: `Two plans at the same time`,
      detail:
        w.set.length > 1
          ? `There's a poll at ${at} on ${formatDay(next.day)}: ${w.set.map((i) => i.title).join(' or ')}.`
          : `${w.other.title} is at ${at} on ${formatDay(next.day)}.`,
    };
  }
  return null;
}
