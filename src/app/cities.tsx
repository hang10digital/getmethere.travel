import { useState } from 'react';

import { ExploreTabs, FilterPanel, SearchBox, Select, ShowMore, usePaging } from '@/components/explore-ui';
import { CardGrid, CityCard } from '@/components/place-card';
import { ThemedText } from '@/components/themed-text';
import { ErrorText, Screen } from '@/components/ui';
import { useCities } from '@/hooks/use-cities';
import { CITY_STYLES, filterCities, STAY_LENGTHS, stayLength, type CityFilters } from '@/lib/discover';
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
    // Countries in the chosen continent.
    country: optionsFrom(cities.filter((c) => !filters.continent || c.continent === filters.continent).map((c) => c.country)),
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

  const set = <K extends keyof CityFilters>(key: K, value: CityFilters[K]) => setFilters((f) => ({ ...f, [key]: value }));
  const activeCount = (['continent', 'country', 'style', 'stay', 'month'] as const).filter((k) => filters[k]).length;
  const opts = <T extends string>(values: readonly T[]) => values.map((v) => ({ value: v, label: v }));

  const paged = usePaging(results, JSON.stringify([filters, sort]));

  return (
    <Screen wide>
      <ExploreTabs active="cities" intro="Where travellers go and what they do there, ranked by how often it shows up in real trips." />

      <SearchBox
        value={filters.query}
        onChange={(query) => setFilters((f) => ({ ...f, query }))}
        placeholder="Search a city, country or something to do"
      />
      <FilterPanel
        open={showMore}
        onToggle={() => setShowMore(!showMore)}
        activeCount={activeCount}
        count={results.length}
        noun={['city', 'cities']}
        onClear={filtered ? () => setFilters(EMPTY) : undefined}
        sorts={SORTS}
        sort={sort}
        onSort={setSort}>
        <Select
          label="Continent"
          any="Anywhere"
          value={filters.continent}
          options={opts(options.continent)}
          onChange={(v) => setFilters((f) => ({ ...f, continent: v, country: undefined }))}
        />
        <Select label="Country" any="Any country" value={filters.country} options={opts(options.country)} onChange={(v) => set('country', v)} />
        <Select label="Good for" any="Anything" value={filters.style} options={opts(options.style)} onChange={(v) => set('style', v)} />
        <Select label="How long people stay" any="Any length" value={filters.stay} options={options.stay} onChange={(v) => set('stay', v)} />
        <Select label="When people go" any="Any month" value={filters.month} options={opts(options.month)} onChange={(v) => set('month', v)} />
      </FilterPanel>

      <ErrorText message={error} />
      {!loading && cities.length === 0 && (
        <ThemedText themeColor="textSecondary">No cities yet. They appear as travellers share trips.</ThemedText>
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
