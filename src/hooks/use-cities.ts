import { useMemo, useState } from 'react';

import { citiesWithPages, findCities, loadFamousPlaces, loadCityTrips, searchPublicTrips, type FamousPlace, type CityHit, type CitySearch, type TripSearch } from '@/lib/api';
import { buildCities, citySlug, withCatalog } from '@/lib/discover';
import { compile, type TripFacts } from '@/lib/explore';
import type { Trip } from '@/lib/types';
import { selectPublicTrips, useStore, type State } from '@/lib/store';

import { useLoad } from './use-load';

const selectAllItems = (s: State) => s.items;

function safeDecode(s: string) {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

/**
 * The public trips that go to one city (by its key or its link), and the cities worked out from them.
 * Only that city's trips are loaded, so its page costs the same however big Explore grows.
 */
export function useCityTrips(city: string | undefined) {
  const param = safeDecode(city ?? '').toLowerCase();
  const [ids, setIds] = useState<{ param: string; ids: Set<string> } | null>(null);
  const [catalog, setCatalog] = useState<{ param: string; places: FamousPlace[] } | null>(null);
  const { loading, error } = useLoad(async () => {
    if (!param) return;
    const [found, places] = await Promise.all([loadCityTrips(param), loadFamousPlaces(param)]);
    setCatalog({ param, places });
    setIds({ param, ids: new Set(found) });
  }, param);
  const all = useStore(selectPublicTrips);
  const items = useStore(selectAllItems);
  const mine = ids?.param === param ? ids.ids : null;
  const trips = useMemo(() => (mine ? all.filter((t) => mine.has(t.id)) : []), [all, mine]);
  const cities = useMemo(() => {
    const tripIds = new Set(trips.map((t) => t.id));
    const built = buildCities(trips, items.filter((i) => tripIds.has(i.tripId)));
    // Well-known places from the free catalog that travellers haven't added yet (Wikidata imports).
    const extra = catalog?.param === param ? catalog.places : [];
    if (!extra.length) return built;
    const key = extra[0].cityKey;
    const i = built.findIndex((c) => c.key === key || citySlug(c.key) === param);
    const merged = withCatalog(i >= 0 ? built[i] : undefined, i >= 0 ? built[i].key : key, extra);
    if (!merged) return built;
    return i >= 0 ? built.map((c, n) => (n === i ? merged : c)) : [...built, merged];
  }, [trips, items, catalog, param]);
  return { trips, cities, loading: loading || !mine, error };
}

/** One page after another of cities from Explore's search. `resetKey` starts again from the top. */
export function useCityList(search: CitySearch, pageSize = 24) {
  const key = JSON.stringify(search);
  const [state, setState] = useState<{ key: string; cities: CityHit[]; total: number; want: number }>({ key, cities: [], total: 0, want: pageSize });
  const want = state.key === key ? state.want : pageSize;
  const have = state.key === key ? state.cities : [];
  const { loading, error } = useLoad(async () => {
    const from = have.length;
    const res = await findCities(search, from, want - from);
    setState({ key, cities: [...have, ...res.cities], total: res.total, want });
  }, `${key}:${want}`);
  return {
    cities: have,
    total: state.key === key ? state.total : 0,
    loading,
    error,
    more: () => setState((s) => ({ ...s, key, want: want + pageSize })),
  };
}

/** Which of these city keys have a page in Explore (asked once per visit, in batches). */
export function useKnownCities(keys: string[]) {
  const key = [...new Set(keys.filter(Boolean))].sort().join('|');
  const [known, setKnown] = useState<{ key: string; set: Set<string> } | null>(null);
  useLoad(async () => {
    if (!key) return;
    const set = await citiesWithPages(key.split('|'));
    setKnown({ key, set });
  }, key);
  return known?.key === key ? known.set : EMPTY;
}
const EMPTY = new Set<string>();

/** One page after another of public trips from Explore's search, with each trip's facts. */
export function useTripSearch(search: TripSearch, pageSize = 24) {
  const key = JSON.stringify(search);
  type Got = { key: string; ids: string[]; facts: Map<string, TripFacts>; total: number; want: number; widened?: string };
  const [state, setState] = useState<Got>({ key, ids: [], facts: new Map(), total: 0, want: pageSize });
  const same = state.key === key;
  const want = same ? state.want : pageSize;
  const have = same ? state : null;
  const { loading, error } = useLoad(async () => {
    const from = have?.ids.length ?? 0;
    let s = have?.widened ? { ...search, filters: { ...search.filters, from: have.widened } } : search;
    let res = await searchPublicTrips(s, from, want - from);
    let widened = have?.widened;
    // Nothing leaves from that exact place yet: widen to its country (San Diego → United States).
    if (!from && !res.total) {
      const q = compile(search.filters);
      if (q.from && q.from.kind !== 'country' && q.from.kind !== 'continent' && q.from.country) {
        s = { ...search, filters: { ...search.filters, from: q.from.country } };
        const wider = await searchPublicTrips(s, 0, want);
        if (wider.total) [res, widened] = [wider, q.from.country];
      }
    }
    const facts = new Map(have?.facts ?? []);
    res.facts.forEach((f, id) => facts.set(id, f));
    setState({ key, ids: [...(have?.ids ?? []), ...res.trips.map((t) => t.id)], facts, total: res.total, want, widened });
  }, `${key}:${want}`);
  const all = useStore(selectAllTrips);
  const trips = useMemo(() => {
    const byId = new Map(all.map((t) => [t.id, t]));
    return (have?.ids ?? []).map((id) => byId.get(id)).filter((t): t is Trip => !!t);
  }, [all, have]);
  return {
    trips,
    facts: have?.facts ?? NO_FACTS,
    total: have?.total ?? 0,
    widened: have?.widened,
    loading,
    error,
    more: () => setState((s) => ({ ...s, key, want: want + pageSize })),
  };
}
const NO_FACTS = new Map<string, TripFacts>();
const selectAllTrips = (s: State) => s.trips;
