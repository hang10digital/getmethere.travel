/**
 * Discover → Lists and Sample days: the best lists and days from every city, filtered by the To box and
 * a page at a time, from search_lists() and search_days() (discover-lists-days.sql). Until that SQL is
 * run, lists come newest first straight from the lists table and days are worked out in the browser.
 */
import { loadPeople, loadPublicTrips, loadTripsById, localCities } from './api';
import { cityKeyOf, dayStyles, type SampleDay } from './discover';
import { compile, EMPTY_FILTERS } from './explore';
import { searchParams } from './explore-search-params';
import { fromIndexDay, type IndexDay } from './explore-index';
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

export async function searchLists(to: string, sort: LibrarySort, offset: number, limit: number): Promise<ListResults> {
  if (supabase) {
    const { data, error } = await supabase.rpc('search_lists', { ...toParams(to), p_sort: sort, p_limit: limit, p_offset: offset });
    if (!missing(error)) {
      if (error) throw new Error(error.message);
      const rows = (data ?? []) as { list_id: string; saves: number; total: number }[];
      const lists = await loadListsById(rows.map((r) => r.list_id));
      return { lists, saves: new Map(rows.map((r) => [r.list_id, r.saves])), total: Number(rows[0]?.total ?? offset) };
    }
  }
  const page = await loadPublicListsPage(offset, limit, toCity(to));
  return { lists: page.lists, saves: new Map(), total: page.total };
}

export type DayResults = { days: SampleDay[]; total: number };
export type DaySearch = { to: string; styles: string[]; paces: DayPace[]; sort: LibrarySort };

type DayRow = { trip_id: string; city_key: string; day_id: string; day: string; title: string; styles: string[]; items: IndexDay['items']; total: number };

export async function searchDays(search: DaySearch, offset: number, limit: number): Promise<DayResults> {
  if (supabase) {
    const { data, error } = await supabase.rpc('search_days', {
      ...toParams(search.to),
      p_styles: search.styles.length ? search.styles : null,
      p_paces: search.paces.length ? search.paces : null,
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
  all.sort((a, b) =>
    search.sort === 'newest'
      ? b.trip.createdAt.localeCompare(a.trip.createdAt) || a.day.localeCompare(b.day)
      : b.trip.likes + 3 * b.trip.copies - (a.trip.likes + 3 * a.trip.copies) || b.items.length - a.items.length,
  );
  return { days: all.slice(offset, offset + limit), total: all.length };
}
