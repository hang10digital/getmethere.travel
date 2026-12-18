/**
 * Live flight status on travel day: the shape we keep (flight_watches.live, flight-alerts.sql), how it's read from
 * AeroDataBox, when to check next, and which alerts a change means. Shared by the check run (api/flight-watch.ts)
 * and the app (status lines on trip pages, the follow page). No network here.
 *
 * Cost: AeroDataBox is paid per call, so a flight is checked only at set points around its departure and landing
 * (CHECK_POINTS, at most MAX_CHECKS calls), and only for people with live updates this month.
 */

/** What a flight is doing, simplified from AeroDataBox's status. */
export type FlightState = 'scheduled' | 'checkin' | 'boarding' | 'departed' | 'landed' | 'cancelled' | 'diverted' | 'unknown';

export type FlightLive = {
  state: FlightState;
  /** AeroDataBox's own word ("Expected", "Boarding", "Canceled"…). */
  raw?: string;
  depGate?: string;
  depTerminal?: string;
  checkInDesk?: string;
  arrGate?: string;
  arrTerminal?: string;
  belt?: string;
  /** Instants as ISO strings (UTC). Revised = the airline's latest estimate or actual. */
  schedDep?: string;
  revDep?: string;
  schedArr?: string;
  revArr?: string;
  /** Local wall-clock times ("HH:MM") at each airport, for messages. */
  schedDepLocal?: string;
  revDepLocal?: string;
  schedArrLocal?: string;
  revArrLocal?: string;
  /** Minutes late leaving and arriving (negative = early). */
  delay?: number;
  arrDelay?: number;
  aircraft?: string;
  /** The flight number wasn't found for that day. */
  notFound?: boolean;
  /** When this was read (ISO). */
  at: string;
};

// ── Reading AeroDataBox ────────────────────────────────────────────────────────────────────────────────

export type AdbTime = { utc?: string; local?: string };
export type AdbEnd = {
  airport?: { iata?: string; icao?: string; name?: string; shortName?: string; municipalityName?: string };
  scheduledTime?: AdbTime;
  revisedTime?: AdbTime;
  predictedTime?: AdbTime;
  runwayTime?: AdbTime;
  terminal?: string;
  gate?: string;
  checkInDesk?: string;
  baggageBelt?: string;
};
export type AdbFlight = {
  number?: string;
  status?: string;
  isCargo?: boolean;
  codeshareStatus?: string;
  airline?: { name?: string; iata?: string };
  aircraft?: { model?: string };
  departure?: AdbEnd;
  arrival?: AdbEnd;
};

/** "2027-01-15 16:25Z" → ISO, or undefined. */
export function adbUtc(t: AdbTime | undefined): string | undefined {
  const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/.exec(t?.utc ?? '');
  return m ? `${m[1]}T${m[2]}:00Z` : undefined;
}
/** "2027-01-15 08:25-08:00" → "08:25". */
export const adbLocalTime = (t: AdbTime | undefined) => /[ T](\d{2}:\d{2})/.exec(t?.local ?? '')?.[1];
export const adbLocalDay = (t: AdbTime | undefined) => /^(\d{4}-\d{2}-\d{2})/.exec(t?.local ?? '')?.[1];

const STATE: Record<string, FlightState> = {
  expected: 'scheduled',
  unknown: 'scheduled',
  delayed: 'scheduled',
  checkin: 'checkin',
  boarding: 'boarding',
  gateclosed: 'boarding',
  departed: 'departed',
  enroute: 'departed',
  approaching: 'departed',
  arrived: 'landed',
  landed: 'landed',
  canceled: 'cancelled',
  cancelled: 'cancelled',
  canceleduncertain: 'cancelled',
  diverted: 'diverted',
};

const clean = (s: string | undefined, max = 12) => (s ?? '').trim().slice(0, max) || undefined;
const minsBetween = (a?: string, b?: string) => (a && b ? Math.round((Date.parse(b) - Date.parse(a)) / 60000) : undefined);

/** One AeroDataBox flight → what we keep. */
export function liveFromAdb(f: AdbFlight, now = new Date()): FlightLive {
  const d = f.departure ?? {};
  const a = f.arrival ?? {};
  const schedDep = adbUtc(d.scheduledTime);
  const schedArr = adbUtc(a.scheduledTime);
  const depNew = d.runwayTime?.utc ? d.runwayTime : (d.revisedTime ?? d.predictedTime);
  const arrNew = a.runwayTime?.utc ? a.runwayTime : (a.revisedTime ?? a.predictedTime);
  const revDep = adbUtc(depNew);
  const revArr = adbUtc(arrNew);
  let state = STATE[(f.status ?? '').toLowerCase().replace(/[^a-z]/g, '')] ?? 'unknown';
  // Past its landing time with a runway time: landed, whatever the word says.
  if (state === 'departed' && a.runwayTime?.utc) state = 'landed';
  const live: FlightLive = {
    state,
    raw: clean(f.status, 24),
    depGate: clean(d.gate),
    depTerminal: clean(d.terminal),
    checkInDesk: clean(d.checkInDesk, 20),
    arrGate: clean(a.gate),
    arrTerminal: clean(a.terminal),
    belt: clean(a.baggageBelt),
    schedDep,
    revDep,
    schedArr,
    revArr,
    schedDepLocal: adbLocalTime(d.scheduledTime),
    revDepLocal: adbLocalTime(depNew),
    schedArrLocal: adbLocalTime(a.scheduledTime),
    revArrLocal: adbLocalTime(arrNew),
    delay: minsBetween(schedDep, revDep),
    arrDelay: minsBetween(schedArr, revArr),
    aircraft: clean(f.aircraft?.model, 40),
    at: now.toISOString(),
  };
  for (const k of Object.keys(live) as (keyof FlightLive)[]) if (live[k] === undefined) delete live[k];
  return live;
}

/** Of a flight number's flights that day, the one leaving from this airport (codeshares and multi-leg numbers). */
export function pickAdb(list: AdbFlight[], fromCode: string): AdbFlight | null {
  const mine = list.filter((f) => !f.isCargo && (f.departure?.airport?.iata ?? '').toUpperCase() === fromCode.toUpperCase());
  return mine.find((f) => f.codeshareStatus !== 'IsCodeshared') ?? mine[0] ?? null;
}

// ── When to check ──────────────────────────────────────────────────────────────────────────────────────

const MIN = 60_000;
const HOUR = 60 * MIN;
/** Paid checks a flight gets at most. A normal flight uses about 16 (2 AeroDataBox units each, about 5¢ a flight on API.Market Pro). */
export const MAX_CHECKS = 18;

/**
 * Check points before take-off, in minutes. One a day before (terminal, times) and one 6 hours before (early
 * delays and cancellations), then close together in the last 3 hours, when gates are given and most delays are
 * announced: every 30 minutes, then every 15 in the last hour. The check run comes every 5 minutes, so a point
 * is never more than 5 minutes late.
 */
export const BEFORE_DEP = [24 * 60, 6 * 60, 180, 150, 120, 90, 60, 45, 30, 15, 5];
/** After take-off: one to confirm it left, then around the expected landing (landed, bag belt). */
export const AFTER_DEP = 20;
export const AROUND_ARR = [-20, 5, 30, 75];

/** Every check point for a flight, in order (instants). */
export function checkPoints(dep: number, arr: number | null): number[] {
  const a = arr ?? dep + 3 * HOUR;
  const pts = [...BEFORE_DEP.map((m) => dep - m * MIN), dep + AFTER_DEP * MIN, ...AROUND_ARR.map((m) => a + m * MIN)];
  return [...new Set(pts)].sort((x, y) => x - y);
}

/**
 * The next paid check: the next point in checkPoints after now. Null = done. A failed check retries in
 * 5 minutes (retryAfterFail), still within MAX_CHECKS.
 */
export function nextCheckAt(o: { dep: number; arr: number | null; live: FlightLive | null; checks: number; now: number; failed?: boolean }): number | null {
  const { dep, now, live, checks } = o;
  if (checks >= MAX_CHECKS) return null;
  if (live?.state === 'cancelled' || live?.state === 'landed' || live?.state === 'diverted') return null;
  if (live?.notFound && checks >= 3) return null;
  const arr = o.arr ?? dep + 3 * HOUR;
  // A failed call: try again soon, unless the flight is long over.
  if (o.failed) return now < arr + 4 * HOUR ? now + 5 * MIN : null;
  // No check yet and it's already within a day (added late, or the day-before point passed): now.
  if (checks === 0 && now >= dep - 24 * HOUR) return now;
  const next = checkPoints(dep, o.arr).find((p) => p > now + MIN);
  if (next) return next;
  // Running very late with no landing yet: once more in half an hour, for up to 4 hours after the expected landing.
  return now < arr + 4 * HOUR ? now + 30 * MIN : null;
}

/**
 * How timely an alert was, for the reliability log. Take-off and landing: minutes after it happened that we
 * found out (late = over 30). Cancellations: found after the planned take-off = late. Gates and delays: minutes
 * before take-off that people heard (lead; late = under 10 minutes to go).
 */
export function alertTiming(type: FlightEvent['type'], live: FlightLive, dep: number, now: number): { lagMin: number; ok: boolean; measure: 'late' | 'lead' } {
  const mins = (ms: number) => Math.round(ms / MIN);
  if (type === 'dep') {
    const at = Date.parse(live.revDep ?? '') || dep;
    const lag = mins(now - at);
    return { lagMin: lag, ok: lag <= 30, measure: 'late' };
  }
  if (type === 'land') {
    const at = Date.parse(live.revArr ?? live.schedArr ?? '');
    const lag = at ? mins(now - at) : 0;
    return { lagMin: lag, ok: lag <= 30, measure: 'late' };
  }
  const lead = mins((Date.parse(live.revDep ?? '') || dep) - now);
  if (type === 'cancel' || type === 'divert') return { lagMin: lead, ok: type === 'divert' || lead > 0, measure: 'lead' };
  return { lagMin: lead, ok: lead >= 10, measure: 'lead' };
}

/** Departure and arrival instants to plan around: the latest estimate, else the schedule, else the itinerary's. */
export function planTimes(live: FlightLive | null, fallbackDep: number, fallbackArr: number | null): { dep: number; arr: number | null } {
  const dep = Date.parse(live?.revDep ?? live?.schedDep ?? '') || fallbackDep;
  const arr = Date.parse(live?.revArr ?? live?.schedArr ?? '') || fallbackArr;
  return { dep, arr };
}

// ── Which alerts a change means ────────────────────────────────────────────────────────────────────────

/** What went out already (flight_watches.sent). */
export type Sent = { gate?: string; delay?: number; ontime?: boolean; dep?: boolean; land?: boolean; cancel?: boolean; divert?: boolean; f?: string[] };

export type FlightEvent =
  | { type: 'gate'; gate: string; was?: string }
  | { type: 'delay'; minutes: number }
  | { type: 'ontime' }
  | { type: 'cancel' }
  | { type: 'divert' }
  | { type: 'dep' }
  | { type: 'land' };

/** Rounded to 15 minutes, so a delay creeping 40 → 45 → 50 doesn't send three alerts. */
export const delayBucket = (m: number) => Math.round(m / 15) * 15;

/** Compares new live data with what was sent: the alerts to send, and the new `sent`. */
export function liveEvents(live: FlightLive, sent: Sent): { events: FlightEvent[]; sent: Sent } {
  const out: FlightEvent[] = [];
  const next: Sent = { ...sent };
  if (live.notFound) return { events: out, sent: next };
  if (live.state === 'cancelled') {
    if (!sent.cancel) out.push({ type: 'cancel' });
    next.cancel = true;
    return { events: out, sent: next };
  }
  if (live.state === 'diverted') {
    if (!sent.divert) out.push({ type: 'divert' });
    next.divert = true;
    return { events: out, sent: next };
  }
  const airborne = live.state === 'departed' || live.state === 'landed';
  if (!airborne && live.depGate && live.depGate !== sent.gate) {
    out.push({ type: 'gate', gate: live.depGate, was: sent.gate });
    next.gate = live.depGate;
  }
  if (!airborne) {
    const d = live.delay ?? 0;
    const was = sent.delay ?? 0;
    if (d >= 15 && delayBucket(d) !== delayBucket(was) && Math.abs(d - was) >= 15) {
      out.push({ type: 'delay', minutes: d });
      next.delay = d;
    } else if (was >= 15 && d < 10) {
      out.push({ type: 'ontime' });
      next.delay = d;
    }
  }
  if (airborne && !sent.dep) {
    out.push({ type: 'dep' });
    next.dep = true;
  }
  if (live.state === 'landed' && !sent.land) {
    out.push({ type: 'land' });
    next.land = true;
  }
  return { events: out, sent: next };
}

// ── Words ──────────────────────────────────────────────────────────────────────────────────────────────

/** "UA123" → "UA 123". */
export const prettyNumber = (n: string) => n.replace(/^([A-Z0-9]{2}|[A-Z]{3})(\d)/, '$1 $2');

/** A short status for a line on a card, and its tone. */
export function statusLine(live: FlightLive | null): { text: string; tone: 'good' | 'warn' | 'bad' | 'plain' } | null {
  if (!live || live.notFound) return null;
  switch (live.state) {
    case 'cancelled':
      return { text: 'Cancelled', tone: 'bad' };
    case 'diverted':
      return { text: 'Diverted', tone: 'bad' };
    case 'landed':
      return { text: live.arrDelay && live.arrDelay >= 15 ? `Landed ${fmtMins(live.arrDelay)} late` : 'Landed', tone: 'good' };
    case 'departed':
      return { text: live.arrDelay && live.arrDelay >= 15 ? `In the air · ${fmtMins(live.arrDelay)} late` : 'In the air', tone: 'good' };
    case 'boarding':
      return { text: live.raw?.toLowerCase().includes('gate') ? 'Gate closed' : 'Boarding', tone: 'good' };
    default:
      if (live.delay && live.delay >= 15) return { text: `Delayed ${fmtMins(live.delay)}`, tone: 'warn' };
      return { text: live.state === 'checkin' ? 'Check-in open · on time' : 'On time', tone: 'good' };
  }
}

/** 45 → "45 min", 130 → "2h 10m". */
export function fmtMins(m: number): string {
  const n = Math.abs(Math.round(m));
  if (n < 60) return `${n} min`;
  return `${Math.floor(n / 60)}h${n % 60 ? ` ${n % 60}m` : ''}`;
}

/** The watch key for a flight: number, local departure day and departure airport. */
export const watchKey = (number: string, day: string, from: string) => `${number.replace(/\s+/g, '').toUpperCase()}|${day}|${from.toUpperCase()}`;
