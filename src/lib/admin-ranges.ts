/**
 * Date ranges for the admin dashboard, worked out in the admin's own time zone. Each range comes with
 * the period it is compared against, e.g. "This month" (1–13 Dec) against 1–13 Nov.
 */
import type { DashboardRange } from './admin';

export type RangeId = 'today' | '7d' | '30d' | 'month' | 'last-month' | 'year' | 'custom';

export const RANGES: { id: RangeId; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: '7 days' },
  { id: '30d', label: '30 days' },
  { id: 'month', label: 'This month' },
  { id: 'last-month', label: 'Last month' },
  { id: 'year', label: 'This year' },
  { id: 'custom', label: 'Custom' },
];

const DAY = 86_400_000;
const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const monthStart = (y: number, m: number) => new Date(y, m, 1);
const monthName = (d: Date) => d.toLocaleDateString(undefined, { month: 'long' });

/** "2026-12-01" → local midnight, or null if it isn't a real date. */
export function parseDay(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return d.getMonth() === Number(m[2]) - 1 ? d : null;
}

export const dayString = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** The range, its comparison period, and how to say what it's compared with. */
export function rangeFor(id: RangeId, now: Date, custom?: { from: Date; to: Date }): DashboardRange & { compare: string } {
  const back = (start: Date, end: Date, compare: string) => {
    const len = end.getTime() - start.getTime();
    return { start, end, prevStart: new Date(start.getTime() - len), prevEnd: start, compare };
  };
  switch (id) {
    case 'today': {
      const start = midnight(now);
      return { start, end: now, prevStart: new Date(start.getTime() - DAY), prevEnd: new Date(now.getTime() - DAY), compare: 'vs same time yesterday' };
    }
    case '7d':
      return back(new Date(now.getTime() - 7 * DAY), now, 'vs previous 7 days');
    case '30d':
      return back(new Date(now.getTime() - 30 * DAY), now, 'vs previous 30 days');
    case 'month': {
      const start = monthStart(now.getFullYear(), now.getMonth());
      const prevStart = monthStart(now.getFullYear(), now.getMonth() - 1);
      // Same days of last month, never running past its end.
      const prevEnd = new Date(Math.min(prevStart.getTime() + (now.getTime() - start.getTime()), start.getTime()));
      return { start, end: now, prevStart, prevEnd, compare: `vs same days in ${monthName(prevStart)}` };
    }
    case 'last-month': {
      const start = monthStart(now.getFullYear(), now.getMonth() - 1);
      const end = monthStart(now.getFullYear(), now.getMonth());
      const prevStart = monthStart(now.getFullYear(), now.getMonth() - 2);
      return { start, end, prevStart, prevEnd: start, compare: `vs ${monthName(prevStart)}` };
    }
    case 'year': {
      const start = new Date(now.getFullYear(), 0, 1);
      const prevStart = new Date(now.getFullYear() - 1, 0, 1);
      const prevEnd = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate(), now.getHours(), now.getMinutes());
      return { start, end: now, prevStart, prevEnd, compare: `vs same time in ${now.getFullYear() - 1}` };
    }
    case 'custom': {
      const from = custom?.from ?? midnight(new Date(now.getTime() - 30 * DAY));
      const to = custom?.to ?? midnight(now);
      const end = new Date(Math.min(new Date(to.getFullYear(), to.getMonth(), to.getDate() + 1).getTime(), now.getTime()));
      const days = Math.max(1, Math.round((end.getTime() - from.getTime()) / DAY));
      return back(from, end, `vs previous ${days} ${days === 1 ? 'day' : 'days'}`);
    }
  }
}
