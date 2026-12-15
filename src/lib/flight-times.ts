import { AIRPORT_ZONES, ZONES } from './airport-zones-data';
import type { FlightLeg, ItineraryItem } from './types';

/**
 * Real flight times across time zones. Itinerary times are local at each end, as on a ticket, so a
 * flight's length, a day change and a layover can only be worked out from each airport's time zone.
 */

export type Airport = { code: string; name: string; city: string; country: string; tz: string };

let index: { byCode: Map<string, Airport>; byCity: Map<string, Airport> } | null = null;

const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

function airports() {
  if (index) return index;
  const byCode = new Map<string, Airport>();
  const byCity = new Map<string, Airport>();
  for (const line of AIRPORT_ZONES.split('\n')) {
    const [code, name, city, country, zone] = line.split('|');
    const a: Airport = { code, name, city, country, tz: ZONES[Number(zone)] };
    byCode.set(code, a);
    // The list is sorted most important first, so the first airport for a city is its main one.
    const key = fold(city);
    if (!byCity.has(key)) byCity.set(key, a);
  }
  index = { byCode, byCity };
  return index;
}

export const airportByCode = (code: string | undefined): Airport | null => (code ? (airports().byCode.get(code.toUpperCase()) ?? null) : null);

/**
 * The airport someone means by what they typed: "SAN", "San Diego", "Munich (MUC)", "London Heathrow".
 * A bare city gives its main airport.
 */
export function findAirport(text: string | undefined): Airport | null {
  const t = (text ?? '').trim();
  if (!t) return null;
  const { byCode, byCity } = airports();
  const inBrackets = t.match(/\(([A-Za-z]{3})\)/);
  if (inBrackets) return byCode.get(inBrackets[1].toUpperCase()) ?? null;
  if (/^[A-Za-z]{3}$/.test(t) && byCode.has(t.toUpperCase())) return byCode.get(t.toUpperCase())!;
  const key = fold(t);
  if (byCity.has(key)) return byCity.get(key)!;
  // "San Diego, CA", "Paris, France"
  const head = fold(t.split(',')[0]);
  if (byCity.has(head)) return byCity.get(head)!;
  // "London Heathrow", "Tokyo Narita": match the airport's own name.
  for (const a of byCode.values()) if (fold(a.name) === key || fold(`${a.city} ${a.name}`) === key) return a;
  // "Newark", "Heathrow", "O'Hare": the start of the airport's own name.
  if (key.length >= 4) for (const a of byCode.values()) if (fold(a.name).startsWith(key)) return a;
  return null;
}

/**
 * Airports to suggest while someone types a flight's From or To: an exact code first, then airports in a
 * city that starts with the text ("New York" gives JFK, EWR and LGA), then airports whose own name has a
 * word starting with it ("Newark", "Heathrow"). Most important airports first.
 */
export function searchAirports(text: string, limit = 5): Airport[] {
  const key = fold(text.replace(/\([A-Za-z]{3}\)/, ''));
  if (key.length < 2) return [];
  const { byCode } = airports();
  const out: Airport[] = [];
  const add = (a: Airport | undefined) => {
    if (a && !out.includes(a) && out.length < limit) out.push(a);
  };
  if (key.length === 3) add(byCode.get(key.toUpperCase()));
  const all = [...byCode.values()];
  for (const a of all) if (fold(a.city).startsWith(key)) add(a);
  for (const a of all) if (fold(a.name).split(' ').some((w, i, ws) => ws.slice(i).join(' ').startsWith(key))) add(a);
  return out;
}

/** How a place reads on a card: the airport's city, or what was typed. */
export const placeName = (text: string | undefined, a: Airport | null) => (text?.trim() && !/^[A-Za-z]{3}$/.test(text.trim()) ? text.trim() : (a?.city ?? text ?? ''));

/** An airport's full name, e.g. "San Diego International", "Munich Airport". */
export const airportLabel = (a: Airport) => (fold(a.name) === fold(a.city) ? `${a.name} Airport` : a.name);

// ---------- Time zones ----------

const formatters = new Map<string, Intl.DateTimeFormat>();

/** Minutes the zone is ahead of UTC at an instant. */
function offsetAt(utcMs: number, tz: string): number | null {
  try {
    let f = formatters.get(tz);
    if (!f) {
      f = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        hourCycle: 'h23',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
      formatters.set(tz, f);
    }
    const p = Object.fromEntries(f.formatToParts(new Date(utcMs)).map((x) => [x.type, x.value]));
    const asUtc = Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour) % 24, Number(p.minute));
    return Math.round((asUtc - Math.floor(utcMs / 60000) * 60000) / 60000);
  } catch {
    return null;
  }
}

/** The instant of a local date and time in a zone, in ms since 1970. */
export function toUtc(day: string, time: string, tz: string): number | null {
  const local = Date.parse(`${day}T${time}:00Z`);
  if (Number.isNaN(local)) return null;
  const first = offsetAt(local, tz);
  if (first === null) return null;
  const second = offsetAt(local - first * 60000, tz) ?? first;
  return local - second * 60000;
}

// ---------- Flights ----------

/** One flight of a journey, with its airports resolved and its real length worked out. */
export type Segment = {
  from: string;
  to: string;
  fromAirport: Airport | null;
  toAirport: Airport | null;
  day: string | null;
  time: string | null;
  endDay: string | null;
  endTime: string | null;
  airline?: string;
  flightNumber?: string;
  fromTerminal?: string;
  toTerminal?: string;
  /** Departure and arrival instants, when both airports and times are known. */
  departs: number | null;
  arrives: number | null;
  minutes: number | null;
  /** Calendar days between the local departure and arrival dates: 1 = lands the next day, -1 = the day before. */
  dayShift: number;
};

export type Journey = {
  segments: Segment[];
  /** Waits between flights, one fewer than segments. */
  layovers: { at: Airport | null; place: string; minutes: number | null; changeAirport: boolean }[];
  /** Door-to-door time from the first take-off to the last landing. */
  minutes: number | null;
  dayShift: number;
  /** Minutes the destination's clock is ahead of the origin's, at arrival. Null if unknown. */
  clockChange: number | null;
  /**
   * Whether the stops are known: a flight number or connecting legs were given. A flight typed with only
   * its cities (or an AI guess) may have stops, so it is never called "Nonstop".
   */
  stopsKnown: boolean;
  /** An AI draft's flight that still needs picking: the times are a rough guess (details.flightTbd). */
  tbd: boolean;
};

const diffDays = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

/** The legs of a travel item: its connecting flights if it has them, otherwise the item itself. */
export function itemLegs(item: ItineraryItem): FlightLeg[] {
  const d = item.details;
  if (d.legs && d.legs.length > 1) return d.legs;
  return [
    {
      from: d.from,
      to: d.to,
      fromCode: d.fromCode,
      toCode: d.toCode,
      day: item.day ?? undefined,
      time: item.time ?? undefined,
      endDay: d.endDay,
      endTime: d.endTime,
      airline: d.airline,
      flightNumber: d.flightNumber,
      fromTerminal: d.fromTerminal,
      toTerminal: d.toTerminal,
    },
  ];
}

export function journey(item: ItineraryItem): Journey | null {
  if (item.category !== 'travel') return null;
  const flight = item.subtype === 'flight';
  const segments: Segment[] = itemLegs(item).map((leg) => {
    const fromAirport = flight || leg.fromCode ? (airportByCode(leg.fromCode) ?? findAirport(leg.from)) : null;
    const toAirport = flight || leg.toCode ? (airportByCode(leg.toCode) ?? findAirport(leg.to)) : null;
    const day = leg.day ?? null;
    const endDay = leg.endDay ?? (leg.endTime ? day : null);
    // Trains and buses: if one end's zone is unknown, assume it shares the other's (or plain local clocks).
    const fromTz = fromAirport?.tz ?? (flight ? null : (toAirport?.tz ?? 'UTC'));
    const toTz = toAirport?.tz ?? (flight ? null : (fromAirport?.tz ?? 'UTC'));
    const departs = day && leg.time && fromTz ? toUtc(day, leg.time, fromTz) : null;
    const arrives = endDay && leg.endTime && toTz ? toUtc(endDay, leg.endTime, toTz) : null;
    let minutes = departs !== null && arrives !== null ? Math.round((arrives - departs) / 60000) : null;
    // Over 22 hours nonstop, or negative, means a typo or a wrong airport guess: don't show a length.
    if (minutes !== null && (minutes <= 0 || minutes > 22 * 60)) minutes = null;
    return {
      from: placeName(leg.from, fromAirport),
      to: placeName(leg.to, toAirport),
      fromAirport,
      toAirport,
      day,
      time: leg.time ?? null,
      endDay,
      endTime: leg.endTime ?? null,
      airline: leg.airline,
      flightNumber: leg.flightNumber,
      fromTerminal: leg.fromTerminal,
      toTerminal: leg.toTerminal,
      departs,
      arrives: minutes === null ? null : arrives,
      minutes,
      dayShift: day && endDay ? diffDays(day, endDay) : 0,
    };
  });
  const layovers = segments.slice(1).map((next, i) => {
    const prev = segments[i];
    let minutes = prev.arrives !== null && next.departs !== null ? Math.round((next.departs - prev.arrives) / 60000) : null;
    if (minutes !== null && (minutes < 0 || minutes > 3 * 24 * 60)) minutes = null;
    const changeAirport = !!prev.toAirport && !!next.fromAirport && prev.toAirport.code !== next.fromAirport.code;
    return { at: prev.toAirport ?? next.fromAirport, place: prev.to || next.from, minutes, changeAirport };
  });
  const first = segments[0];
  const last = segments[segments.length - 1];
  const allKnown = segments.every((s) => s.minutes !== null) && layovers.every((l) => l.minutes !== null);
  const minutes = allKnown && first.departs !== null && last.arrives !== null ? Math.round((last.arrives - first.departs) / 60000) : null;
  let clockChange: number | null = null;
  const fromTz = first.fromAirport?.tz;
  const toTz = last.toAirport?.tz;
  if (fromTz && toTz && last.arrives !== null) {
    const a = offsetAt(last.arrives, fromTz);
    const b = offsetAt(last.arrives, toTz);
    if (a !== null && b !== null) clockChange = b - a;
  }
  return {
    segments,
    layovers,
    minutes,
    dayShift: first.day && last.endDay ? diffDays(first.day, last.endDay) : 0,
    clockChange,
    stopsKnown: segments.length > 1 || segments.some((s) => !!s.flightNumber && !s.flightNumber.includes(',')),
    tbd: !!item.details.flightTbd,
  };
}

/** "11h 10m", "45m", "2h" */
export function formatDuration(minutes: number | null): string {
  if (minutes === null) return '';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m}m`;
  return m ? `${h}h ${String(m).padStart(2, '0')}m` : `${h}h`;
}

/** "+1", "-1", or "" */
export const dayShiftLabel = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `${n}` : '');

/** "Nonstop", "1 stop · FRA", "2 stops · FRA, DOH" */
export function stopsLabel(j: Journey): string {
  const n = j.layovers.length;
  if (j.tbd) return 'Not picked yet';
  if (!n) return j.stopsKnown ? 'Nonstop' : '';
  const where = j.layovers.map((l) => l.at?.code ?? l.place).filter(Boolean).join(', ');
  return `${n} ${n === 1 ? 'stop' : 'stops'}${where ? ` · ${where}` : ''}`;
}

/** "Munich is 9 hours ahead of San Diego", "Honolulu is 19 hours behind Tokyo", or "" when clocks match. */
export function clockChangeLabel(j: Journey): string {
  const change = j.clockChange;
  if (!change) return '';
  const from = j.segments[0].fromAirport?.city ?? j.segments[0].from;
  const to = j.segments[j.segments.length - 1].toAirport?.city ?? j.segments[j.segments.length - 1].to;
  const abs = Math.abs(change);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  const amount = m ? `${h ? `${h}h ` : ''}${m}m` : `${h} ${h === 1 ? 'hour' : 'hours'}`;
  return `${to} is ${amount} ${change > 0 ? 'ahead of' : 'behind'} ${from}`;
}

/** Codes for a route, e.g. "SAN → MUC", or the place names when the airports aren't known. */
export function routeLabel(j: Journey): string {
  const first = j.segments[0];
  const last = j.segments[j.segments.length - 1];
  return [first.fromAirport?.code ?? first.from, last.toAirport?.code ?? last.to].filter(Boolean).join(' → ');
}
