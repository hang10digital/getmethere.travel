import { useState } from 'react';

import { useLoad } from '@/hooks/use-load';
import { exploreFilterOptions, findCities } from '@/lib/api';

import { SearchDrop } from './explore-ui';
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
export function WhereField({ value, onChange, accessory }: { value: string; onChange: (v: string) => void; /** Beside it: the ✨ Ask AI switch. */ accessory?: React.ReactNode }) {
  const [known, setKnown] = useState<Set<string>>(new Set());
  const [cityNames, setCityNames] = useState<string[]>([]);
  useLoad(async () => {
    const [o, c] = await Promise.all([exploreFilterOptions(), findCities({}, 0, 300)]);
    setKnown(o.placeKeys);
    setCityNames(c.cities.map((x) => x.name));
  }, 'options');
  // A chip on the filter line (FilterBar's `search`), not a full-width bar.
  return (
    <>
      <SearchDrop label="Where" value={value} onClear={() => onChange('')}>
        {(close) => (
          <PlaceField
            label="Where"
            value={value}
            onChange={onChange}
            placeholder="City, country or continent"
            continents
            known={known}
            extra={cityNames}
            autoFocus
            inlineHints
            onPick={close}
            onSubmit={close}
          />
        )}
      </SearchDrop>
      {accessory}
    </>
  );
}
