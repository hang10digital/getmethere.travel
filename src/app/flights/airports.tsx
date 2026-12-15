import { useMemo, useState } from 'react';

import { FilterBar, FilterRow, MultiSelect, Pill, SearchBox, ShowMore, usePaging } from '@/components/explore-ui';
import { FlightTabs } from '@/components/flight-tabs';
import { AirportTile } from '@/components/guide-tiles';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { airlineLabel, airportInfo, type AirportInfo } from '@/lib/airport-guide';
import { allAirportCodes } from '@/lib/airport-rank';
import { norm } from '@/lib/geo';
import { usePageMeta } from '@/lib/page-meta';

const CONTINENTS = ['North America', 'Europe', 'Asia', 'Oceania', 'South America', 'Africa'] as const;
type Sort = 'busiest' | 'city' | 'code' | 'guides';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'busiest', label: 'Busiest first' },
  { value: 'guides', label: 'Full guides first' },
  { value: 'city', label: 'City A–Z' },
  { value: 'code', label: 'Code A–Z' },
];

/** Where an airport sits in "busiest first": its passengers a year, else a rough guess from its size. */
const busy = (a: AirportInfo) => a.passengers?.count ?? [0, 20_000, 200_000, 2_000_000][a.size] ?? 0;

type Row = { a: AirportInfo; text: string };

/**
 * Flights → Airports: every airport in the world with scheduled passenger flights (about 4,000), busiest
 * first. Search by code, city, name, country or airline; filter by continent and country; a page at a time.
 */
export default function AirportsScreen() {
  usePageMeta({
    title: 'Airports',
    description: 'Every airport with passenger flights: where it is, airlines, lounges, cheap flights out and full guides to the busiest.',
  });
  const [query, setQuery] = useState('');
  const [continent, setContinent] = useState<string | null>(null);
  const [countries, setCountries] = useState<string[]>([]);
  const [sort, setSort] = useState<Sort>('busiest');

  const all = useMemo<Row[]>(
    () =>
      allAirportCodes()
        .map((c) => airportInfo(c))
        .filter((a): a is AirportInfo => !!a)
        .map((a) => ({ a, text: norm([a.code, a.city, a.name, a.country ?? '', a.region ?? '', ...a.airlines.map(airlineLabel)].join(' ')) })),
    [],
  );

  // Countries to pick from: the ones on the picked continent, with how many airports each has.
  const countryOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const { a } of all) if (a.country && (!continent || a.continent === continent)) counts.set(a.country, (counts.get(a.country) ?? 0) + 1);
    return [...counts].sort((x, y) => x[0].localeCompare(y[0])).map(([c, n]) => ({ value: c, label: c, hint: `${n}` }));
  }, [all, continent]);

  const q = norm(query);
  const shown = useMemo(() => {
    const words = q.split(' ').filter(Boolean);
    const list = all
      .filter(({ a, text }) => (!continent || a.continent === continent) && (!countries.length || countries.includes(a.country ?? '')) && words.every((w) => text.includes(w)))
      .map((r) => r.a);
    const byBusy = (x: AirportInfo, y: AirportInfo) => busy(y) - busy(x) || x.code.localeCompare(y.code);
    list.sort(
      sort === 'city'
        ? (x, y) => x.city.localeCompare(y.city) || byBusy(x, y)
        : sort === 'code'
          ? (x, y) => x.code.localeCompare(y.code)
          : sort === 'guides'
            ? (x, y) => Number(y.fullGuide) - Number(x.fullGuide) || byBusy(x, y)
            : byBusy,
    );
    // A typed code goes first: "SAN" means San Diego, not every airport in a city with "san" in it.
    if (/^[a-z]{3}$/.test(q)) {
      const i = list.findIndex((a) => a.code.toLowerCase() === q);
      if (i > 0) list.unshift(...list.splice(i, 1));
    }
    return list;
  }, [all, q, continent, countries, sort]);

  const resetKey = [q, continent, countries.join(','), sort].join('|');
  const { page, more, shown: count, total } = usePaging(shown, resetKey, 48);
  const guides = useMemo(() => all.filter((r) => r.a.fullGuide).length, [all]);

  return (
    <Screen>
      <FlightTabs
        active="airports"
        intro={`All ${all.length.toLocaleString('en-US')} airports with passenger flights, busiest first: where each one is, its airlines, lounges and cheap flights out. ${guides} have a full guide.`}
      />
      <SearchBox value={query} onChange={setQuery} placeholder="Code, city, airport or airline, e.g. SAN, Tokyo, Delta" />
      <FilterRow>
        <Pill
          label="All"
          selected={!continent}
          onPress={() => {
            setContinent(null);
            setCountries([]);
          }}
        />
        {CONTINENTS.map((c) => (
          <Pill
            key={c}
            label={c}
            selected={continent === c}
            onPress={() => {
              setContinent(continent === c ? null : c);
              setCountries([]);
            }}
          />
        ))}
      </FilterRow>
      <FilterBar
        count={total}
        noun={['airport', 'airports']}
        onClear={
          query || continent || countries.length
            ? () => {
                setQuery('');
                setContinent(null);
                setCountries([]);
              }
            : undefined
        }
        sorts={SORTS}
        sort={sort}
        onSort={setSort}>
        <MultiSelect label="Country" values={countries} options={countryOptions} onChange={setCountries} />
      </FilterBar>
      {page.length ? (
        <Grid minWidth={240} max={4}>
          {page.map((a) => (
            <AirportTile key={a.code} a={a} />
          ))}
        </Grid>
      ) : (
        <ThemedText themeColor="textSecondary">No airports match. Try a three-letter code or a city.</ThemedText>
      )}
      <ShowMore shown={count} total={total} noun="airports" onPress={more} />
    </Screen>
  );
}
