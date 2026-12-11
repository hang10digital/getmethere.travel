import { Link, Redirect, router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ExploreTabs, Group, Pill, ResultCount } from '@/components/explore-ui';
import { cityHref } from '@/components/place-card';
import { PlaceField } from '@/components/place-field';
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
  matchesFrom,
  MONTH_ORDER,
  optionsFrom,
  STYLES,
  tripFacts,
  type Filters,
  type TripFacts,
} from '@/lib/explore';
import { placeInfo } from '@/lib/places';
import { selectCurrentUser, selectLiked, selectPublicTrips, selectUser, useStore, type State } from '@/lib/store';
import type { Trip } from '@/lib/types';

type Sort = 'popular' | 'newest' | 'copied';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'popular', label: 'Popular' },
  { value: 'newest', label: 'Newest' },
  { value: 'copied', label: 'Most copied' },
];

const selectAllItems = (s: State) => s.items;
const EMPTY: Filters = { to: '', from: '' };

/**
 * Explore → Trips. Two boxes do most of the work: From (a city, country or continent) and To (a place, or
 * anything in a trip). Length, month and style sit behind one Filters link.
 */
export default function TripsExploreScreen() {
  const params = useLocalSearchParams<{ view?: string }>();
  const trips = useStore(selectPublicTrips);
  const items = useStore(selectAllItems);
  const user = useStore(selectCurrentUser);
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
  const fromOptions = [
    ...optionsFrom(all.map((f) => f.from).filter((f) => f && !/^[A-Z]{3}$/.test(f))),
    ...optionsFrom(all.map((f) => f.fromCountry)),
    ...optionsFrom(all.map((f) => f.fromContinent)),
  ];
  const toOptions = [
    ...cities.map((c) => c.name),
    ...optionsFrom(all.flatMap((f) => f.countries)),
    ...optionsFrom(all.flatMap((f) => f.continents)),
  ];
  const more = {
    month: MONTH_ORDER.filter((m) => all.some((f) => f.month === m)),
    style: STYLES.filter((st) => all.some((f) => f.styles.includes(st))),
    length: LENGTHS.filter((l) => all.some((f) => f.length === l.value)),
  };

  const sorted = (list: Trip[]) =>
    list.sort((a, b) =>
      sort === 'newest'
        ? b.createdAt.localeCompare(a.createdAt)
        : sort === 'copied'
          ? b.copies - a.copies
          : // Popular: trips an admin featured come first.
            Number(!!b.featured) - Number(!!a.featured),
    );
  let shown = sorted(trips.filter((t) => matches(facts.get(t.id)!, filters)));

  // Nothing leaves from that exact city yet: widen to its country (San Diego → United States).
  let widened: string | undefined;
  if (!shown.length && filters.from.trim()) {
    const country = placeInfo(filters.from).country;
    if (country && country.toLowerCase() !== filters.from.trim().toLowerCase()) {
      const wider = trips.filter((t) => matches(facts.get(t.id)!, { ...filters, from: '' }) && matchesFrom(facts.get(t.id)!, country));
      if (wider.length) {
        shown = sorted(wider);
        widened = country;
      }
    }
  }

  const set = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    setFilters((f) => ({ ...f, [key]: f[key] === value ? undefined : value }));
  const moreCount = (['length', 'month', 'style'] as const).filter((k) => filters[k]).length;
  const anyFilter = moreCount > 0 || !!filters.to.trim() || !!filters.from.trim();
  const city = searchCities(cities, filters.to)[0];
  const home = user?.homeCity?.trim();

  return (
    <Screen wide>
      <ExploreTabs active="trips" intro="See where other travellers are going and how they plan it. Copy any trip and make it yours." />

      <View style={{ gap: Spacing.two, zIndex: 10 }}>
        <View style={styles.fields}>
          <PlaceField
            label="From"
            value={filters.from}
            onChange={(from) => setFilters((f) => ({ ...f, from }))}
            placeholder="Anywhere"
            options={fromOptions}
          />
          <PlaceField
            label="To"
            value={filters.to}
            onChange={(to) => setFilters((f) => ({ ...f, to }))}
            placeholder="City, country, continent or anything"
            options={toOptions}
          />
        </View>
        {home && !filters.from && (
          <View style={styles.row}>
            <Pill label={`From ${home}`} selected={false} onPress={() => setFilters((f) => ({ ...f, from: home }))} />
          </View>
        )}
      </View>

      <View style={{ gap: Spacing.three }}>
        <View style={styles.bar}>
          <Pressable onPress={() => setShowMore(!showMore)} hitSlop={8}>
            <ThemedText type="small" style={{ color: Accent }}>
              {showMore ? 'Hide filters' : `Filters${moreCount ? ` (${moreCount})` : ''}`}
            </ThemedText>
          </Pressable>
          <View style={styles.sorts}>
            {SORTS.map((s) => (
              <Pressable key={s.value} onPress={() => setSort(s.value)} hitSlop={6}>
                <ThemedText type="small" themeColor={sort === s.value ? 'text' : 'textSecondary'} style={sort === s.value ? { fontWeight: '600' } : undefined}>
                  {s.label}
                </ThemedText>
              </Pressable>
            ))}
          </View>
        </View>
        {showMore && (
          <View style={{ gap: Spacing.three }}>
            <Group
              label="Trip length"
              values={more.length.map((l) => l.label)}
              selected={LENGTHS.find((l) => l.value === filters.length)?.label}
              onPick={(label) => set('length', LENGTHS.find((l) => l.label === label)?.value)}
            />
            <Group label="Month" values={more.month} selected={filters.month} onPick={(v) => set('month', v)} />
            <Group label="Style" values={more.style} selected={filters.style} onPick={(v) => set('style', v as Filters['style'])} />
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
          {widened && (
            <ThemedText type="small" themeColor="textSecondary">
              No trips leave from {filters.from.trim()} yet, so these start elsewhere in {widened}.
            </ThemedText>
          )}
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
        <ThemedText themeColor="textSecondary">No trips match yet. Try a wider place, like a country or continent.</ThemedText>
      )}
      <TripGrid wide>
        {shown.map((trip) => (
          <PublicTrip key={trip.id} trip={trip} facts={facts.get(trip.id)!} />
        ))}
      </TripGrid>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fields: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  row: { flexDirection: 'row', gap: Spacing.two },
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.two },
  sorts: { flexDirection: 'row', gap: Spacing.three },
});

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
