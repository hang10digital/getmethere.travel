import { Link, Redirect, router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { cityHref } from '@/components/place-card';
import { ContinentRow, ExploreTabs, Group, ResultCount, SearchBox, Toolbar } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { CardAction, TripCard, TripGrid } from '@/components/trip-card';
import { ErrorText, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useCities } from '@/hooks/use-cities';
import { copyTrip, PlanLimitError, toggleLike } from '@/lib/api';
import { searchCities } from '@/lib/discover';
import {
  LENGTHS,
  matches,
  MONTH_ORDER,
  optionsFrom,
  STYLES,
  tripFacts,
  type Filters,
  type TripFacts,
} from '@/lib/explore';
import { selectCurrentUser, selectLiked, selectPublicTrips, selectUser, useStore, type State } from '@/lib/store';
import type { Trip } from '@/lib/types';

type Sort = 'popular' | 'newest' | 'copied';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'popular', label: 'Popular' },
  { value: 'newest', label: 'Newest' },
  { value: 'copied', label: 'Most copied' },
];

const selectAllItems = (s: State) => s.items;
const EMPTY: Filters = { query: '' };

/** Explore → Trips: public trips with search, filters by where they go, length, month and style. */
export default function TripsExploreScreen() {
  const params = useLocalSearchParams<{ view?: string }>();
  const trips = useStore(selectPublicTrips);
  const items = useStore(selectAllItems);
  const { cities, loading, error } = useCities();
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [sort, setSort] = useState<Sort>('popular');
  const [showMore, setShowMore] = useState(false);

  const facts = useMemo(
    () => new Map(trips.map((t) => [t.id, tripFacts(t, items.filter((i) => i.tripId === t.id))])),
    [trips, items],
  );
  // Links from before Cities had its own page.
  if (params.view === 'places') return <Redirect href="/cities" />;

  const all = [...facts.values()];
  const options = {
    continent: optionsFrom(all.flatMap((f) => f.continents)),
    country: optionsFrom(all.flatMap((f) => f.countries)),
    from: optionsFrom(all.map((f) => f.from)),
    month: MONTH_ORDER.filter((m) => all.some((f) => f.month === m)),
    style: STYLES.filter((st) => all.some((f) => f.styles.includes(st))),
    length: LENGTHS.filter((l) => all.some((f) => f.length === l.value)),
  };

  const shown = trips
    .filter((t) => matches(facts.get(t.id)!, filters))
    .sort((a, b) =>
      sort === 'newest' ? b.createdAt.localeCompare(a.createdAt) : sort === 'copied' ? b.copies - a.copies : 0,
    );

  const set = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    setFilters((f) => ({ ...f, [key]: f[key] === value ? undefined : value }));
  const activeCount = (['from', 'country', 'length', 'month', 'style'] as const).filter((k) => filters[k]).length;
  const anyFilter = activeCount > 0 || !!filters.continent || !!filters.query;
  const city = searchCities(cities, filters.query)[0];

  return (
    <Screen>
      <ExploreTabs active="trips" intro="See where other travellers are going and how they plan it. Copy any trip and make it yours." />

      <View style={{ gap: Spacing.three }}>
        <SearchBox
          value={filters.query}
          onChange={(query) => setFilters((f) => ({ ...f, query }))}
          placeholder="Search a city, country or anything in a trip"
        />
        <ContinentRow
          values={options.continent}
          selected={filters.continent}
          onPick={(c) => setFilters((f) => ({ ...f, continent: c as Filters['continent'] }))}
        />
        <Toolbar showMore={showMore} onToggle={() => setShowMore(!showMore)} activeCount={activeCount} sorts={SORTS} sort={sort} onSort={setSort} />
        {showMore && (
          <View style={{ gap: Spacing.three }}>
            <Group label="Going to" values={options.country} selected={filters.country} onPick={(v) => set('country', v)} />
            <Group label="Leaving from" values={options.from} selected={filters.from} onPick={(v) => set('from', v)} />
            <Group
              label="Trip length"
              values={options.length.map((l) => l.label)}
              selected={LENGTHS.find((l) => l.value === filters.length)?.label}
              onPick={(label) => set('length', LENGTHS.find((l) => l.label === label)?.value)}
            />
            <Group label="Month" values={options.month} selected={filters.month} onPick={(v) => set('month', v)} />
            <Group label="Style" values={options.style} selected={filters.style} onPick={(v) => set('style', v as Filters['style'])} />
          </View>
        )}
      </View>

      <ErrorText message={error} />
      {!loading && trips.length === 0 && (
        <ThemedText themeColor="textSecondary">No public trips yet. Make one of yours public to be the first.</ThemedText>
      )}
      {trips.length > 0 && (
        <View style={{ gap: Spacing.one }}>
          <ResultCount count={shown.length} noun={['trip', 'trips']} onClear={anyFilter ? () => setFilters(EMPTY) : undefined} />
          {city && (
            <Link href={cityHref(city)}>
              <ThemedText type="small" style={{ color: Accent }}>
                Things to do in {city.name} →
              </ThemedText>
            </Link>
          )}
        </View>
      )}
      {trips.length > 0 && shown.length === 0 && (
        <ThemedText themeColor="textSecondary">No trips match yet. Try fewer filters.</ThemedText>
      )}
      <TripGrid>
        {shown.map((trip) => (
          <PublicTrip key={trip.id} trip={trip} facts={facts.get(trip.id)!} />
        ))}
      </TripGrid>
    </Screen>
  );
}

function PublicTrip({ trip, facts }: { trip: Trip; facts: TripFacts }) {
  const owner = useStore(selectUser(trip.ownerId), trip.ownerId);
  const user = useStore(selectCurrentUser);
  const liked = useStore(selectLiked(trip.id), trip.id);
  const [error, setError] = useState<string | null>(null);

  const requireSignIn = () => {
    router.push('/sign-in');
  };

  const onCopy = async () => {
    if (!user) return requireSignIn();
    try {
      const copyId = await copyTrip(trip.id);
      router.push(`/trips/${copyId}`);
    } catch (e) {
      if (e instanceof PlanLimitError) router.push('/pricing');
      else setError((e as Error).message);
    }
  };

  return (
    <View style={{ flex: 1, gap: Spacing.one }}>
      <TripCard
        trip={trip}
        note={[
          owner ? `by ${owner.name.split(' ')[0]}` : '',
          facts.from ? `from ${facts.from}` : '',
          facts.days ? `${facts.days} days` : '',
        ]
          .filter(Boolean)
          .join(' · ')}
        actions={
          <>
            <CardAction
              label={`${liked ? '♥' : '♡'} ${trip.likes}`}
              active={liked}
              onPress={() => (user ? toggleLike(trip.id).catch((e: Error) => setError(e.message)) : requireSignIn())}
            />
            <CardAction label="Copy" onPress={onCopy} />
          </>
        }
      />
      <ErrorText message={error} />
    </View>
  );
}
