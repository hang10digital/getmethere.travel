import { formatTime } from '@/lib/prefs';

/**
 * Opening hours are saved as seven short lines (Monday first), so older pages keep working:
 *   ''                  not given
 *   'Closed'            closed all day
 *   'Open'              open, times not given
 *   '09:00–17:00'       open with times (24-hour inside, shown in each traveller's own 12h/24h choice)
 * Older free text such as "7 am – 10 pm" is read where it can be and kept as typed where it can't.
 */
export type DayHours =
  | { state: 'unset' }
  | { state: 'closed' }
  | { state: 'open' }
  | { state: 'times'; from: string; to: string }
  | { state: 'text'; text: string };

const T = /^([01]?\d|2[0-3]):([0-5]\d)$/;

/** "7 am", "7:30pm", "19:00" → "07:00" (or null). */
function toClock(raw: string): string | null {
  const s = raw.trim().toLowerCase().replace(/\./g, '');
  const m = /^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/.exec(s);
  if (!m) return null;
  let h = Number(m[1]);
  const min = m[2] ?? '00';
  if (m[3]) {
    if (h < 1 || h > 12) return null;
    h = (h % 12) + (m[3] === 'pm' ? 12 : 0);
  }
  const out = `${String(h).padStart(2, '0')}:${min}`;
  return T.test(out) ? out : null;
}

export function parseDay(raw: string | undefined): DayHours {
  const s = (raw ?? '').trim();
  if (!s) return { state: 'unset' };
  if (/^closed$/i.test(s)) return { state: 'closed' };
  if (/^open$/i.test(s)) return { state: 'open' };
  const parts = s.split(/\s*[–—-]\s*|\s+to\s+/i);
  if (parts.length === 2) {
    const from = toClock(parts[0]);
    const to = toClock(parts[1]);
    if (from && to) return { state: 'times', from, to };
  }
  return { state: 'text', text: s };
}

export function serializeDay(d: DayHours): string {
  switch (d.state) {
    case 'unset':
      return '';
    case 'closed':
      return 'Closed';
    case 'open':
      return 'Open';
    case 'times':
      return `${d.from}–${d.to}`;
    case 'text':
      return d.text;
  }
}

/** The line a traveller reads, with times in their own format: "9:00 AM – 5:00 PM", "Closed", "Open". */
export function showDay(raw: string | undefined): string {
  const d = parseDay(raw);
  switch (d.state) {
    case 'unset':
      return '–';
    case 'closed':
      return 'Closed';
    case 'open':
      return 'Open';
    case 'times':
      return `${formatTime(d.from)} – ${formatTime(d.to)}`;
    case 'text':
      return d.text;
  }
}
