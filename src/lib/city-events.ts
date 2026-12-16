/**
 * A city's signature annual events: parades, festivals, Christmas markets, big shows and seasons like whale
 * migration. Curated and fact-checked (scripts/events/), kept in the city_events table: roughly 15 to 50
 * per city, the ones worth planning a trip around, never a full listings feed.
 *
 * Each event says when it happens in a year (`runs`), and the app works out the next dates from that. Dates
 * a city has already announced (`dates`) win over the rule for their year. Rule dates are the usual
 * pattern, so the page says to check the official site.
 */
import { isShown } from './data-trust';
import { isHintSite, tierOf, type Confidence } from './source-tiers';
import { useEffect, useState } from 'react';

import { cityKeyOf } from './discover';
import { supabase } from './supabase';

export type EventKind = 'festival' | 'parade' | 'holiday' | 'sport' | 'music' | 'arts' | 'food' | 'nature' | 'show';

/** A day in the year: a fixed date, or the nth weekday of a month (nth -1 = the last). */
export type DateSpec = {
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
};
/** One stretch in a year: `start` to `end`, or `start` for `days` days (1 by default). */
export type EventRun = { start: DateSpec; end?: DateSpec; days?: number };

export type CityEvent = {
  id: string;
  cityKey: string;
  name: string;
  kind: EventKind;
  summary: string;
  runs: EventRun[];
  dates: [string, string][];
  when: string;
  area?: string;
  venue?: string;
  placeTitle?: string;
  location?: string;
  cost?: 'free' | 'paid' | 'mixed';
  costNote?: string;
  officialUrl?: string;
  sources: string[];
  photoUrl?: string;
  photoCredit?: string;
  photoLink?: string;
  fame: 1 | 2 | 3;
  lastChecked?: string;
};

/** One edition: first and last day (YYYY-MM-DD), and whether the dates were announced or follow the usual pattern. */
export type Occurrence = { start: string; end: string; announced: boolean };

export const EVENT_KINDS: { value: EventKind; label: string; icon: string }[] = [
  { value: 'festival', label: 'Festivals & fairs', icon: '🎪' },
  { value: 'parade', label: 'Parades', icon: '🎉' },
  { value: 'holiday', label: 'Holidays', icon: '🎄' },
  { value: 'music', label: 'Music', icon: '🎶' },
  { value: 'arts', label: 'Arts & culture', icon: '🎭' },
  { value: 'food', label: 'Food & drink', icon: '🍷' },
  { value: 'sport', label: 'Sport', icon: '🏟️' },
  { value: 'show', label: 'Shows', icon: '✈️' },
  { value: 'nature', label: 'Nature & seasons', icon: '🐋' },
];
export const eventKind = (k: EventKind) => EVENT_KINDS.find((x) => x.value === k) ?? EVENT_KINDS[0];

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

/** The day a spec means in one year. */
export function specDate(s: DateSpec, year: number): Date {
  let d: Date;
  if (s.nth !== undefined && s.wd !== undefined) {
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
    }
  }
  return s.off ? addDays(d, s.off) : d;
}

/** The editions that start in one year, by the usual pattern (a run whose end is before its start ends next year). */
function ruleOccurrences(e: Pick<CityEvent, 'runs'>, year: number): Occurrence[] {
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
export function occurrences(e: Pick<CityEvent, 'runs' | 'dates'>, from = todayIso()): Occurrence[] {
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
export function nextOccurrence(e: Pick<CityEvent, 'runs' | 'dates'>, from = todayIso()): Occurrence | undefined {
  return occurrences(e, from).find((o) => o.end >= from);
}

/** Editions that overlap a stretch of days (a trip's), inclusive. */
export function occurrencesBetween(e: Pick<CityEvent, 'runs' | 'dates'>, start: string, end: string): Occurrence[] {
  return occurrences(e, start).filter((o) => o.start <= end && o.end >= start);
}

/** Whether an event runs in a month (1 to 12) in the coming year. */
export function inMonth(e: CityEvent, month: number, from = todayIso()): boolean {
  const next = occurrences(e, from).filter((o) => o.end >= from).slice(0, Math.max(1, e.runs.length) * 2);
  return next.some((o) => {
    const [s, t] = [Number(o.start.slice(5, 7)), Number(o.end.slice(5, 7))];
    // A run over New Year (Dec to Mar) covers the months that wrap round.
    return s <= t ? month >= s && month <= t : month >= s || month <= t;
  });
}

/** "Dec 13", "Dec 4–5", "Nov 20 – Jan 3", "Jul 10–11 & 17–18". */
export function rangeLabel(o: Pick<Occurrence, 'start' | 'end'>): string {
  const [sm, sd] = [Number(o.start.slice(5, 7)), Number(o.start.slice(8, 10))];
  const [em, ed] = [Number(o.end.slice(5, 7)), Number(o.end.slice(8, 10))];
  if (o.start === o.end) return `${MONTHS_SHORT[sm - 1]} ${sd}`;
  if (sm === em) return `${MONTHS_SHORT[sm - 1]} ${sd}–${ed}`;
  return `${MONTHS_SHORT[sm - 1]} ${sd} – ${MONTHS_SHORT[em - 1]} ${ed}`;
}

/**
 * The next dates as a short line: both editions when an event runs twice close together (the two Parade of
 * Lights Sundays), with the year when it isn't this one.
 */
export function nextDatesLabel(e: CityEvent, from = todayIso()): string {
  const next = occurrences(e, from).filter((o) => o.end >= from);
  if (!next.length) return e.when;
  const first = next[0];
  const sameMonth = next.slice(1).filter((o) => o.start.slice(0, 7) === first.start.slice(0, 7) && o.start !== first.start);
  let label = rangeLabel(first);
  for (const o of sameMonth) label += ` & ${rangeLabel(o).replace(`${MONTHS_SHORT[Number(o.start.slice(5, 7)) - 1]} `, '')}`;
  const year = first.start.slice(0, 4);
  return year === from.slice(0, 4) ? label : `${label}, ${year}`;
}

/** Whether it's on right now. */
export const isOn = (e: CityEvent, today = todayIso()) => {
  const o = nextOccurrence(e, today);
  return !!o && o.start <= today;
};

export const costLabel = (e: Pick<CityEvent, 'cost'>) => (e.cost === 'free' ? 'Free' : e.cost === 'mixed' ? 'Free & paid' : e.cost === 'paid' ? 'Paid' : '');

/** Soonest first; on the same day, the bigger draw first. */
export function bySoonest(list: CityEvent[], from = todayIso()): CityEvent[] {
  const when = new Map(list.map((e) => [e.id, nextOccurrence(e, from)?.start ?? '9999']));
  return [...list].sort((a, b) => when.get(a.id)!.localeCompare(when.get(b.id)!) || b.fame - a.fame || a.name.localeCompare(b.name));
}

/**
 * What's coming up, for a short row: events starting next, soonest first. Ones already under way (a run of
 * shows since early November) only lead when they're a big draw, so the row isn't stuck on long runs.
 */
export function upcoming(list: CityEvent[], n: number, from = todayIso()): CityEvent[] {
  const key = (e: CityEvent) => {
    const o = nextOccurrence(e, from);
    if (!o) return '9999';
    return o.start >= from || e.fame === 3 ? (o.start >= from ? o.start : from) : `${o.end}~`;
  };
  return [...list].sort((a, b) => key(a).localeCompare(key(b)) || b.fame - a.fame).slice(0, n);
}

// ---------- Loading ----------

type Row = {
  id: string;
  city_key: string;
  name: string;
  kind: EventKind;
  summary: string;
  runs: EventRun[];
  dates: [string, string][];
  when_text: string;
  area: string | null;
  venue: string | null;
  place_title: string | null;
  location: string | null;
  cost: CityEvent['cost'] | null;
  cost_note: string | null;
  official_url: string | null;
  sources: string[] | null;
  photo_url: string | null;
  photo_credit: string | null;
  photo_link: string | null;
  fame: number;
  last_checked_at: string | null;
};

const fromRow = (r: Row): CityEvent => ({
  id: r.id,
  cityKey: r.city_key,
  name: r.name,
  kind: r.kind,
  summary: r.summary,
  runs: Array.isArray(r.runs) ? r.runs : [],
  dates: Array.isArray(r.dates) ? r.dates : [],
  when: r.when_text,
  area: r.area ?? undefined,
  venue: r.venue ?? undefined,
  placeTitle: r.place_title ?? undefined,
  location: r.location ?? undefined,
  cost: r.cost ?? undefined,
  costNote: r.cost_note ?? undefined,
  officialUrl: r.official_url ?? undefined,
  sources: r.sources ?? [],
  photoUrl: r.photo_url ?? undefined,
  photoCredit: r.photo_credit ?? undefined,
  photoLink: r.photo_link ?? undefined,
  fame: Math.min(3, Math.max(1, r.fame)) as CityEvent['fame'],
  lastChecked: r.last_checked_at ?? undefined,
});

/**
 * How sure we are of an event (data-trust.ts). `official_url` is the organiser's or venue's own site, which
 * is tier 1 for its own event (source-tiers.ts), so it makes the event verified unless it points at a social
 * or review site; otherwise the best of `sources` decides (a trusted reference = sourced); nothing, unverified.
 */
export function eventConfidence(e: Pick<CityEvent, 'officialUrl' | 'sources'>): Confidence {
  if (e.officialUrl && !isHintSite(e.officialUrl)) return 'verified';
  const best = e.sources.reduce<number>((t, u) => (u ? Math.min(t, tierOf(u)) : t), 3);
  return best === 1 ? 'verified' : best === 2 ? 'sourced' : 'unverified';
}

const cache = new Map<string, Promise<CityEvent[]>>();

/** A city's events (empty until city-events.sql has run, or for a city with none yet). */
export function loadCityEvents(cityKey: string): Promise<CityEvent[]> {
  if (!supabase) return Promise.resolve([]);
  let p = cache.get(cityKey);
  if (!p) {
    p = Promise.resolve(supabase.from('city_events').select('*').eq('city_key', cityKey).eq('hidden', false)).then(
      ({ data, error }) =>
        error ? [] : ((data ?? []) as Row[]).map(fromRow).filter((e) => isShown('event', e.id, eventConfidence(e))),
      () => [],
    );
    cache.set(cityKey, p);
    setTimeout(() => cache.delete(cityKey), 10 * 60 * 1000);
  }
  return p;
}

/** Several cities' events at once (a trip through three cities). */
export function useEventsFor(cityKeys: string[]): { events: CityEvent[]; loading: boolean } {
  const sig = [...new Set(cityKeys)].sort().join('|');
  const [state, setState] = useState<{ sig: string; events: CityEvent[] } | null>(null);
  useEffect(() => {
    if (!sig) return;
    let live = true;
    void Promise.all(sig.split('|').map(loadCityEvents)).then((lists) => {
      if (live) setState({ sig, events: lists.flat() });
    });
    return () => {
      live = false;
    };
  }, [sig]);
  if (!sig) return { events: [], loading: false };
  return state?.sig === sig ? { events: state.events, loading: false } : { events: [], loading: true };
}

export const useCityEvents = (cityKey: string | undefined) => useEventsFor(cityKey ? [cityKey] : []);

/** The town an event happens in, for Add to trip: its own (Del Mar, Carlsbad) or the city. */
export const eventTown = (e: CityEvent, cityName: string) => e.location ?? cityName;

/** The city key a trip plan's location belongs to (so a stay in "San Diego, CA" finds San Diego's events). */
export const eventCityOf = (location: string | undefined) => cityKeyOf(location);

/** An event's save key: its id, "<city key>|<slug>". */
export const eventSlug = (e: Pick<CityEvent, 'id'>) => e.id.slice(e.id.indexOf('|') + 1);
