import { useState } from 'react';
import { View } from 'react-native';

import { DealCard, SampleNote } from '@/components/deal-card';
import { ExploreTabs, FilterRow, Pill, ResultCount, SearchBox, Toolbar } from '@/components/explore-ui';
import { CardGrid } from '@/components/place-card';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { cityOf, flightDealItems, fromNearHome, isDream, money, monthOf, percentOff, SAMPLE_FLIGHT_DEALS, type FlightDeal } from '@/lib/deals';
import { formatDay } from '@/lib/dates';
import { MONTH_ORDER } from '@/lib/explore';
import { selectCurrentUser, useStore } from '@/lib/store';

type Sort = 'cheapest' | 'drop';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'drop', label: 'Best deal' },
  { value: 'cheapest', label: 'Cheapest' },
];
const NEAR = 'near';

/** Explore → Flights: fare deals, from your home airport first, with your dream destinations marked. */
export default function FlightsScreen() {
  const user = useStore(selectCurrentUser);
  const hasHome = !!(user?.homeAirport || user?.homeCity);
  const [from, setFrom] = useState<string | undefined>(hasHome ? NEAR : undefined);
  const [to, setTo] = useState('');
  const [month, setMonth] = useState<string>();
  const [sort, setSort] = useState<Sort>('drop');
  const [showMore, setShowMore] = useState(false);

  const dreams = user?.dreamDestinations ?? [];
  const origins = [...new Set(SAMPLE_FLIGHT_DEALS.map((d) => d.from))];
  const months = MONTH_ORDER.filter((m) => SAMPLE_FLIGHT_DEALS.some((d) => monthOf(d.depart) === m));
  const q = to.trim().toLowerCase();

  const results = SAMPLE_FLIGHT_DEALS.filter(
    (d) =>
      (!from || (from === NEAR ? fromNearHome(user, d) : d.from === from)) &&
      (!q || `${d.toCity} ${d.to} ${d.country}`.toLowerCase().includes(q)) &&
      (!month || monthOf(d.depart) === month),
  ).sort((a, b) => {
    // Dream destinations first, then the chosen sort.
    const dream = Number(isDream(dreams, b.toCity, b.country)) - Number(isDream(dreams, a.toCity, a.country));
    if (dream) return dream;
    return sort === 'cheapest' ? a.price - b.price : percentOff(b.price, b.usual) - percentOff(a.price, a.usual);
  });
  const filtered = !!(q || month || (from && from !== NEAR));

  return (
    <Screen wide>
      <ExploreTabs active="flights" intro="Good fares we've found, from your home airport first. Tap one to turn it into a trip." />

      <View style={{ gap: Spacing.three }}>
        <SearchBox value={to} onChange={setTo} placeholder="Where to? A city or country" />
        <FilterRow>
          {hasHome && <Pill label={`Near home`} selected={from === NEAR} onPress={() => setFrom(from === NEAR ? undefined : NEAR)} />}
          <Pill label="From anywhere" selected={!from} onPress={() => setFrom(undefined)} />
          {origins.map((o) => (
            <Pill key={o} label={`From ${o}`} selected={from === o} onPress={() => setFrom(from === o ? undefined : o)} />
          ))}
        </FilterRow>
        <Toolbar showMore={showMore} onToggle={() => setShowMore(!showMore)} activeCount={month ? 1 : 0} sorts={SORTS} sort={sort} onSort={setSort} />
        {showMore && (
          <View style={{ gap: Spacing.one }}>
            <ThemedText type="small" themeColor="textSecondary">
              When
            </ThemedText>
            <FilterRow>
              {months.map((m) => (
                <Pill key={m} label={m} selected={month === m} onPress={() => setMonth(month === m ? undefined : m)} />
              ))}
            </FilterRow>
          </View>
        )}
      </View>

      <SampleNote what="fares" />
      <ResultCount
        count={results.length}
        noun={['deal', 'deals']}
        onClear={
          filtered
            ? () => {
                setTo('');
                setMonth(undefined);
                setFrom(hasHome ? NEAR : undefined);
              }
            : undefined
        }
      />
      {results.length === 0 && (
        <ThemedText themeColor="textSecondary">
          {from === NEAR ? 'No deals from near home right now. Try From anywhere.' : 'No deals match. Try fewer filters.'}
        </ThemedText>
      )}
      <CardGrid>
        {results.map((d) => (
          <FlightDealCard key={d.id} deal={d} dream={isDream(dreams, d.toCity, d.country)} />
        ))}
      </CardGrid>
    </Screen>
  );
}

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

