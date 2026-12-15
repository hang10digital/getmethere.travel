import { airportByCode, findAirport, itemLegs } from './flight-times';
import { itemTime } from './item-types';
import { stayNights } from './essentials';
import { daysBetween } from './dates';
import type { RouteStop } from './trip-stats';
import type { ItineraryItem } from './types';

/**
 * "On the trip" mode: what matters right now on a trip that's under way. Plan times are local where the
 * plan happens (as on a ticket), so "now" is worked out in the trip's own time zone: the zone of the last
 * airport you landed at, else the one you leave from, else the device's own.
 */

const pad = (n: number) => String(n).padStart(2, '0');

/** The trip's time zone right now, from its flights. Null when it has none (then the device's zone is used). */
export function tripZone(items: ItineraryItem[], deviceDay: string): string | null {
  const flights = items
    .filter((i) => i.category === 'travel' && i.subtype === 'flight' && i.day)
    .flatMap((i) =>
      itemLegs(i).map((l) => ({
        ...l,
        day: l.day ?? i.day!,
        endDay: l.endDay ?? i.details.endDay ?? l.day ?? i.day!,
      })),
    )
    .sort((a, b) => `${a.day}${a.time ?? ''}`.localeCompare(`${b.day}${b.time ?? ''}`));
  if (!flights.length) return null;
  const landed = flights.filter((f) => f.endDay <= deviceDay);
  const leg = landed.length ? landed[landed.length - 1] : flights[0];
  const code = landed.length ? leg.toCode : leg.fromCode;
  const name = landed.length ? leg.to : leg.from;
  return (airportByCode(code) ?? findAirport(name))?.tz ?? null;
}

/** Today's date (YYYY-MM-DD) and the time (HH:MM) in a time zone, or on the device when there's none. */
export function nowIn(zone: string | null, now = new Date()): { day: string; time: string } {
  if (zone) {
    try {
      const parts = Object.fromEntries(
        new Intl.DateTimeFormat('en-CA', {
          timeZone: zone,
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          hourCycle: 'h23',
        })
          .formatToParts(now)
          .map((p) => [p.type, p.value]),
      );
      return {
        day: `${parts.year}-${parts.month}-${parts.day}`,
        time: `${parts.hour}:${parts.minute}`,
      };
    } catch {
      // An unknown zone name: fall back to the device.
    }
  }
  return {
    day: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
    time: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
  };
}

const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/** "in 45 min", "in 2h 10m", for a time later today. */
export function inLabel(from: string, to: string): string {
  const m = minutes(to) - minutes(from);
  if (m <= 0) return 'now';
  if (m < 60) return `in ${m} min`;
  const h = Math.floor(m / 60);
  return `in ${h}h${m % 60 ? ` ${m % 60}m` : ''}`;
}

/** A time some minutes earlier, as HH:MM (never before midnight). */
export function minus(time: string, mins: number): string {
  const m = Math.max(0, minutes(time) - mins);
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}

/**
 * For a flight: when to be at the airport. Two hours before, three when it crosses a border. A rule of
 * thumb, said as one, since we don't know the airline's own cut-offs or the queue.
 */
export function airportBy(item: ItineraryItem): { time: string; hours: number } | null {
  if (item.category !== 'travel' || item.subtype !== 'flight' || !item.time) return null;
  const legs = itemLegs(item);
  const first = legs[0];
  const last = legs[legs.length - 1];
  const a = airportByCode(first?.fromCode ?? item.details.fromCode) ?? findAirport(first?.from ?? item.details.from);
  const b = airportByCode(last?.toCode ?? item.details.toCode) ?? findAirport(last?.to ?? item.details.to);
  const hours = a && b && a.country !== b.country ? 3 : 2;
  return { time: minus(item.time, hours * 60), hours };
}

export type TodayPlan = {
  day: string;
  time: string;
  /** 0-based day of the trip. */
  dayIndex: number;
  /** A timed plan going on right now (started, not yet ended). */
  current?: ItineraryItem;
  /** The next timed plan today. */
  next?: ItineraryItem;
  /** The rest of today after next (timed or not). */
  later: ItineraryItem[];
  /** Untimed plans today, when nothing is timed. */
  anytime: ItineraryItem[];
  /** Where you sleep tonight: the stay, and which night of it. */
  tonight?: {
    item: ItineraryItem;
    night: number;
    total: number;
    checkInToday: boolean;
  };
  /** A stay you check out of today. */
  checkout?: ItineraryItem;
  /** Tomorrow's first plan, once today has nothing left. */
  tomorrow?: ItineraryItem;
  /** Today's plans with a confirmation number (planners see these with their files). */
  bookings: ItineraryItem[];
};

const nextDay = (day: string) => {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};

/** Today on the trip, worked out from the plans (pass the settled list, with "Just my plans" applied). */
export function todayPlan(items: ItineraryItem[], days: string[], now: { day: string; time: string }): TodayPlan {
  const { day, time } = now;
  const onDay = (d: string) => items.filter((i) => i.day === d).sort((a, b) => itemTime(a).localeCompare(itemTime(b)));
  const today = onDay(day);
  const timed = today.filter((i) => i.time && i.category !== 'stay');
  // Going on now: started and not yet ended. A plan with no end time counts for up to two hours, but gives
  // way half an hour before the next plan, so the next one comes up in time to get there.
  const after = (i: ItineraryItem) => timed.find((x) => x.time! > i.time!);
  const current = timed
    .filter((i) => {
      if (i.time! > time) return false;
      if (i.details.endTime) return (!!i.details.endDay && i.details.endDay > day) || i.details.endTime > time;
      const n = after(i);
      const until = Math.min(minutes(i.time!) + 120, n ? minutes(n.time!) - 30 : Infinity);
      return minutes(time) < until;
    })
    .pop();
  const next = timed.find((i) => i.time! > time);
  const later = next ? timed.filter((i) => i.time! > next.time! && i.id !== next.id) : [];
  const anytime = today.filter((i) => !i.time && i.category !== 'stay');
  const stay = items.find((i) => i.category === 'stay' && i.day && i.day <= day && (i.details.endDay ? day < i.details.endDay : i.day === day));
  const tonight = stay
    ? {
        item: stay,
        night: daysBetween(stay.day!, day).length,
        total: Math.max(1, stayNights(stay)),
        checkInToday: stay.day === day,
      }
    : undefined;
  const checkout = items.find((i) => i.category === 'stay' && i.details.endDay === day && i.day !== day);
  const tomorrow = !current && !next ? onDay(nextDay(day)).find((i) => i.category !== 'stay' || !!i.time) : undefined;
  const bookings = [...(checkout ? [checkout] : []), ...today].filter(
    (i, k, all) => !!i.details.confirmation?.trim() && all.findIndex((x) => x.id === i.id) === k,
  );
  return {
    day,
    time,
    dayIndex: days.indexOf(day),
    current,
    next,
    later,
    anytime,
    tonight,
    checkout,
    tomorrow,
    bookings,
  };
}

const same = (a?: string, b?: string) => !!a && !!b && a.split(',')[0].trim().toLowerCase() === b.split(',')[0].trim().toLowerCase();

/**
 * Which route stop you're at today, as an index into the route (or -1 before the first stop). A day trip
 * today wins (you're in Sintra, even though you sleep in Lisbon); else the town you sleep in tonight; else
 * the last stop you've reached.
 */
export function routeHere(route: RouteStop[], items: ItineraryItem[], day: string): number {
  if (!route.length) return -1;
  const dayTrip = route.findIndex((s) => !s.home && !s.nights && s.day === day);
  if (dayTrip >= 0) return dayTrip;
  const stay = items.find((i) => i.category === 'stay' && i.day && i.day <= day && !!i.details.endDay && day < i.details.endDay);
  const sleep = stay ? route.findIndex((s) => !s.home && same(s.name, stay.details.location)) : -1;
  if (sleep >= 0) return sleep;
  let at = -1;
  route.forEach((s, k) => {
    if (s.day && s.day <= day && (!s.home || k === 0 || s.day < day)) at = k;
  });
  return at;
}
