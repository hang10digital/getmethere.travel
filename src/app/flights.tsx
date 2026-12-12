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
import { flightSearchUrl, openPartner } from '@/lib/affiliate';
import { airlineLogoUrl } from '@/lib/airlines';
import { formatDay } from '@/lib/dates';
import { MONTH_ORDER } from '@/lib/explore';
import { originCode, useLiveFares } from '@/lib/fares';
import { regionNameOf, resolvePlace } from '@/lib/geo';
import { selectCurrentUser, useStore } from '@/lib/store';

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

/**
 * Explore → Flights: cheap fares. Real ones come from Travelpayouts, from the airport or city in From,
 * else the traveller's home airport, else the airport nearest them. To filters them: airport codes,
 * cities, countries and continents. Until the server has a Travelpayouts token, sample deals show
 * instead, with From working on them like Explore Trips.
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
  const home = user?.homeCity?.trim() || user?.homeAirport?.trim();
  const fares = useLiveFares(originCode(from) ?? originCode(user?.homeAirport) ?? originCode(user?.homeCity) ?? '');
  const live = fares.available;
  const all = live ? fares.deals : SAMPLE_FLIGHT_DEALS;
  // Best deal only when some fares have a usual price to compare with.
  const sorts = live ? (all.some((d) => d.usual) ? [SAMPLE_SORTS[0], ...LIVE_SORTS] : LIVE_SORTS) : SAMPLE_SORTS;
  const by: Sort = sorts.some((s) => s.value === sort) ? sort : sorts[0].value;
  const airlines = [...new Set(all.map((d) => d.airline))].sort();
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
  const rest = (d: FlightDeal) =>
    dealGoesTo(d, query) &&
    (!month.length || month.includes(monthOf(d.depart))) &&
    (!stops.length || stops.includes(stopsOf(d))) &&
    (!cabin.length || cabin.includes(d.cabin)) &&
    (!price.length || price.some((i) => d.price >= PRICE_BANDS[i].min && d.price < PRICE_BANDS[i].max)) &&
    (!airline.length || airline.includes(d.airline));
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
    <Screen>
      <ExploreTabs
        active="flights"
        intro={live ? 'Cheap fares travellers found in the last few days. Book one, or turn it into a trip.' : "Good fares we've found. Tap one to turn it into a trip."}
      />

      {/* Above the filter bar, so the From and To suggestions open over it. */}
      <View style={{ gap: Spacing.three, zIndex: 20 }}>
        <View style={styles.fields}>
          <PlaceField label="From" value={from} onChange={setFrom} placeholder="City or airport" known={fromKnown} idle={homeHint} />
          <PlaceField label="To" value={to} onChange={setTo} placeholder="City, country or continent" continents known={toKnown} />
        </View>
      </View>
      <FilterBar count={results.length} noun={['deal', 'deals']} onClear={filtered ? clear : undefined} sorts={sorts} sort={by} onSort={setSort}>
        <MultiSelect label="Month" values={month} options={months.map((m) => ({ value: m, label: m }))} onChange={setMonth} />
        <MultiSelect label="Stops" values={stops} options={STOP_OPTIONS} onChange={setStops} />
        {live ? null : (
          <MultiSelect label="Cabin" values={cabin} options={CABINS.filter((c) => all.some((d) => d.cabin === c)).map((c) => ({ value: c, label: c }))} onChange={setCabin} />
        )}
        <MultiSelect label="Price" values={price} options={PRICE_BANDS.map((b, i) => ({ value: i, label: b.label }))} onChange={setPrice} />
        <MultiSelect label="Airline" values={airline} options={airlines.map((a) => ({ value: a, label: a }))} onChange={setAirline} />
      </FilterBar>

      {!live ? (
        <SampleNote what="fares" />
      ) : fares.loading ? (
        <SampleNote>Finding fares{fares.originCity ? ` from ${fares.originCity}` : ''}…</SampleNote>
      ) : fares.origin ? (
        <SampleNote>
          Round trips from {fares.originCity ?? fares.origin}, economy, one adult. Prices can change, so check them when you book.
        </SampleNote>
      ) : (
        <SampleNote>{"Type where you're flying from to see fares."}</SampleNote>
      )}
      {widened && (
        <ThemedText type="small" themeColor="textSecondary">
          No deals leave from {query.from?.label ?? from.trim()} yet, so these leave from elsewhere in {widened}.
        </ThemedText>
      )}
      {results.length === 0 && !(live && (fares.loading || !fares.origin)) && <ThemedText themeColor="textSecondary">No deals match. Try another airport or fewer filters.</ThemedText>}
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
  const when = d.return ? `${formatDay(d.depart)} to ${formatDay(d.return)}` : formatDay(d.depart);
  return (
    <DealCard
      id={d.id}
      photoOf={cityOf(d)}
      photoFallback={wherePhoto(d)}
      kicker={[`${d.from} → ${d.to}`, d.country].filter(Boolean).join(' · ')}
      title={d.toCity}
      price={money(d.price)}
      priceNote={`${d.return ? 'round trip' : 'one way'}${d.cabin === 'Economy' ? '' : `, ${d.cabin.toLowerCase()}`}`}
      off={percentOff(d.price, d.usual)}
      badge={dream ? '★ Dream list' : undefined}
      facts={[`${d.airline} · ${stops}`, `${d.live ? '' : 'e.g. '}${when}`]}
      logo={d.airlineCode ? airlineLogoUrl(d.airlineCode) : undefined}
      book={
        d.live
          ? { label: 'See flights', onPress: () => openPartner(d.link ?? flightSearchUrl(d.from, d.to, d.depart, d.return || undefined), 'flights') }
          : undefined
      }
      tripTitle={`${cityOf(d)} trip`}
      items={flightDealItems(d)}
    />
  );
}

/** A second name to find a photo by, for cities whose bare name is ambiguous: "Austin, Texas". */
function wherePhoto(d: FlightDeal): string {
  const region = resolvePlace(d.to)?.keys.find((k) => k.startsWith('r:'));
  const regionName = region ? regionNameOf(region.slice(2)) : undefined;
  return `${cityOf(d)}, ${regionName ?? d.country}`;
}
