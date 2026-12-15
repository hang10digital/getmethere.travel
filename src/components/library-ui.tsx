import { useState } from 'react';
import { View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { exploreFilterOptions, findCities } from '@/lib/api';

import { PlaceField } from './place-field';

/**
 * Discover → Lists and Sample days: one page of results at a time, kept while "Show more" adds the next.
 * `key` is the search; a new one starts again from the first page.
 */
export function usePagedSearch<T>(key: string, fetch: (offset: number, limit: number) => Promise<{ rows: T[]; total: number }>, pageSize = 24) {
  type Got = { key: string; rows: T[]; total: number; want: number };
  const [state, setState] = useState<Got>({ key, rows: [], total: 0, want: pageSize });
  const same = state.key === key;
  const want = same ? state.want : pageSize;
  const have = same ? state.rows : [];
  const { loading, error } = useLoad(async () => {
    const res = await fetch(have.length, want - have.length);
    setState({ key, rows: [...have, ...res.rows], total: res.total, want });
  }, `${key}:${want}`);
  return {
    rows: have,
    total: same ? state.total : 0,
    loading,
    error,
    more: () => setState((s) => ({ ...s, key, want: want + pageSize })),
  };
}

/** The To box as on Discover → Trips: a city, country, continent or any words. */
export function WhereField({ value, onChange, accessory }: { value: string; onChange: (v: string) => void; /** Beside the box: the ✨ Ask AI switch. */ accessory?: React.ReactNode }) {
  const [known, setKnown] = useState<Set<string>>(new Set());
  const [cityNames, setCityNames] = useState<string[]>([]);
  useLoad(async () => {
    const [o, c] = await Promise.all([exploreFilterOptions(), findCities({}, 0, 300)]);
    setKnown(o.placeKeys);
    setCityNames(c.cities.map((x) => x.name));
  }, 'options');
  return (
    <View style={{ zIndex: 10, flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
      <PlaceField label="Where" value={value} onChange={onChange} placeholder="City, country, continent or anything" continents known={known} extra={cityNames} />
      {accessory ? <View style={{ justifyContent: 'center' }}>{accessory}</View> : null}
    </View>
  );
}
