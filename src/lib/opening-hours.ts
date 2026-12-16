/**
 * Opening hours as OpenStreetMap writes them (the opening_hours tag), read well enough to say whether a
 * place is open at a time on a date. Covers the common forms:
 *   "Mo-Su 09:00-17:00", "Mo-Fr 08:00-18:00; Sa,Su 10:00-16:00", "Tu-Su 10:00-17:00; Mo off",
 *   "11:00-14:00,17:00-22:00" (every day), "24/7", "Mo-Fr 18:00-02:00" (past midnight).
 * Anything we can't read fully (month ranges, public holidays only, "sunrise-sunset", comments) gives
 * null for the whole tag, so we never warn on a guess. Holiday rules ("PH off") are ignored.
 */

const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

/** Minutes after midnight, [open, close). Close may pass 24:00 for places open past midnight. */
export type Span = [number, number];
/** Spans per weekday, Sunday first. */
export type WeekHours = Span[][];

const toMin = (t: string): number | null => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  return h <= 48 && min < 60 ? h * 60 + min : null;
};

function dayList(part: string): number[] | null {
  const out: number[] = [];
  for (const piece of part.split(',')) {
    const p = piece.trim();
    const range = /^([A-Z][a-z])-([A-Z][a-z])$/.exec(p);
    if (range) {
      const a = DAYS.indexOf(range[1]);
      const b = DAYS.indexOf(range[2]);
      if (a < 0 || b < 0) return null;
      for (let d = a; ; d = (d + 1) % 7) {
        out.push(d);
        if (d === b) break;
      }
      continue;
    }
    const d = DAYS.indexOf(p);
    if (d < 0) return null;
    out.push(d);
  }
  return out;
}

function spans(part: string): Span[] | null {
  const out: Span[] = [];
  for (const piece of part.split(',')) {
    const [a, b] = piece.split('-');
    const open = a ? toMin(a) : null;
    let close = b ? toMin(b) : null;
    if (open == null || close == null) return null;
    if (close <= open) close += 24 * 60;
    out.push([open, close]);
  }
  return out;
}

export function parseOpeningHours(raw: string | undefined | null): WeekHours | null {
  const text = raw?.trim();
  if (!text) return null;
  if (text === '24/7') return Array.from({ length: 7 }, () => [[0, 24 * 60]]);
  const week: WeekHours = Array.from({ length: 7 }, () => []);
  let any = false;
  for (const ruleRaw of text.split(';')) {
    const rule = ruleRaw.trim();
    if (!rule) continue;
    if (/^PH\b/.test(rule)) continue;
    // "Mo-Fr 09:00-17:00", "Mo off", "09:00-17:00", "Sa,Su,PH 10:00-16:00"
    const m = /^((?:[A-Z][a-z](?:-[A-Z][a-z])?)(?:,(?:[A-Z][a-z](?:-[A-Z][a-z])?|PH))*)?\s*(.*)$/.exec(rule);
    if (!m) return null;
    const daysPart = m[1]?.replace(/,PH\b/g, '');
    const rest = m[2].trim();
    const days = daysPart ? dayList(daysPart) : [0, 1, 2, 3, 4, 5, 6];
    if (!days) return null;
    if (rest === 'off' || rest === 'closed') {
      for (const d of days) week[d] = [];
      any = true;
      continue;
    }
    const s = spans(rest);
    if (!s) return null;
    // A later rule for the same day replaces the earlier one, as in OpenStreetMap.
    for (const d of days) week[d] = s;
    any = true;
  }
  return any ? week : null;
}

/** Spans that cover `day` (YYYY-MM-DD): its own, plus the night before running past midnight. */
function spansOn(week: WeekHours, day: string): Span[] {
  const wd = new Date(`${day}T12:00:00Z`).getUTCDay();
  const before = week[(wd + 6) % 7].filter(([, c]) => c > 24 * 60).map(([, c]): Span => [0, c - 24 * 60]);
  return [...before, ...week[wd]];
}

export type OpenCheck =
  /** Open at that time; `closes` is when that stretch ends (minutes), if it's within the day. */
  | { open: true; closes: number }
  /** Shut at that time. `opens`/`closes` describe the day's hours, when it opens at all. */
  | { open: false; opens?: number; closes?: number };

/** Whether a place is open at `time` (HH:MM) on `day`, or null when its hours aren't known. */
export function openAt(raw: string | undefined | null, day: string, time: string): OpenCheck | null {
  const week = parseOpeningHours(raw);
  const t = toMin(time);
  if (!week || t == null) return null;
  const today = spansOn(week, day);
  const hit = today.find(([o, c]) => t >= o && t < c);
  if (hit) return { open: true, closes: hit[1] };
  const later = today.filter(([o]) => o > t).sort((a, b) => a[0] - b[0])[0];
  const first = [...today].sort((a, b) => a[0] - b[0])[0];
  const last = [...today].sort((a, b) => b[1] - a[1])[0];
  return { open: false, opens: later?.[0], closes: later ? later[1] : last?.[1] ?? first?.[1] };
}

/** "17:00" from minutes (wrapping past midnight). */
export const minKey = (m: number) => {
  const x = ((m % (24 * 60)) + 24 * 60) % (24 * 60);
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
};
