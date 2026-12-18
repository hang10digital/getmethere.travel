/**
 * Discover → Lists and Sample days: the best lists and days from every city, filtered by the To box and
 * a page at a time, from search_lists() and search_days() (discover-lists-days.sql). Until that SQL is
 * run, lists come newest first straight from the lists table and days are worked out in the browser.
 */
import { loadPeople, loadPublicTrips, loadTripsById, localCities } from './api';
import { cityKeyOf, dayStyles, type SampleDay } from './discover';
import { compile, EMPTY_FILTERS, MONTH_ORDER } from './explore';
import { searchParams } from './explore-search-params';
import { fromIndexDay, type IndexDay } from './explore-index';
import { loadGeo } from './geo';
import { loadListsById, loadPublicListsPage, type TravelList } from './lists';
import { supabase } from './supabase';

export type LibrarySort = 'popular' | 'newest';
export type DayPace = 'easy' | 'full' | 'packed';
export const paceOf = (stops: number): DayPace => (stops <= 3 ? 'easy' : stops >= 6 ? 'packed' : 'full');

const missing = (e: { message: string } | null) => !!e && /function|schema cache|does not exist/i.test(e.message);

/** The To box as search parameters, the same way Explore → Trips reads it. */
function toParams(to: string) {
  const p = searchParams({ ...EMPTY_FILTERS, to });
  return { p_to_key: p.p_to_key, p_to_words: p.p_to_words };
}

/** Only a city typed in the To box, for the fallbacks that can't tell which country a city is in. */
function toCity(to: string): string | undefined {
  const q = compile({ ...EMPTY_FILTERS, to });
  if (!q.toText) return undefined;
  return cityKeyOf(q.to?.kind === 'city' ? q.to.name : to) ?? undefined;
}

export type ListResults = { lists: TravelList[]; saves: Map<string, number>; total: number };

/** What most of a list is: places to eat and drink, to see and do, or to stay. */
export type ListKind = 'eat' | 'see' | 'stay';
export type ListSize = 'short' | 'mid' | 'long';
/** Who made it: someone who lives in the list's city, or a visitor. */
export type ListMaker = 'local' | 'visitor';
export type ListType = 'ranked' | 'picks';
export type ListSearch = { to: string; kinds: ListKind[]; sizes: ListSize[]; makers: ListMaker[]; types: ListType[]; sort: LibrarySort };

const EAT = new Set(['food', 'restaurant', 'cafe', 'bar', 'nightlife', 'drinks']);
/** The same rule as search_lists(), for the fallback: the kind most of its places are. */
export function listKind(l: TravelList): ListKind {
  let stay = 0;
  let eat = 0;
  for (const i of l.items) {
    if (i.category === 'stay') stay++;
    else if (i.subtype && EAT.has(i.subtype)) eat++;
  }
  const see = l.items.length - stay - eat;
  return stay >= Math.max(eat, see) ? 'stay' : eat >= see ? 'eat' : 'see';
}
export const listSize = (places: number): ListSize => (places <= 5 ? 'short' : places >= 11 ? 'long' : 'mid');

const orNull = <T,>(v: T[]) => (v.length ? v : null);

export async function searchLists(search: ListSearch, offset: number, limit: number): Promise<ListResults> {
  const { to, sort } = search;
  // A typed place needs the place list (geo.ts) to read it.
  if (to.trim()) await loadGeo();
  if (supabase) {
    const { data, error } = await supabase.rpc('search_lists', {
      ...toParams(to),
      p_kinds: orNull(search.kinds),
      p_sizes: orNull(search.sizes),
      p_makers: orNull(search.makers),
      p_types: orNull(search.types),
      p_sort: sort,
      p_limit: limit,
      p_offset: offset,
    });
    if (!missing(error)) {
      if (error) throw new Error(error.message);
      const rows = (data ?? []) as { list_id: string; saves: number; total: number }[];
      const lists = await loadListsById(rows.map((r) => r.list_id));
      return { lists, saves: new Map(rows.map((r) => [r.list_id, r.saves])), total: Number(rows[0]?.total ?? offset) };
    }
  }
  // Before the SQL: newest first, filtered here (one page at a time, so Made by can't be told apart).
  const page = await loadPublicListsPage(offset, limit, toCity(to));
  const lists = page.lists.filter(
    (l) =>
      (!search.kinds.length || search.kinds.includes(listKind(l))) &&
      (!search.sizes.length || search.sizes.includes(listSize(l.items.length))) &&
      (!search.types.length || search.types.includes(l.ranked ? 'ranked' : 'picks')),
  );
  const filtered = lists.length !== page.lists.length;
  return { lists, saves: new Map(), total: filtered ? offset + lists.length : page.total };
}

export type DayResults = { days: SampleDay[]; total: number };
/** Time of day: starts before 9am, starts at noon or later, or has a stop at 8pm or later. */
export type DayTime = 'early' | 'late' | 'evening';
/** Who the day's trip was for, as its trip styles say. Romantic = couples. */
export const DAY_WHO = ['Family', 'Romantic', 'Friends', 'Solo'] as const;
export type DaySearch = {
  to: string;
  styles: string[];
  paces: DayPace[];
  months: string[];
  who: string[];
  budgets: string[];
  times: DayTime[];
  sort: LibrarySort;
};

/** The same rule as search_days(): which times of day a day's stops cover. */
export function dayTimes(times: string[]): DayTime[] {
  const t = times.filter((x) => /^\d{2}:\d{2}/.test(x)).sort();
  if (!t.length) return [];
  const out: DayTime[] = [];
  if (t[0] < '09:00') out.push('early');
  if (t[0] >= '12:00') out.push('late');
  if (t[t.length - 1] >= '20:00') out.push('evening');
  return out;
}

type DayRow = { trip_id: string; city_key: string; day_id: string; day: string; title: string; styles: string[]; items: IndexDay['items']; total: number };

export async function searchDays(search: DaySearch, offset: number, limit: number): Promise<DayResults> {
  if (search.to.trim()) await loadGeo();
  if (supabase) {
    const { data, error } = await supabase.rpc('search_days', {
      ...toParams(search.to),
      p_styles: search.styles.length ? search.styles : null,
      p_paces: search.paces.length ? search.paces : null,
      p_months: orNull(search.months),
      p_who: orNull(search.who),
      p_budgets: search.budgets.length ? search.budgets.map(Number) : null,
      p_times: orNull(search.times),
      p_sort: search.sort,
      p_limit: limit,
      p_offset: offset,
    });
    if (!missing(error)) {
      if (error) throw new Error(error.message);
      const rows = (data ?? []) as DayRow[];
      const trips = new Map((await loadTripsById([...new Set(rows.map((r) => r.trip_id))])).map((t) => [t.id, t]));
      void loadPeople([...new Set([...trips.values()].map((t) => t.ownerId))]).catch(() => undefined);
      const days = rows
        .filter((r) => trips.has(r.trip_id))
        .map((r) => fromIndexDay({ id: r.day_id, day: r.day.slice(0, 10), title: r.title, styles: r.styles, words: '', items: r.items }, r.city_key, trips.get(r.trip_id)!));
      return { days, total: Number(rows[0]?.total ?? offset) };
    }
  }
  // Before the SQL: every public trip's days, worked out here.
  await loadPublicTrips();
  const city = toCity(search.to);
  const q = compile({ ...EMPTY_FILTERS, to: search.to });
  let all = localCities()
    .filter((c) => !q.toText || c.key === city || (q.to && [c.country, c.continent].some((v) => v && v === q.to!.name)))
    .flatMap((c) => c.days);
  if (search.styles.length) all = all.filter((d) => dayStyles(d.items).some((s) => search.styles.includes(s)));
  if (search.paces.length) all = all.filter((d) => search.paces.includes(paceOf(d.items.length)));
  if (search.months.length) all = all.filter((d) => search.months.includes(MONTH_ORDER[Number(d.day.slice(5, 7)) - 1]));
  if (search.times.length) all = all.filter((d) => dayTimes(d.items.map((i) => i.time ?? '')).some((t) => search.times.includes(t)));
  // Who and Budget need each trip's facts, which only the search index has: none fit before the SQL.
  if (search.who.length || search.budgets.length) all = [];
  all.sort((a, b) =>
    search.sort === 'newest'
      ? b.trip.createdAt.localeCompare(a.trip.createdAt) || a.day.localeCompare(b.day)
      : b.trip.likes + 3 * b.trip.copies - (a.trip.likes + 3 * a.trip.copies) || b.items.length - a.items.length,
  );
  return { days: all.slice(offset, offset + limit), total: all.length };
}
