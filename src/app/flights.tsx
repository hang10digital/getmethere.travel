import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { DealCard, SampleNote } from '@/components/deal-card';
import { ExploreTabs, FilterBar, MultiSelect } from '@/components/explore-ui';
import { CardGrid } from '@/components/place-card';
import { PlaceField } from '@/components/place-field';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import {
  cityOf,
  dealGoesTo,
  dealLeavesFrom,
  flightDealItems,
  flightQuery,
  fromNearHome,
  isDream,
  money,
  monthOf,
  percentOff,
  SAMPLE_FLIGHT_DEALS,
  widerFrom,
  type FlightDeal,
} from '@/lib/deals';
import { formatDay } from '@/lib/dates';
import { MONTH_ORDER } from '@/lib/explore';
import { resolvePlace } from '@/lib/geo';
import { selectCurrentUser, useStore } from '@/lib/store';

type Sort = 'cheapest' | 'drop';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'drop', label: 'Best deal' },
  { value: 'cheapest', label: 'Cheapest' },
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

/**
 * Explore → Flights: fare deals. From and To work like Explore Trips: airport codes, cities, states,
 * countries and continents. With From empty, deals from near home come first.
 */
export default function FlightsScreen() {
  const user = useStore(selectCurrentUser);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [month, setMonth] = useState<string[]>([]);
  const [stops, setStops] = useState<StopsPick[]>([]);
  const [cabin, setCabin] = useState<FlightDeal['cabin'][]>([]);
  const [price, setPrice] = useState<number[]>([]);
  const [airline, setAirline] = useState<string[]>([]);
  const [sort, setSort] = useState<Sort>('drop');

  const dreams = user?.dreamDestinations ?? [];
  const airlines = [...new Set(SAMPLE_FLIGHT_DEALS.map((d) => d.airline))].sort();
  const months = MONTH_ORDER.filter((m) => SAMPLE_FLIGHT_DEALS.some((d) => monthOf(d.depart) === m));
  const query = useMemo(() => flightQuery(from, to), [from, to]);

  // Airports that have deals rank first in suggestions.
  const fromKnown = useMemo(() => new Set(SAMPLE_FLIGHT_DEALS.flatMap((d) => resolvePlace(d.from)?.keys ?? [])), []);
  const toKnown = useMemo(() => new Set(SAMPLE_FLIGHT_DEALS.flatMap((d) => resolvePlace(d.to)?.keys ?? [])), []);
  const home = user?.homeCity?.trim() || user?.homeAirport?.trim();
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
      return sort === 'cheapest' ? a.price - b.price : percentOff(b.price, b.usual) - percentOff(a.price, a.usual);
    });
  const rest = (d: FlightDeal) =>
    dealGoesTo(d, query) &&
    (!month.length || month.includes(monthOf(d.depart))) &&
    (!stops.length || stops.includes(stopsOf(d))) &&
    (!cabin.length || cabin.includes(d.cabin)) &&
    (!price.length || price.some((i) => d.price >= PRICE_BANDS[i].min && d.price < PRICE_BANDS[i].max)) &&
    (!airline.length || airline.includes(d.airline));
  let results = sorted(SAMPLE_FLIGHT_DEALS.filter((d) => dealLeavesFrom(d, query) && rest(d)));

  // Nothing leaves from that exact place: widen to its state, then its country (San Diego → California).
  let widened: string | undefined;
  if (!results.length) {
    for (const w of widerFrom(query)) {
      const wider = SAMPLE_FLIGHT_DEALS.filter((d) => dealLeavesFrom(d, query, w.key) && rest(d));
      if (wider.length) {
        results = sorted(wider);
        widened = w.name;
        break;
      }
    }
  }
  const activeCount = [month, stops, cabin, price, airline].filter((v) => v.length).length;
  const filtered = !!(from.trim() || to.trim() || activeCount);
  const clear = () => {
    setFrom('');
    setTo('');
    setMonth([]);
    setStops([]);
    setCabin([]);
    setPrice([]);
    setAirline([]);
  };

  return (
    <Screen wide>
      <ExploreTabs active="flights" intro="Good fares we've found. Tap one to turn it into a trip." />

      <View style={{ gap: Spacing.three }}>
        <View style={styles.fields}>
          <PlaceField label="From" value={from} onChange={setFrom} placeholder="Anywhere" known={fromKnown} idle={homeHint} />
          <PlaceField label="To" value={to} onChange={setTo} placeholder="City, country or continent" continents known={toKnown} />
        </View>
      </View>
      <FilterBar count={results.length} noun={['deal', 'deals']} onClear={filtered ? clear : undefined} sorts={SORTS} sort={sort} onSort={setSort}>
        <MultiSelect label="Month" values={month} options={months.map((m) => ({ value: m, label: m }))} onChange={setMonth} />
        <MultiSelect label="Stops" values={stops} options={STOP_OPTIONS} onChange={setStops} />
        <MultiSelect label="Cabin" values={cabin} options={CABINS.filter((c) => SAMPLE_FLIGHT_DEALS.some((d) => d.cabin === c)).map((c) => ({ value: c, label: c }))} onChange={setCabin} />
        <MultiSelect label="Price" values={price} options={PRICE_BANDS.map((b, i) => ({ value: i, label: b.label }))} onChange={setPrice} />
        <MultiSelect label="Airline" values={airline} options={airlines.map((a) => ({ value: a, label: a }))} onChange={setAirline} />
      </FilterBar>

      <SampleNote what="fares" />
      {widened && (
        <ThemedText type="small" themeColor="textSecondary">
          No deals leave from {query.from?.label ?? from.trim()} yet, so these leave from elsewhere in {widened}.
        </ThemedText>
      )}
      {results.length === 0 && <ThemedText themeColor="textSecondary">No deals match. Try another airport or fewer filters.</ThemedText>}
      <CardGrid>
        {results.map((d) => (
          <FlightDealCard key={d.id} deal={d} dream={isDream(dreams, d.toCity, d.country)} />
        ))}
      </CardGrid>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fields: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, zIndex: 10 },
});

function FlightDealCard({ deal: d, dream }: { deal: FlightDeal; dream: boolean }) {
  const stops = d.stops === 0 ? 'Nonstop' : d.stops === 1 ? '1 stop' : `${d.stops} stops`;
  return (
    <DealCard
      id={d.id}
      photoOf={cityOf(d)}
      kicker={`${d.from} → ${d.to} · ${d.country}`}
      title={d.toCity}
      price={money(d.price)}
      priceNote={`round trip${d.cabin === 'Economy' ? '' : `, ${d.cabin.toLowerCase()}`}`}
      off={percentOff(d.price, d.usual)}
      badge={dream ? '★ On your dream list' : undefined}
      facts={`${d.airline} · ${stops} · e.g. ${formatDay(d.depart)} to ${formatDay(d.return)}`}
      tripTitle={`${cityOf(d)} trip`}
      items={flightDealItems(d)}
    />
  );
}

