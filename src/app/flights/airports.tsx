import { useMemo, useState } from 'react';

import { FilterBar, MultiSelect, SearchBox, SearchDrop, ShowMore, usePaging } from '@/components/explore-ui';
import { FlightTabs } from '@/components/flight-tabs';
import { AirportTile } from '@/components/guide-tiles';
import { ThemedText } from '@/components/themed-text';
import { Chip, Grid, Screen } from '@/components/ui';
import { airlineLabel, airportInfo, type AirportInfo } from '@/lib/airport-guide';
import { allAirportCodes } from '@/lib/airport-codes';
import { norm } from '@/lib/geo';
import { loungesAt } from '@/lib/lounges';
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

/** How big an airport is, by passengers a year (or the size guess above when we don't know). */
type Kind = 'hub' | 'big' | 'mid' | 'regional';
const KINDS: { value: Kind; label: string; hint: string }[] = [
  { value: 'hub', label: 'Major hub', hint: '20M+ a year' },
  { value: 'big', label: 'Big airport', hint: '5–20M' },
  { value: 'mid', label: 'Mid-size', hint: '1–5M' },
  { value: 'regional', label: 'Regional', hint: 'under 1M' },
];
const kindOf = (a: AirportInfo): Kind => {
  const n = busy(a);
  return n >= 20_000_000 ? 'hub' : n >= 5_000_000 ? 'big' : n >= 1_000_000 ? 'mid' : 'regional';
};

type Row = { a: AirportInfo; text: string; kind: Kind; lounges: boolean };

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
  const [continents, setContinents] = useState<string[]>([]);
  const [countries, setCountries] = useState<string[]>([]);
  const [kinds, setKinds] = useState<Kind[]>([]);
  const [lounges, setLounges] = useState(false);
  const [guides, setGuides] = useState(false);
  const [sort, setSort] = useState<Sort>('busiest');

  const all = useMemo<Row[]>(
    () =>
      allAirportCodes()
        .map((c) => airportInfo(c))
        .filter((a): a is AirportInfo => !!a)
        .map((a) => ({
          a,
          text: norm([a.code, a.city, a.name, a.country ?? '', a.region ?? '', ...a.airlines.map(airlineLabel)].join(' ')),
          kind: kindOf(a),
          lounges: loungesAt(a.code).length > 0,
        })),
    [],
  );

  // Countries to pick from: the ones on the picked continents, with how many airports each has.
  const countryOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const { a } of all) if (a.country && (!continents.length || continents.includes(a.continent ?? ''))) counts.set(a.country, (counts.get(a.country) ?? 0) + 1);
    return [...counts].sort((x, y) => x[0].localeCompare(y[0])).map(([c, n]) => ({ value: c, label: c, hint: `${n}` }));
  }, [all, continents]);

  const q = norm(query);
  const shown = useMemo(() => {
    const words = q.split(' ').filter(Boolean);
    const list = all
      .filter(
        (r) =>
          (!continents.length || continents.includes(r.a.continent ?? '')) &&
          (!countries.length || countries.includes(r.a.country ?? '')) &&
          (!kinds.length || kinds.includes(r.kind)) &&
          (!lounges || r.lounges) &&
          (!guides || r.a.fullGuide) &&
          words.every((w) => r.text.includes(w)),
      )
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
  }, [all, q, continents, countries, kinds, lounges, guides, sort]);

  const resetKey = [q, continents.join(','), countries.join(','), kinds.join(','), lounges, guides, sort].join('|');
  const { page, more, shown: count, total } = usePaging(shown, resetKey, 48);
  const guideCount = useMemo(() => all.filter((r) => r.a.fullGuide).length, [all]);
  const filtered = !!(query || continents.length || countries.length || kinds.length || lounges || guides);
  const clear = () => {
    setQuery('');
    setContinents([]);
    setCountries([]);
    setKinds([]);
    setLounges(false);
    setGuides(false);
  };

  return (
    <Screen>
      <FlightTabs
        active="airports"
        intro={`All ${all.length.toLocaleString('en-US')} airports with passenger flights, busiest first: where each one is, its airlines, lounges and cheap flights out. ${guideCount} have a full guide.`}
      />
      <FilterBar
        search={
          <SearchDrop label="Search" value={query} onClear={() => setQuery('')}>
            {(close) => <SearchBox compact autoFocus value={query} onChange={setQuery} placeholder="Code, city, airport or airline, e.g. SAN, Tokyo" onSubmit={close} />}
          </SearchDrop>
        }
        count={total} noun={['airport', 'airports']} onClear={filtered ? clear : undefined} sorts={SORTS} sort={sort} onSort={setSort}>
        <MultiSelect
          label="Continent"
          values={continents}
          options={CONTINENTS.map((c) => ({ value: c, label: c }))}
          onChange={(v) => {
            setContinents(v);
            setCountries([]);
          }}
        />
        <MultiSelect label="Country" values={countries} options={countryOptions} onChange={setCountries} />
        <MultiSelect label="Size" values={kinds} options={KINDS} onChange={setKinds} />
        <Chip label="Has lounges" selected={lounges} onPress={() => setLounges(!lounges)} />
        <Chip label="Full guide" selected={guides} onPress={() => setGuides(!guides)} />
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
