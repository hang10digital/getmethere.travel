import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { AiAnswer, AiPicksHead, AiSearchBar, useAiSearch } from '@/components/ai-search';
import { WorldTabs } from '@/components/world-tabs';
import { FilterBar, MultiSelect, SearchBox, SearchDrop, ShowMore } from '@/components/explore-ui';
import { CardGrid, CityCard } from '@/components/place-card';
import { ThemedText } from '@/components/themed-text';
import { ErrorText, Screen } from '@/components/ui';
import { useCityList } from '@/hooks/use-cities';
import { useDebounced } from '@/hooks/use-debounced';
import { useLoad } from '@/hooks/use-load';
import { cityOptions, findCities, type CityHit } from '@/lib/api';
import { CITY_STYLES, STAY_LENGTHS, type CityFilters, type CityStyle, type StayLength } from '@/lib/discover';
import { AI_JUDGE_MAX, type AiField } from '@/lib/discover-ai';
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
  // ?country=Japan (from a country page's "View all") starts filtered to that country.
  const params = useLocalSearchParams<{ country?: string }>();
  const [filters, setFilters] = useState<CityFilters>(() => (params.country ? { ...EMPTY, country: [params.country] } : EMPTY));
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

  // ✨ AI search: the question becomes these same filters, plus a few top cities by name.
  const aiFields: AiField[] = [
    {
      key: 'query',
      label: 'Search',
      kind: 'text',
      hint: 'Words matched against city names, countries and the things travellers do there (surf, wine, tacos, temples). One word is best; leave empty when other filters say it',
      get: () => filters.query,
      set: (v) => set('query', v),
    },
    { key: 'continent', label: 'Continent', kind: 'multi', options: opts(options.continent), get: () => filters.continent, set: (v) => set('continent', v) },
    { key: 'country', label: 'Country', kind: 'multi', options: opts(options.country), get: () => filters.country, set: (v) => set('country', v) },
    { key: 'style', label: 'Good for', kind: 'multi', options: opts(CITY_STYLES), get: () => filters.style, set: (v) => set('style', v as CityStyle[]) },
    { key: 'stay', label: 'Stay', kind: 'multi', options: STAY_LENGTHS, hint: 'How long travellers usually stay', get: () => filters.stay, set: (v) => set('stay', v as StayLength[]) },
    { key: 'month', label: 'Month', kind: 'multi', options: opts(MONTH_ORDER), hint: 'Months travellers go', get: () => filters.month, set: (v) => set('month', v) },
  ];
  const ai = useAiSearch<Sort, CityHit>({
    page: 'cities',
    fields: aiFields,
    sorts: SORTS,
    sort,
    setSort,
    judge: {
      noun: 'cities',
      load: async (v, s) => {
        const arr = (k: string) => (Array.isArray(v[k]) ? (v[k] as string[]) : []);
        const q = typeof v.query === 'string' ? v.query.trim() : '';
        const res = await findCities(
          { query: q, continent: arr('continent'), country: arr('country'), style: arr('style'), stay: arr('stay'), month: arr('month'), sort: s as Sort, minThings: 0 },
          0,
          AI_JUDGE_MAX,
        );
        return res.cities;
      },
      id: (c) => c.key,
      label: (c) =>
        [`${c.name}${c.country ? `, ${c.country}` : ''}`, c.styles?.length ? `good for ${c.styles.join(', ')}` : '', c.hits.length ? `has ${c.hits.slice(0, 4).join(', ')}` : '']
          .filter(Boolean)
          .join(' · '),
    },
  });
  // While the AI's answer is showing, only the cities that really fit, best picks first.
  const fit = ai.matchedItems;

  return (
    <Screen>
      <WorldTabs active="cities" intro="Where travellers go and what they do there, ranked by how often it shows up in real trips." />

      <FilterBar
        search={
          <AiSearchBar
            ai={ai}
            placeholder="Ask: best cities to surf in August"
            ideas={['Best cities to surf in August', 'Warm cities in February', 'Food cities in Europe for a long weekend']}
            renderOff={(toggle) => (
              <>
                <SearchDrop label="Search" value={filters.query} onClear={() => setFilters((f) => ({ ...f, query: '' }))}>
                  {(close) => (
                    <SearchBox
                      compact
                      autoFocus
                      value={filters.query}
                      onChange={(query) => setFilters((f) => ({ ...f, query }))}
                      placeholder="A city, country or something to do"
                      onSubmit={close}
                    />
                  )}
                </SearchDrop>
                {toggle}
              </>
            )}
          />
        }
        count={fit ? fit.length : list.total}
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

      <AiAnswer ai={ai} />
      {fit ? (
        <>
          <AiPicksHead ai={ai} noun="cities" />
          <CardGrid>
            {fit.map((city) => (
              <CityCard key={city.key} city={city} note={ai.whyOf(city.key) ? `✨ ${ai.whyOf(city.key)}` : city.hits.length ? `Has ${city.hits.slice(0, 2).join(', ')}` : undefined} />
            ))}
          </CardGrid>
          {!fit.length ? <ThemedText themeColor="textSecondary">Nothing here fits that question. Try asking it another way.</ThemedText> : null}
        </>
      ) : (
        <>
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
        </>
      )}
    </Screen>
  );
}
