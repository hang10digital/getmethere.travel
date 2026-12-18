import { Link, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';

import { QuietLinks } from '@/components/brand-ui';
import { SampleNote } from '@/components/deal-card';
import { airlineHref, airlineInfo, hasAirlinePage } from '@/lib/airline-guide';
import { FlightDealCard, FlightDealRow, tripNights } from '@/components/flight-deal-card';
import { AiAnswer, AiPicksHead, AiSearchBar, PickWhy, useAiSearch } from '@/components/ai-search';
import { FilterBar, MultiSelect, SearchDrop } from '@/components/explore-ui';
import { CreateAlertButton } from '@/components/fare-alerts';
import { FlightTabs } from '@/components/flight-tabs';
import { CardGrid } from '@/components/place-card';
import { PlaceField } from '@/components/place-field';
import { ThemedText } from '@/components/themed-text';
import { Screen, Segmented } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { fromNearHome, isDream, monthOf, percentOff, SAMPLE_FLIGHT_DEALS, type FlightDeal } from '@/lib/deals';
import { dealGoesTo, dealLeavesFrom, flightQuery, widerFrom } from '@/lib/flight-query';
import type { AiField } from '@/lib/discover-ai';
import { MONTH_ORDER } from '@/lib/explore';
import { EMPTY_ALERT } from '@/lib/fare-alerts';
import { originCode, useLiveFares } from '@/lib/fares';
import { useFromField, useHomeFrom } from '@/lib/flight-home';
import { resolvePlace } from '@/lib/geo';
import { selectCurrentUser, useStore } from '@/lib/store';
import { usePageMeta } from '@/lib/page-meta';
import '@/lib/geo-now';

const VIEW_KEY = 'flight-deals-view';
/** Cards or List for the deals, remembered on this device. */
function useDealsView() {
  const [view, setView] = useState<'cards' | 'list'>(() =>
    Platform.OS === 'web' && typeof localStorage !== 'undefined' && localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'cards',
  );
  const choose = (v: 'cards' | 'list') => {
    setView(v);
    if (Platform.OS === 'web' && typeof localStorage !== 'undefined') localStorage.setItem(VIEW_KEY, v);
  };
  return [view, choose] as const;
}

type Sort = 'cheapest' | 'drop' | 'soonest';
const SAMPLE_SORTS: { value: Sort; label: string }[] = [
  { value: 'drop', label: 'Best deal' },
  { value: 'cheapest', label: 'Cheapest' },
];
/** Real fares have no "usual" price, so no best deal: cheapest or soonest. */
const LIVE_SORTS: { value: Sort; label: string }[] = [
  { value: 'cheapest', label: 'Cheapest' },
  { value: 'soonest', label: 'Soonest' },
];
type StopsPick = 'nonstop' | 'one' | 'more';
const stopsOf = (d: FlightDeal): StopsPick => (d.stops === 0 ? 'nonstop' : d.stops === 1 ? 'one' : 'more');
const STOP_OPTIONS: { value: StopsPick; label: string }[] = [
  { value: 'nonstop', label: 'Nonstop' },
  { value: 'one', label: '1 stop' },
  { value: 'more', label: '2+ stops' },
];
const CABINS: FlightDeal['cabin'][] = ['Economy', 'Premium economy', 'Business'];
/** Round-trip price bands. */
const PRICE_BANDS = [
  { min: 0, max: 300, label: 'Under $300' },
  { min: 300, max: 600, label: '$300 to $600' },
  { min: 600, max: 1000, label: '$600 to $1,000' },
  { min: 1000, max: Infinity, label: '$1,000+' },
];
/** How long the trip is, from the fare's dates. Only lengths some fare has are offered. */
const LENGTHS = [
  { value: 'weekend', label: 'Weekend', hint: 'Up to 3 nights', test: (n: number | null) => n !== null && n <= 3 },
  { value: 'week', label: 'About a week', hint: '4 to 8 nights', test: (n: number | null) => n !== null && n >= 4 && n <= 8 },
  { value: 'long', label: 'Longer', hint: '9+ nights', test: (n: number | null) => n !== null && n >= 9 },
  { value: 'oneway', label: 'One way', hint: '', test: (n: number | null) => n === null },
];
const continentOf = (d: FlightDeal) => resolvePlace(d.to)?.continent ?? '';

/**
 * Explore → Flights → Deals (the default tab, since cash fares earn a commission): cheap fares. Real ones come from Travelpayouts, from the airport or city in From,
 * which starts on the traveller's home airport, else the airport nearest them. To filters them: airport codes,
 * cities, countries and continents. Until the server has a Travelpayouts token, sample deals show
 * instead, with From working on them like Explore Trips.
 */
export default function FlightsScreen() {
  usePageMeta({ title: 'Flight deals', description: 'Cheap flight deals from your nearest airport, fares below the usual price, and award seats on points.' });
  const user = useStore(selectCurrentUser);
  // An alert's results page opens this with the alert's filters: ?from=SAN&to=Europe&month=January,February&stops=nonstop&max=800
  const params = useLocalSearchParams<{ from?: string; to?: string; month?: string; stops?: string; max?: string }>();
  const [from, setFrom] = useFromField(params.from);
  const homeFrom = useHomeFrom();
  const [to, setTo] = useState(params.to ?? '');
  const [month, setMonth] = useState<string[]>(() => (params.month ?? '').split(',').filter((m) => MONTH_ORDER.includes(m)));
  const [stops, setStops] = useState<StopsPick[]>(() => (params.stops === 'nonstop' ? ['nonstop'] : []));
  const [cabin, setCabin] = useState<FlightDeal['cabin'][]>([]);
  // A max price picks every band that starts below it ($800 → under $300, $300 to $600, $600 to $1,000).
  const [price, setPrice] = useState<number[]>(() => {
    const max = Number(params.max);
    return max > 0 ? PRICE_BANDS.flatMap((b, i) => (b.min < max ? [i] : [])) : [];
  });
  const [airline, setAirline] = useState<string[]>([]);
  const [length, setLength] = useState<string[]>([]);
  const [where, setWhere] = useState<string[]>([]);
  const [sort, setSort] = useState<Sort>('drop');
  const [view, setView] = useDealsView();

  const dreams = user?.dreamDestinations ?? [];
  const home = user?.homeCity?.trim() || user?.homeAirport?.trim();
  const fares = useLiveFares(originCode(from) ?? originCode(user?.homeAirport) ?? originCode(user?.homeCity) ?? '');
  const live = fares.available;
  const all = live ? fares.deals : SAMPLE_FLIGHT_DEALS;
  // Best deal only when some fares have a usual price to compare with.
  const sorts = live ? (all.some((d) => d.usual) ? [SAMPLE_SORTS[0], ...LIVE_SORTS] : LIVE_SORTS) : SAMPLE_SORTS;
  const by: Sort = sorts.some((s) => s.value === sort) ? sort : sorts[0].value;
  const airlines = [...new Set(all.map((d) => d.airline))].sort();
  const lengths = LENGTHS.filter((l) => all.some((d) => l.test(tripNights(d))));
  const continents = [...new Set(all.map(continentOf).filter(Boolean))].sort();
  const months = MONTH_ORDER.filter((m) => all.some((d) => monthOf(d.depart) === m));
  const query = useMemo(() => flightQuery(from, to), [from, to]);

  // Airports that have deals rank first in suggestions.
  const fromKnown = useMemo(() => new Set(all.flatMap((d) => resolvePlace(d.from)?.keys ?? [])), [all]);
  const toKnown = useMemo(() => new Set(all.flatMap((d) => resolvePlace(d.to)?.keys ?? [])), [all]);
  const homeHint = useMemo(() => {
    const p = home ? resolvePlace(home) : undefined;
    return home ? [{ label: p?.label ?? home, detail: 'Home' }] : [];
  }, [home]);

  const sorted = (list: FlightDeal[]) =>
    list.sort((a, b) => {
      // With no From, deals from near home lead; then dream destinations; then the chosen sort.
      const near = from.trim() ? 0 : Number(fromNearHome(user, b)) - Number(fromNearHome(user, a));
      if (near) return near;
      const dream = Number(isDream(dreams, b.toCity, b.country)) - Number(isDream(dreams, a.toCity, a.country));
      if (dream) return dream;
      if (by === 'soonest') return a.depart.localeCompare(b.depart) || a.price - b.price;
      return by === 'cheapest' ? a.price - b.price : percentOff(b.price, b.usual) - percentOff(a.price, a.usual) || a.price - b.price;
    });
  type Picks = { q: ReturnType<typeof flightQuery>; month: string[]; stops: StopsPick[]; cabin: FlightDeal['cabin'][]; price: number[]; airline: string[]; length: string[]; where: string[] };
  const restWith = (f: Picks) => (d: FlightDeal) =>
    dealGoesTo(d, f.q) &&
    (!f.month.length || f.month.includes(monthOf(d.depart))) &&
    (!f.stops.length || f.stops.includes(stopsOf(d))) &&
    (!f.cabin.length || f.cabin.includes(d.cabin)) &&
    (!f.price.length || f.price.some((i) => d.price >= PRICE_BANDS[i].min && d.price < PRICE_BANDS[i].max)) &&
    (!f.airline.length || f.airline.includes(d.airline)) &&
    (!f.length.length || LENGTHS.some((l) => f.length.includes(l.value) && l.test(tripNights(d)))) &&
    (!f.where.length || f.where.includes(continentOf(d)));
  const rest = restWith({ q: query, month, stops, cabin, price, airline, length, where });
  // Real fares already leave from the right place, unless From is a state or country.
  const leaves = (d: FlightDeal) => (live && originCode(from) ? true : dealLeavesFrom(d, query));
  let results = sorted(all.filter((d) => leaves(d) && rest(d)));

  // Nothing leaves from that exact place: widen to its state, then its country (San Diego → California).
  let widened: string | undefined;
  if (!results.length) {
    for (const w of widerFrom(query)) {
      const wider = all.filter((d) => dealLeavesFrom(d, query, w.key) && rest(d));
      if (wider.length) {
        results = sorted(wider);
        widened = w.name;
        break;
      }
    }
  }
  const aboutAirlines = airline
    .map((n) => all.find((d) => d.airline === n)?.airlineCode)
    .filter((c): c is string => !!c && hasAirlinePage(c))
    .slice(0, 2)
    .map((c) => ({ href: airlineHref(c), label: `About ${airlineInfo(c)!.name}` }));
  const activeCount = [month, stops, cabin, price, airline, length, where].filter((v) => v.length).length;
  // From on the home airport is the starting point, not a filter.
  const filtered = !!((from.trim() && from !== homeFrom) || to.trim() || activeCount);
  const clear = () => {
    setFrom(homeFrom);
    setTo('');
    setMonth([]);
    setStops([]);
    setCabin([]);
    setPrice([]);
    setAirline([]);
    setLength([]);
    setWhere([]);
  };

  // ✨ AI search: the question becomes From, To and these same filters, plus a few top destinations.
  const multi = <T extends string | number>(key: string, label: string, values: T[], set: (v: T[]) => void, options: { value: T; label: string }[], hint?: string, num?: boolean): AiField => ({
    key,
    label,
    kind: 'multi',
    hint,
    options: options.map((o) => ({ value: String(o.value), label: o.label })),
    get: () => values.map(String),
    set: (v) => set((num ? v.map(Number) : v) as T[]),
  });
  const aiFields: AiField[] = [
    { key: 'from', label: 'From', kind: 'text', hint: 'The airport code or city they fly from. Leave empty to keep their home airport', get: () => from, set: (v) => setFrom(v || homeFrom) },
    { key: 'to', label: 'To', kind: 'text', hint: 'One destination: an airport code, city, country or continent. Empty for anywhere', get: () => to, set: setTo },
    multi('month', 'Month', month, setMonth, months.map((m) => ({ value: m, label: m })), 'Month the fare departs'),
    ...(lengths.length > 1 ? [multi('length', 'Trip length', length, setLength, lengths.map((l) => ({ value: l.value, label: `${l.label}${l.hint ? ` (${l.hint})` : ''}` })))] : []),
    multi('stops', 'Stops', stops, setStops, STOP_OPTIONS),
    ...(continents.length > 1 ? [multi('where', 'Where', where, setWhere, continents.map((c) => ({ value: c, label: c })), 'Continent of the destination')] : []),
    multi('price', 'Price', price, setPrice, PRICE_BANDS.map((b, i) => ({ value: i, label: b.label })), 'Round-trip price in US dollars', true),
    multi('airline', 'Airline', airline, setAirline, airlines.map((a) => ({ value: a, label: a }))),
  ];
  const ai = useAiSearch<Sort, FlightDeal>({
    page: 'flights',
    fields: aiFields,
    sorts,
    sort: by,
    setSort,
    judge: {
      noun: 'destinations',
      // Each destination the new filters leave, once, at its cheapest fare.
      load: async (v) => {
        const arr = (k: string) => (Array.isArray(v[k]) ? (v[k] as string[]) : []);
        const text = (k: string) => (typeof v[k] === 'string' ? (v[k] as string) : '');
        const keep = restWith({
          q: flightQuery(text('from') || homeFrom, text('to')),
          month: arr('month'),
          stops: arr('stops') as StopsPick[],
          cabin: [],
          price: arr('price').map(Number),
          airline: arr('airline'),
          length: arr('length'),
          where: arr('where'),
        });
        const cheapest = new Map<string, FlightDeal>();
        for (const d of all.filter(keep)) if (!cheapest.has(d.toCity) || d.price < cheapest.get(d.toCity)!.price) cheapest.set(d.toCity, d);
        return [...cheapest.values()];
      },
      id: (d) => d.toCity,
      label: (d) => `${d.toCity}, ${d.country} · from $${d.price}`,
    },
  });
  // Only the destinations that really fit the question, while the AI's answer is showing.
  const matched = ai.matches ? results.filter((d) => ai.matches!.has(d.toCity)) : results;
  // The cheapest matching fare to each picked destination, pinned first.
  const picked = ai.picks
    .map((p) => ({ deal: matched.filter((d) => d.toCity === p.id).sort((a, b) => a.price - b.price)[0], why: p.why }))
    .filter((x): x is { deal: FlightDeal; why: string } => !!x.deal);
  const pickedIds = new Set(picked.map((x) => x.deal.id));
  // On the search row (as on the Points tab), so the filter bar stays one line.
  const alert = (
    <CreateAlertButton
      iconOnly
      start={{
        ...EMPTY_ALERT('cash'),
        from: from.trim(),
        to: to.trim(),
        cabins: cabin,
        maxPrice: price.length ? Math.max(...price.map((i) => (Number.isFinite(PRICE_BANDS[i].max) ? PRICE_BANDS[i].max : 0))) || null : null,
        nonstop: stops.length === 1 && stops[0] === 'nonstop',
        months: month,
      }}
    />
  );

  return (
    <Screen>
      <FlightTabs
        active="deals"
        intro={live ? 'Cheap fares travellers found in the last few days. Book one, or turn it into a trip.' : "Good fares we've found. Tap one to turn it into a trip."}
      />

      <FilterBar
        search={
          <AiSearchBar
            ai={ai}
            placeholder="Ask: cheap beach getaways in March"
            ideas={['Cheap beach getaways in March', 'Nonstop weekends away under $300', 'Best fares to Europe this summer']}
            renderOff={(toggle) => (
              <>
                <SearchDrop label="From" value={from} onClear={() => setFrom('')}>
                  {(close) => (
                    <PlaceField label="From" value={from} onChange={setFrom} placeholder="City or airport" known={fromKnown} idle={homeHint} autoFocus inlineHints onPick={close} onSubmit={close} />
                  )}
                </SearchDrop>
                <SearchDrop label="To" value={to} onClear={() => setTo('')}>
                  {(close) => (
                    <PlaceField label="To" value={to} onChange={setTo} placeholder="City, country or continent" continents known={toKnown} autoFocus inlineHints onPick={close} onSubmit={close} />
                  )}
                </SearchDrop>
                {toggle}
              </>
            )}
          />
        }
        count={matched.length}
        noun={['deal', 'deals']}
        onClear={filtered ? clear : undefined}
        sorts={sorts}
        sort={by}
        onSort={setSort}
        end={
          <>
            <Segmented
              accessibilityLabel="View"
              value={view}
              onChange={setView}
              options={[
                { value: 'cards', label: 'Cards', icon: 'grid' },
                { value: 'list', label: 'List', icon: 'list' },
              ]}
            />
            {/* The bell goes last, after Cards/List, on every filter bar that has both (as on Points). */}
            {alert}
          </>
        }>
        <MultiSelect label="Month" values={month} options={months.map((m) => ({ value: m, label: m }))} onChange={setMonth} />
        {lengths.length > 1 ? (
          <MultiSelect label="Trip length" values={length} options={lengths.map((l) => ({ value: l.value, label: l.label, hint: l.hint }))} onChange={setLength} />
        ) : null}
        <MultiSelect label="Stops" values={stops} options={STOP_OPTIONS} onChange={setStops} />
        {continents.length > 1 ? (
          <MultiSelect
            label="Where"
            values={where}
            options={continents.map((c) => ({ value: c, label: c, hint: `${all.filter((d) => continentOf(d) === c).length}` }))}
            onChange={setWhere}
          />
        ) : null}
        {live ? null : (
          <MultiSelect label="Cabin" values={cabin} options={CABINS.filter((c) => all.some((d) => d.cabin === c)).map((c) => ({ value: c, label: c }))} onChange={setCabin} />
        )}
        <MultiSelect label="Price" values={price} options={PRICE_BANDS.map((b, i) => ({ value: i, label: b.label }))} onChange={setPrice} />
        <MultiSelect label="Airline" values={airline} options={airlines.map((a) => ({ value: a, label: a }))} onChange={setAirline} />
      </FilterBar>
      <AiAnswer ai={ai} />
      {/* Both ends are airports: offer the full search for that route. Otherwise the Search tab does it. */}
      {originCode(from) && originCode(to) ? (
        <Link href={{ pathname: '/flights/search', params: searchParams(from, to) }} asChild>
          <Pressable hitSlop={6} style={{ alignSelf: 'flex-start' }}>
            <ThemedText type="small" style={{ color: Accent }}>
              {`Search every flight from ${originCode(from)} to ${originCode(to)} →`}
            </ThemedText>
          </Pressable>
        </Link>
      ) : null}
      {/* Only when an airline filter is on, so no empty row adds space above the cards. */}
      {aboutAirlines.length ? <QuietLinks links={aboutAirlines} /> : null}

      {/* No "sample fares" note: Mark knows they're samples until live fares are switched on. */}
      {!live ? null : fares.loading ? (
        <SampleNote>Finding fares{fares.originCity ? ` from ${fares.originCity}` : ''}…</SampleNote>
      ) : fares.origin ? null : (
        <SampleNote>{"Type where you're flying from to see fares."}</SampleNote>
      )}
      {widened && (
        <ThemedText type="small" themeColor="textSecondary">
          No deals leave from {query.from?.label ?? from.trim()} yet, so these leave from elsewhere in {widened}.
        </ThemedText>
      )}
      {matched.length === 0 && !(live && (fares.loading || !fares.origin)) && <ThemedText themeColor="textSecondary">{ai.matches ? 'Nothing here fits that question. Try asking it another way.' : 'No deals match. Try another airport or fewer filters.'}</ThemedText>}
      {picked.length ? (
        <>
          <AiPicksHead ai={ai} noun="destinations" />
          {view === 'cards' ? (
            <CardGrid>
              {picked.map(({ deal: d, why }) => (
                <View key={d.id} style={{ flex: 1, gap: Spacing.one }}>
                  <PickWhy why={why} />
                  <FlightDealCard deal={d} dream={isDream(dreams, d.toCity, d.country)} points />
                </View>
              ))}
            </CardGrid>
          ) : (
            <View style={{ gap: Spacing.two }}>
              {picked.map(({ deal: d, why }) => (
                <View key={d.id} style={{ gap: 2 }}>
                  <PickWhy why={why} />
                  <FlightDealRow deal={d} dream={isDream(dreams, d.toCity, d.country)} points />
                </View>
              ))}
            </View>
          )}
        </>
      ) : null}
      {view === 'cards' ? (
        <CardGrid>
          {matched.filter((d) => !pickedIds.has(d.id)).map((d) => (
            <FlightDealCard key={d.id} deal={d} dream={isDream(dreams, d.toCity, d.country)} points />
          ))}
        </CardGrid>
      ) : (
        <View style={{ gap: Spacing.two }}>
          {matched.filter((d) => !pickedIds.has(d.id)).map((d) => (
            <FlightDealRow key={d.id} deal={d} dream={isDream(dreams, d.toCity, d.country)} points />
          ))}
        </View>
      )}
    </Screen>
  );
}

/** From and To for the full search page, when they are airports or cities. */
function searchParams(from: string, to: string): Record<string, string> {
  const a = originCode(from);
  const b = originCode(to);
  return { ...(a ? { from: a } : {}), ...(b ? { to: b } : {}) };
}
