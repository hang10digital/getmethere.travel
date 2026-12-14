import { useState } from 'react';

import { ExploreTabs, FilterBar, MultiSelect, SearchBox, ShowMore } from '@/components/explore-ui';
import { CardGrid, CityCard } from '@/components/place-card';
import { ThemedText } from '@/components/themed-text';
import { ErrorText, Screen } from '@/components/ui';
import { useCityList } from '@/hooks/use-cities';
import { useDebounced } from '@/hooks/use-debounced';
import { useLoad } from '@/hooks/use-load';
import { cityOptions } from '@/lib/api';
import { CITY_STYLES, STAY_LENGTHS, type CityFilters } from '@/lib/discover';
import { MONTH_ORDER, optionsFrom } from '@/lib/explore';
import { usePageMeta } from '@/lib/page-meta';

type Sort = 'popular' | 'things' | 'az';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'popular', label: 'Most trips' },
  { value: 'things', label: 'Most to do' },
  { value: 'az', label: 'A to Z' },
];
const EMPTY: CityFilters = { query: '', continent: [], country: [], style: [], stay: [], month: [] };

/** Explore → Cities: places travellers go, with what they do there, how long they stay and when. */
export default function CitiesScreen() {
  usePageMeta({ title: 'City travel guides', description: 'Travel guides for cities around the world: things to do, where to eat and stay, neighbourhoods, sample days and real trips from travellers.' });
  const [filters, setFilters] = useState<CityFilters>(EMPTY);
  const [sort, setSort] = useState<Sort>('popular');
  const [places, setPlaces] = useState<{ continent: string; country: string }[]>([]);
  useLoad(async () => setPlaces(await cityOptions()), 'options');

  const activeCount = (['continent', 'country', 'style', 'stay', 'month'] as const).filter((k) => filters[k].length).length;
  const filtered = !!filters.query.trim() || activeCount > 0;
  // Browsing hides cities with only one thing to do; searching or filtering finds any city.
  const searched = useDebounced(filters);
  const list = useCityList({ ...searched, query: searched.query.trim(), sort, minThings: filtered ? 0 : 2 });

  const options = {
    continent: optionsFrom(places.map((p) => p.continent)),
    // Countries in the chosen continent.
    country: optionsFrom(places.filter((p) => !filters.continent.length || filters.continent.includes(p.continent)).map((p) => p.country)),
  };

  const set = <K extends keyof CityFilters>(key: K, value: CityFilters[K]) => setFilters((f) => ({ ...f, [key]: value }));
  const opts = <T extends string>(values: readonly T[]) => values.map((v) => ({ value: v, label: v }));

  return (
    <Screen>
      <ExploreTabs active="cities" intro="Where travellers go and what they do there, ranked by how often it shows up in real trips." />

      <SearchBox
        value={filters.query}
        onChange={(query) => setFilters((f) => ({ ...f, query }))}
        placeholder="Search a city, country or something to do"
      />
      <FilterBar
        count={list.total}
        noun={['city', 'cities']}
        onClear={filtered ? () => setFilters(EMPTY) : undefined}
        sorts={SORTS}
        sort={sort}
        onSort={setSort}>
        <MultiSelect label="Continent" values={filters.continent} options={opts(options.continent)} onChange={(v) => set('continent', v)} />
        <MultiSelect label="Country" values={filters.country} options={opts(options.country)} onChange={(v) => set('country', v)} />
        <MultiSelect label="Good for" values={filters.style} options={opts(CITY_STYLES)} onChange={(v) => set('style', v)} />
        <MultiSelect label="Stay" values={filters.stay} options={STAY_LENGTHS} onChange={(v) => set('stay', v)} />
        <MultiSelect label="Month" values={filters.month} options={opts(MONTH_ORDER)} onChange={(v) => set('month', v)} />
      </FilterBar>

      <ErrorText message={list.error} />
      {!list.loading && !filtered && list.total === 0 && (
        <ThemedText themeColor="textSecondary">No cities yet. They appear as travellers share trips.</ThemedText>
      )}
      {!list.loading && filtered && list.total === 0 && (
        <ThemedText themeColor="textSecondary">No cities match yet. Try fewer filters.</ThemedText>
      )}
      <CardGrid>
        {list.cities.map((city) => (
          <CityCard key={city.key} city={city} note={city.hits.length ? `Has ${city.hits.slice(0, 2).join(', ')}` : undefined} />
        ))}
      </CardGrid>
      <ShowMore shown={list.cities.length} total={list.total} noun="cities" onPress={list.more} />
    </Screen>
  );
}
