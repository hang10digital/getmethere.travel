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
import { MONTHS_SHORT, nextOccurrence, occurrences, rangeLabel, todayIso, type EventRun } from './event-dates';
import { supabase } from './supabase';

export * from './event-dates';

export type EventKind = 'festival' | 'parade' | 'holiday' | 'sport' | 'music' | 'arts' | 'food' | 'nature' | 'show';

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
  /** ISO country code (world events and backfilled cities). */
  country?: string;
  /** The city's display name, for events whose city has no page of its own yet. */
  cityName?: string;
  /** On the world list (Explore → Events). */
  world?: boolean;
  /** The same moment in different cities (New Year's Eve, Christmas markets, carnival...). */
  occasion?: Occasion;
};

export type Occasion = 'new-year' | 'christmas' | 'carnival' | 'pride' | 'blossom' | 'lunar-new-year' | 'day-of-the-dead';
/** Occasions, with the row title Explore → Events uses for them. */
export const OCCASIONS: { value: Occasion; label: string; title: string; icon: string }[] = [
  { value: 'new-year', label: "New Year's Eve", title: "Where to spend New Year's Eve", icon: '🎆' },
  { value: 'christmas', label: 'Christmas markets', title: 'Christmas markets and lights', icon: '🎄' },
  { value: 'carnival', label: 'Carnival', title: 'Carnival around the world', icon: '🎭' },
  { value: 'lunar-new-year', label: 'Lunar New Year', title: 'Lunar New Year', icon: '🏮' },
  { value: 'blossom', label: 'Blossom season', title: 'Blossom and flower seasons', icon: '🌸' },
  { value: 'pride', label: 'Pride', title: 'Pride around the world', icon: '🏳️‍🌈' },
  { value: 'day-of-the-dead', label: 'Day of the Dead', title: 'Day of the Dead', icon: '💀' },
];

/**
 * How big a draw an event is, for the Size filter: on the world list; worth a trip on its own (fame 3);
 * a highlight if you're in town (fame 2); nice to catch (fame 1).
 */
export type EventSize = 'world' | 'big' | 'highlight' | 'local';
export const EVENT_SIZES: { value: EventSize; label: string; hint: string }[] = [
  { value: 'world', label: 'World’s biggest', hint: 'Worth flying across the world for' },
  { value: 'big', label: 'Big in their city', hint: 'Worth planning a trip around' },
  { value: 'highlight', label: 'Local highlights', hint: 'Great if you’re in town' },
  { value: 'local', label: 'Nice to catch', hint: 'Smaller local favourites' },
];
export const eventSize = (e: Pick<CityEvent, 'world' | 'fame'>): EventSize => (e.world ? 'world' : e.fame === 3 ? 'big' : e.fame === 2 ? 'highlight' : 'local');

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

/** The icon for a card with no photo: its occasion's (🎆 New Year's Eve, 🏮 Lunar New Year), else its kind's. */
export const eventIcon = (e: Pick<CityEvent, 'kind' | 'occasion'>) => OCCASIONS.find((o) => o.value === e.occasion)?.icon ?? eventKind(e.kind).icon;

/** Whether an event runs in a month (1 to 12) in the coming year. */
export function inMonth(e: CityEvent, month: number, from = todayIso()): boolean {
  const next = occurrences(e, from).filter((o) => o.end >= from).slice(0, Math.max(1, e.runs.length) * 2);
  return next.some((o) => {
    const [s, t] = [Number(o.start.slice(5, 7)), Number(o.end.slice(5, 7))];
    // A run over New Year (Dec to Mar) covers the months that wrap round.
    return s <= t ? month >= s && month <= t : month >= s || month <= t;
  });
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
  country?: string | null;
  city_name?: string | null;
  world?: boolean | null;
  occasion?: Occasion | null;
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
  country: r.country ?? undefined,
  cityName: r.city_name ?? undefined,
  world: !!r.world,
  occasion: r.occasion ?? undefined,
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

/** Cities asked for in the same moment, fetched together (Home asked for six cities in six requests). */
let batch: Map<string, (rows: Row[] | null) => void> | null = null;
function fetchCity(cityKey: string): Promise<Row[] | null> {
  return new Promise((resolve) => {
    if (!batch) {
      const mine = (batch = new Map());
      setTimeout(() => {
        batch = null;
        const keys = [...mine.keys()];
        Promise.resolve(supabase!.from('city_events').select('*').in('city_key', keys).eq('hidden', false)).then(
          ({ data, error }) => {
            const rows = error ? null : ((data ?? []) as Row[]);
            for (const [k, done] of mine) done(rows ? rows.filter((r) => r.city_key === k) : null);
          },
          () => mine.forEach((done) => done(null)),
        );
      }, 0);
    }
    batch.set(cityKey, resolve);
  });
}

/** A city's events (empty until city-events.sql has run, or for a city with none yet). */
export function loadCityEvents(cityKey: string): Promise<CityEvent[]> {
  if (!supabase) return Promise.resolve([]);
  let p = cache.get(cityKey);
  if (!p) {
    p = fetchCity(cityKey).then((rows) => (rows ? rows.map(fromRow).filter((e) => isShown('event', e.id, eventConfidence(e))) : []));
    cache.set(cityKey, p);
    setTimeout(() => cache.delete(cityKey), 10 * 60 * 1000);
  }
  return p;
}

const shown = (rows: Row[] | null) => (rows ?? []).map(fromRow).filter((e) => isShown('event', e.id, eventConfidence(e)));

/** Loads a list once per ten minutes (world list, a country's list). */
function cached(key: string, load: () => PromiseLike<{ data: unknown; error: unknown }>): Promise<CityEvent[]> {
  if (!supabase) return Promise.resolve([]);
  let p = cache.get(key);
  if (!p) {
    p = Promise.resolve(load()).then(
      ({ data, error }) => (error ? [] : shown(data as Row[])),
      () => [],
    );
    cache.set(key, p);
    setTimeout(() => cache.delete(key), 10 * 60 * 1000);
  }
  return p;
}

/** The world list: the biggest trip-worthy events everywhere (Explore → Events). Empty until world-events.sql has run. */
export const loadWorldEvents = () => cached('~world', () => supabase!.from('city_events').select('*').eq('world', true).eq('hidden', false));

/** Every event we have in one country (ISO code), world list and city lists together. */
export const loadCountryEvents = (code: string) =>
  cached(`~country:${code}`, () => supabase!.from('city_events').select('*').eq('country', code.toUpperCase()).eq('hidden', false).limit(400));

function useList(key: string | undefined, load: () => Promise<CityEvent[]>): { events: CityEvent[]; loading: boolean } {
  const [state, setState] = useState<{ key: string; events: CityEvent[] } | null>(null);
  useEffect(() => {
    if (!key) return;
    let live = true;
    void load().then((events) => {
      if (live) setState({ key, events });
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  if (!key) return { events: [], loading: false };
  return state?.key === key ? { events: state.events, loading: false } : { events: [], loading: true };
}

/**
 * Every checked event we have, world list and every city's own, for Explore → Events with its Size filter.
 * Fine while the catalog is in the low thousands; past that, filter on the server (an RPC by month/size).
 */
export const loadAllEvents = () => cached('~all', () => supabase!.from('city_events').select('*').eq('hidden', false).limit(5000));

export const useWorldEvents = () => useList('~world', loadWorldEvents);
export const useAllEvents = () => useList('~all', loadAllEvents);
export const useCountryEvents = (code: string | undefined) => useList(code ? `~country:${code}` : undefined, () => loadCountryEvents(code!));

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
export const eventTown = (e: CityEvent, cityName?: string) => e.location ?? cityName ?? e.cityName ?? e.cityKey;

/** The city an event belongs to, as people write it ("Rio de Janeiro"). */
export const eventCityName = (e: CityEvent) => e.cityName ?? e.cityKey.replace(/\b\w/g, (c) => c.toUpperCase());

/** The city key a trip plan's location belongs to (so a stay in "San Diego, CA" finds San Diego's events). */
export const eventCityOf = (location: string | undefined) => cityKeyOf(location);

/** An event's save key: its id, "<city key>|<slug>". */
export const eventSlug = (e: Pick<CityEvent, 'id'>) => e.id.slice(e.id.indexOf('|') + 1);
