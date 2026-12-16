import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { CitySection } from '@/components/city-ui';
import { SearchBox, SearchDrop } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { Chip, ErrorText, Grid, Row, Screen } from '@/components/ui';
import { WorldTabs } from '@/components/world-tabs';
import { Spacing } from '@/constants/theme';
import { CountryTile } from '@/components/country-tile';
import { COUNTRIES } from '@/lib/countries';
import { useCountries, type CountryEntry } from '@/lib/country-pages';
import { usePageMeta } from '@/lib/page-meta';
import type { Continent } from '@/lib/places';

const CONTINENTS: Continent[] = ['Europe', 'Asia', 'North America', 'South America', 'Africa', 'Oceania'];

/**
 * Discover → World → Countries: every country travellers go to, most travelled first, by continent, with
 * search. Each opens its country page. Countries with no cities yet are found by search only.
 */
export default function CountriesScreen() {
  usePageMeta({ title: 'Country travel guides', description: 'Travel guides for every country: when to go, the cities to visit, entry rules for your passport, money, language and plugs.' });
  const { countries, loading, error } = useCountries();
  const [query, setQuery] = useState('');
  const [continent, setContinent] = useState<Continent | null>(null);
  const q = query.trim().toLowerCase();

  // Searching finds any country, even ones without city guides yet.
  const shown = useMemo(() => {
    const has = new Set(countries.map((c) => c.code));
    const extra: CountryEntry[] = q
      ? COUNTRIES.filter((c) => !has.has(c.code) && c.code !== 'AQ').map((c) => ({ code: c.code, name: c.name, continent: c.continent, indexName: c.name, cities: [], trips: 0, monthCounts: [] }))
      : [];
    return [...countries, ...extra].filter((c) => (!q || c.name.toLowerCase().includes(q)) && (!continent || c.continent === continent));
  }, [countries, q, continent]);

  const groups = continent || q ? [{ title: continent ?? 'Countries', list: shown }] : CONTINENTS.map((ct) => ({ title: ct, list: shown.filter((c) => c.continent === ct) })).filter((g) => g.list.length);

  return (
    <Screen>
      <WorldTabs active="countries" intro="Every country travellers go to: when to go, its cities, and what you need before you go." />
      <View style={{ gap: Spacing.three }}>
        <Row>
          <SearchDrop label="Search" value={query} onClear={() => setQuery('')}>
            {(close) => <SearchBox compact autoFocus value={query} onChange={setQuery} placeholder="Search a country" onSubmit={close} />}
          </SearchDrop>
          <Chip label="Everywhere" selected={!continent} onPress={() => setContinent(null)} />
          {CONTINENTS.map((c) => (
            <Chip key={c} label={c} selected={continent === c} onPress={() => setContinent(continent === c ? null : c)} />
          ))}
        </Row>
      </View>
      {error ? <ErrorText message={error} /> : null}
      {loading ? <ThemedText themeColor="textSecondary">Loading countries…</ThemedText> : null}
      {!loading && !shown.length ? <ThemedText themeColor="textSecondary">No country matches “{query}”.</ThemedText> : null}
      {groups.map((g) => (
        <CitySection key={g.title} title={g.title}>
          <Grid minWidth={240} max={4} rowGap={Spacing.three}>
            {g.list.map((c) => (
              <CountryTile key={c.code} country={c} />
            ))}
          </Grid>
        </CitySection>
      ))}
    </Screen>
  );
}
