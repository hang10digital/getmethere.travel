import { useMemo, useState } from 'react';

import { FilterBar, MultiSelect, SearchBox, SearchDrop } from '@/components/explore-ui';
import { FlightTabs } from '@/components/flight-tabs';
import { AirlineTile } from '@/components/guide-tiles';
import { ThemedText } from '@/components/themed-text';
import { Chip, Grid, Screen } from '@/components/ui';
import { airlineInfo, airlineListCodes, type AirlineInfo } from '@/lib/airline-guide';
import { airlineFull } from '@/lib/airline-guide-full';
import { airlineLight } from '@/lib/airline-guide-light';
import { norm } from '@/lib/geo';
import { usePageMeta } from '@/lib/page-meta';
import { ALLIANCE_NAMES, type Alliance } from '@/lib/wallet';

type Group = Alliance | 'none';
const GROUPS: { value: Group; label: string }[] = [
  { value: 'star', label: ALLIANCE_NAMES.star },
  { value: 'oneworld', label: ALLIANCE_NAMES.oneworld },
  { value: 'skyteam', label: ALLIANCE_NAMES.skyteam },
  { value: 'none', label: 'No alliance' },
];

/** Where an airline is from, the way travellers group them ("European airlines", "Gulf airlines"). */
const REGIONS = ['North America', 'Latin America', 'Europe', 'Middle East', 'Africa', 'Asia', 'Oceania'] as const;
type Region = (typeof REGIONS)[number];
const REGION_OF: Record<string, Region> = {
  'United States': 'North America',
  Canada: 'North America',
  Mexico: 'Latin America',
  Panama: 'Latin America',
  Colombia: 'Latin America',
  Chile: 'Latin America',
  Brazil: 'Latin America',
  Argentina: 'Latin America',
  Bolivia: 'Latin America',
  'Dominican Republic': 'Latin America',
  'Trinidad and Tobago': 'Latin America',
  'Cayman Islands': 'Latin America',
  Bahamas: 'Latin America',
  'United Kingdom': 'Europe',
  Ireland: 'Europe',
  France: 'Europe',
  Germany: 'Europe',
  Netherlands: 'Europe',
  Spain: 'Europe',
  Portugal: 'Europe',
  Italy: 'Europe',
  Switzerland: 'Europe',
  Austria: 'Europe',
  Hungary: 'Europe',
  Finland: 'Europe',
  Norway: 'Europe',
  Scandinavia: 'Europe',
  Iceland: 'Europe',
  Türkiye: 'Europe',
  Belgium: 'Europe',
  Croatia: 'Europe',
  Greece: 'Europe',
  Poland: 'Europe',
  Romania: 'Europe',
  Latvia: 'Europe',
  Serbia: 'Europe',
  Luxembourg: 'Europe',
  Malta: 'Europe',
  Kuwait: 'Middle East',
  Bahrain: 'Middle East',
  Oman: 'Middle East',
  Jordan: 'Middle East',
  Lebanon: 'Middle East',
  Israel: 'Middle East',
  Kazakhstan: 'Asia',
  Uzbekistan: 'Asia',
  Azerbaijan: 'Asia',
  Rwanda: 'Africa',
  Angola: 'Africa',
  Tanzania: 'Africa',
  Mauritius: 'Africa',
  Seychelles: 'Africa',
  Algeria: 'Africa',
  Tunisia: 'Africa',
  Nigeria: 'Africa',
  Uganda: 'Africa',
  "Côte d'Ivoire": 'Africa',
  Macau: 'Asia',
  'Sri Lanka': 'Asia',
  Bangladesh: 'Asia',
  Pakistan: 'Asia',
  Bhutan: 'Asia',
  Mongolia: 'Asia',
  Brunei: 'Asia',
  Fiji: 'Oceania',
  'Papua New Guinea': 'Oceania',
  'French Polynesia': 'Oceania',
  'New Caledonia': 'Oceania',
  'United Arab Emirates': 'Middle East',
  Qatar: 'Middle East',
  'Saudi Arabia': 'Middle East',
  Ethiopia: 'Africa',
  'South Africa': 'Africa',
  Morocco: 'Africa',
  Kenya: 'Africa',
  Egypt: 'Africa',
  China: 'Asia',
  'Hong Kong': 'Asia',
  Taiwan: 'Asia',
  Japan: 'Asia',
  'South Korea': 'Asia',
  Singapore: 'Asia',
  Malaysia: 'Asia',
  Thailand: 'Asia',
  India: 'Asia',
  Philippines: 'Asia',
  Vietnam: 'Asia',
  Indonesia: 'Asia',
  Australia: 'Oceania',
  'New Zealand': 'Oceania',
};

/** Full-service or low-cost: the light guide says for most; the full guides' low-cost airlines are listed here. */
type Kind = 'full' | 'low';
const LOW_COST_FULL_GUIDES = new Set(['WN', 'B6']);
const kindOf = (a: AirlineInfo): Kind => (LOW_COST_FULL_GUIDES.has(a.code) ? 'low' : (a.kind ?? airlineLight(a.code)?.kind ?? 'full'));
const KINDS: { value: Kind; label: string }[] = [
  { value: 'full', label: 'Full-service' },
  { value: 'low', label: 'Low-cost' },
];

type Sort = 'flown' | 'name' | 'alliance';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'flown', label: 'Most flown' },
  { value: 'name', label: 'A–Z' },
  { value: 'alliance', label: 'Alliance' },
];
const ALLIANCE_ORDER: Group[] = ['star', 'oneworld', 'skyteam', 'none'];

type Row = { a: AirlineInfo; rank: number; region?: Region; kind: Kind; full: boolean; text: string };

/** Explore → Flights → Airlines: every airline with a page (guides, then the basic list), with one row of filters (region, country, alliance, type). */
export default function AirlinesScreen() {
  usePageMeta({ title: 'Airlines', description: 'The world’s major airlines: alliances, hubs, cabins, bags, lounges, loyalty programs and how to fly them on points.' });
  const [query, setQuery] = useState('');
  const [regions, setRegions] = useState<Region[]>([]);
  const [countries, setCountries] = useState<string[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [kinds, setKinds] = useState<Kind[]>([]);
  const [fullOnly, setFullOnly] = useState(false);
  const [sort, setSort] = useState<Sort>('flown');

  const all = useMemo<Row[]>(
    () =>
      airlineListCodes().map((c, rank) => {
        const a = airlineInfo(c)!;
        return {
          a,
          rank,
          region: a.country ? REGION_OF[a.country] : undefined,
          kind: kindOf(a),
          full: !!airlineFull(a.code),
          text: norm([a.code, a.icao ?? '', a.name, a.country ?? '', a.loyalty ?? '', ...a.hubs].join(' ')),
        };
      }),
    [],
  );

  const regionOptions = REGIONS.filter((r) => all.some((x) => x.region === r)).map((r) => ({ value: r, label: r, hint: `${all.filter((x) => x.region === r).length}` }));
  const countryOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of all) if (r.a.country && (!regions.length || (r.region && regions.includes(r.region)))) counts.set(r.a.country, (counts.get(r.a.country) ?? 0) + 1);
    return [...counts].sort((x, y) => x[0].localeCompare(y[0])).map(([c, n]) => ({ value: c, label: c, hint: `${n}` }));
  }, [all, regions]);

  const q = norm(query);
  const shown = useMemo(() => {
    const words = q.split(' ').filter(Boolean);
    const list = all.filter(
      (r) =>
        (!regions.length || (r.region && regions.includes(r.region))) &&
        (!countries.length || countries.includes(r.a.country ?? '')) &&
        (!groups.length || groups.includes(r.a.alliance ?? 'none')) &&
        (!kinds.length || kinds.includes(r.kind)) &&
        (!fullOnly || r.full) &&
        words.every((w) => r.text.includes(w)),
    );
    list.sort(
      sort === 'name'
        ? (x, y) => x.a.name.localeCompare(y.a.name)
        : sort === 'alliance'
          ? (x, y) => ALLIANCE_ORDER.indexOf(x.a.alliance ?? 'none') - ALLIANCE_ORDER.indexOf(y.a.alliance ?? 'none') || x.rank - y.rank
          : (x, y) => x.rank - y.rank,
    );
    const out = list.map((r) => r.a);
    // A typed code goes first, and one outside the guide still has a page when we know the airline.
    if (/^[a-z0-9]{2}$/.test(q)) {
      const i = out.findIndex((a) => a.code.toLowerCase() === q);
      if (i > 0) out.unshift(...out.splice(i, 1));
      const typed = i < 0 ? airlineInfo(q) : null;
      if (typed) out.unshift(typed);
    }
    return out;
  }, [all, q, regions, countries, groups, kinds, fullOnly, sort]);

  const filtered = !!(query || regions.length || countries.length || groups.length || kinds.length || fullOnly);
  const clear = () => {
    setQuery('');
    setRegions([]);
    setCountries([]);
    setGroups([]);
    setKinds([]);
    setFullOnly(false);
  };

  return (
    <Screen>
      <FlightTabs active="airlines" intro="The airlines travellers fly most: their hubs, loyalty programs, lounges and cheap fares." />
      <FilterBar
        search={
          <SearchDrop label="Search" value={query} onClear={() => setQuery('')}>
            {(close) => <SearchBox compact autoFocus value={query} onChange={setQuery} placeholder="Airline, code, country or hub, e.g. Qantas, UA, LHR" onSubmit={close} />}
          </SearchDrop>
        }
        count={shown.length} noun={['airline', 'airlines']} onClear={filtered ? clear : undefined} sorts={SORTS} sort={sort} onSort={setSort}>
        <MultiSelect
          label="Region"
          values={regions}
          options={regionOptions}
          onChange={(v) => {
            setRegions(v);
            setCountries([]);
          }}
        />
        <MultiSelect label="Country" values={countries} options={countryOptions} onChange={setCountries} />
        <MultiSelect label="Alliance" values={groups} options={GROUPS} onChange={setGroups} />
        <MultiSelect label="Type" values={kinds} options={KINDS} onChange={setKinds} />
        <Chip label="Full guide" selected={fullOnly} onPress={() => setFullOnly(!fullOnly)} />
      </FilterBar>
      {shown.length ? (
        <Grid minWidth={240} max={4}>
          {shown.map((a) => (
            <AirlineTile key={a.code} a={a} />
          ))}
        </Grid>
      ) : (
        <ThemedText themeColor="textSecondary">No airlines match. Try a two-letter code.</ThemedText>
      )}
    </Screen>
  );
}
