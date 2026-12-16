/**
 * When an event happens: the date rules (`runs`) and announced dates (`dates`) of city_events rows, and the
 * editions they give. Pure (no app imports), so api/ask.ts can use it too. city-events.ts re-exports it.
 */

/** A day in the year: a fixed date, or the nth weekday of a month (nth -1 = the last). */
export type DateSpec = {
  /** The month (for an Easter spec, only the usual month). */
  m: number;
  d?: number;
  nth?: number;
  /** Weekday, 0 = Sunday. */
  wd?: number;
  /** Days to add, e.g. -3 for the Thursday before the second Sunday. */
  off?: number;
  /** The weekday nearest `d` (Chicano Park Day: the Saturday nearest April 22). */
  near?: number;
  /** The weekday on or before `d` (the Saturday before St. Patrick's Day). */
  prev?: number;
  /** The weekday on or after `d` (Guelaguetza: the first Monday after July 16). */
  next?: number;
  /** Days from Easter Sunday, for carnival and Holy Week (Mardi Gras = -47). Wins over `d` and `nth`. */
  e?: number;
};
/** One stretch in a year: `start` to `end`, or `start` for `days` days (1 by default). */
export type EventRun = { start: DateSpec; end?: DateSpec; days?: number };

/** What the date functions need from an event. */
export type EventDates = { runs: EventRun[]; dates: [string, string][] };

/** One edition: first and last day (YYYY-MM-DD), and whether the dates were announced or follow the usual pattern. */
export type Occurrence = { start: string; end: string; announced: boolean };

export const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// ---------- Dates ----------

const pad = (n: number) => String(n).padStart(2, '0');
const iso = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const utc = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d));
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86400000);
export const todayIso = () => {
  const n = new Date();
  return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`;
};

/** Easter Sunday in a year (Gregorian, the anonymous algorithm). */
export function easterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((8 * b + 13) / 25) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return utc(year, month, day);
}

/** The day a spec means in one year. */
export function specDate(s: DateSpec, year: number): Date {
  let d: Date;
  if (s.e !== undefined) {
    d = addDays(easterSunday(year), s.e);
  } else if (s.nth !== undefined && s.wd !== undefined) {
    if (s.nth > 0) {
      const first = utc(year, s.m, 1);
      d = addDays(first, ((s.wd - first.getUTCDay() + 7) % 7) + (s.nth - 1) * 7);
    } else {
      const last = utc(year, s.m + 1, 0);
      d = addDays(last, -((last.getUTCDay() - s.wd + 7) % 7));
    }
  } else {
    d = utc(year, s.m, s.d ?? 1);
    if (s.near !== undefined) {
      const back = (d.getUTCDay() - s.near + 7) % 7;
      d = addDays(d, back <= 3 ? -back : 7 - back);
    } else if (s.prev !== undefined) {
      d = addDays(d, -((d.getUTCDay() - s.prev + 7) % 7));
    } else if (s.next !== undefined) {
      d = addDays(d, (s.next - d.getUTCDay() + 7) % 7);
    }
  }
  return s.off ? addDays(d, s.off) : d;
}

/** The editions that start in one year, by the usual pattern (a run whose end is before its start ends next year). */
function ruleOccurrences(e: { runs: EventRun[] }, year: number): Occurrence[] {
  return e.runs.map((r) => {
    const start = specDate(r.start, year);
    let end = r.end ? specDate(r.end, year) : addDays(start, (r.days ?? 1) - 1);
    if (r.end && end < start) end = specDate(r.end, year + 1);
    return { start: iso(start), end: iso(end), announced: false };
  });
}

/**
 * Editions from a year before `from` to two years after it, soonest first: announced dates where a year has
 * them, the usual pattern for the other years.
 */
export function occurrences(e: EventDates, from = todayIso()): Occurrence[] {
  const year = Number(from.slice(0, 4));
  const announced = e.dates.map(([start, end]) => ({ start, end, announced: true }));
  const announcedYears = new Set(announced.map((o) => o.start.slice(0, 4)));
  const out = [...announced];
  for (let y = year - 1; y <= year + 2; y++) {
    if (!announcedYears.has(String(y))) out.push(...ruleOccurrences(e, y));
  }
  return out.sort((a, b) => a.start.localeCompare(b.start));
}

/** The edition happening now or next. */
export function nextOccurrence(e: EventDates, from = todayIso()): Occurrence | undefined {
  return occurrences(e, from).find((o) => o.end >= from);
}

/** Editions that overlap a stretch of days (a trip's), inclusive. */
export function occurrencesBetween(e: EventDates, start: string, end: string): Occurrence[] {
  return occurrences(e, start).filter((o) => o.start <= end && o.end >= start);
}

/** "Dec 13", "Dec 4–5", "Nov 20 – Jan 3", "Jul 10–11 & 17–18". */
export function rangeLabel(o: Pick<Occurrence, 'start' | 'end'>): string {
  const [sm, sd] = [Number(o.start.slice(5, 7)), Number(o.start.slice(8, 10))];
  const [em, ed] = [Number(o.end.slice(5, 7)), Number(o.end.slice(8, 10))];
  if (o.start === o.end) return `${MONTHS_SHORT[sm - 1]} ${sd}`;
  if (sm === em) return `${MONTHS_SHORT[sm - 1]} ${sd}–${ed}`;
  return `${MONTHS_SHORT[sm - 1]} ${sd} – ${MONTHS_SHORT[em - 1]} ${ed}`;
}

