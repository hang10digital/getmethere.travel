import { useState } from 'react';
import { View } from 'react-native';

import { ContinentRow, ExploreTabs, Group, ResultCount, SearchBox, ShowMore, Toolbar, usePaging } from '@/components/explore-ui';
import { CardGrid, CityCard } from '@/components/place-card';
import { ThemedText } from '@/components/themed-text';
import { ErrorText, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useCities } from '@/hooks/use-cities';
import { CITY_STYLES, filterCities, STAY_LENGTHS, stayLength, type CityFilters, type CityStyle } from '@/lib/discover';
import { MONTH_ORDER, optionsFrom } from '@/lib/explore';

type Sort = 'popular' | 'things' | 'az';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'popular', label: 'Most trips' },
  { value: 'things', label: 'Most to do' },
  { value: 'az', label: 'A to Z' },
];
const EMPTY: CityFilters = { query: '' };

/** Explore → Cities: places travellers go, with what they do there, how long they stay and when. */
export default function CitiesScreen() {
  const { cities, loading, error } = useCities();
  const [filters, setFilters] = useState<CityFilters>(EMPTY);
  const [sort, setSort] = useState<Sort>('popular');
  const [showMore, setShowMore] = useState(false);

  const options = {
    continent: optionsFrom(cities.map((c) => c.continent)),
    country: optionsFrom(cities.map((c) => c.country)),
    style: CITY_STYLES.filter((s) => cities.some((c) => c.styles.includes(s))),
    stay: STAY_LENGTHS.filter((l) => cities.some((c) => stayLength(c) === l.value)),
    month: MONTH_ORDER.filter((m) => cities.some((c) => c.months.includes(m))),
  };

  const things = (c: (typeof cities)[number]) => c.places.length + c.dayTrips.length;
  const filtered = !!filters.query.trim() || !!(filters.country || filters.style || filters.stay || filters.month || filters.continent);
  const results = filterCities(cities, filters)
    // Browsing hides cities with only one thing to do; searching or filtering finds any city.
    .filter(({ city }) => filtered || things(city) > 1)
    .sort((a, b) =>
      sort === 'az'
        ? a.city.name.localeCompare(b.city.name)
        : sort === 'things'
          ? things(b.city) - things(a.city)
          : b.city.trips.length - a.city.trips.length || things(b.city) - things(a.city),
    );

  const set = <K extends keyof CityFilters>(key: K, value: CityFilters[K]) =>
    setFilters((f) => ({ ...f, [key]: f[key] === value ? undefined : value }));
  const activeCount = (['country', 'style', 'stay', 'month'] as const).filter((k) => filters[k]).length;

  const paged = usePaging(results, JSON.stringify([filters, sort]));

  return (
    <Screen wide>
      <ExploreTabs active="cities" intro="Where travellers go and what they do there, ranked by how often it shows up in real trips." />

      <View style={{ gap: Spacing.three }}>
        <SearchBox
          value={filters.query}
          onChange={(query) => setFilters((f) => ({ ...f, query }))}
          placeholder="Search a city, country or something to do"
        />
        <ContinentRow values={options.continent} selected={filters.continent} onPick={(c) => setFilters((f) => ({ ...f, continent: c }))} />
        <Toolbar showMore={showMore} onToggle={() => setShowMore(!showMore)} activeCount={activeCount} sorts={SORTS} sort={sort} onSort={setSort} />
        {showMore && (
          <View style={{ gap: Spacing.three }}>
            <Group label="Country" values={options.country} selected={filters.country} onPick={(v) => set('country', v)} />
            <Group label="Good for" values={options.style} selected={filters.style} onPick={(v) => set('style', v as CityStyle)} />
            <Group
              label="How long people stay"
              values={options.stay.map((l) => l.label)}
              selected={STAY_LENGTHS.find((l) => l.value === filters.stay)?.label}
              onPick={(label) => set('stay', STAY_LENGTHS.find((l) => l.label === label)?.value)}
            />
            <Group label="When people go" values={options.month} selected={filters.month} onPick={(v) => set('month', v)} />
          </View>
        )}
      </View>

      <ErrorText message={error} />
      {!loading && cities.length === 0 && (
        <ThemedText themeColor="textSecondary">No cities yet. They appear as travellers share trips.</ThemedText>
      )}
      {cities.length > 0 && (
        <ResultCount count={results.length} noun={['city', 'cities']} onClear={filtered ? () => setFilters(EMPTY) : undefined} />
      )}
      {cities.length > 0 && results.length === 0 && (
        <ThemedText themeColor="textSecondary">No cities match yet. Try fewer filters.</ThemedText>
      )}
      <CardGrid>
        {paged.page.map(({ city, hits }) => (
          <CityCard key={city.key} city={city} note={hits.length ? `Has ${hits.slice(0, 2).map((h) => h.title).join(', ')}` : undefined} />
        ))}
      </CardGrid>
      <ShowMore shown={paged.shown} total={paged.total} noun="cities" onPress={paged.more} />
    </Screen>
  );
}
