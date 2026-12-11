import { Link, router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { CardGrid, CityCard, cityHref, Photo, PlaceCard } from '@/components/place-card';
import { CardAction, TripCard, TripGrid } from '@/components/trip-card';
import { ErrorText, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useCities } from '@/hooks/use-cities';
import { copyTrip, PlanLimitError, toggleLike } from '@/lib/api';
import { searchCities, searchPlaces, type City } from '@/lib/discover';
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

export default function DiscoverScreen() {
  const theme = useTheme();
  const trips = useStore(selectPublicTrips);
  const items = useStore(selectAllItems);
  const { cities, loading, error } = useCities();
  const params = useLocalSearchParams<{ view?: string }>();
  const view: 'trips' | 'places' = params.view === 'places' ? 'places' : 'trips';
  const setView = (v: 'trips' | 'places') => router.setParams({ view: v === 'places' ? 'places' : undefined });
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [sort, setSort] = useState<Sort>('popular');
  const [showMore, setShowMore] = useState(false);

  const facts = useMemo(
    () => new Map(trips.map((t) => [t.id, tripFacts(t, items.filter((i) => i.tripId === t.id))])),
    [trips, items],
  );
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

  const cityMatches = searchCities(cities, filters.query);
  const shownCities = cities.filter(
    (c) =>
      (!filters.continent || c.continent === filters.continent) &&
      // Browsing shows cities with a few things to do; searching finds any city.
      (filters.query.trim() ? cityMatches.includes(c) : c.places.length + c.dayTrips.length > 1),
  );
  const placeMatches = cityMatches.length ? [] : searchPlaces(cities, filters.query).slice(0, 12);

  return (
    <Screen>
      <View style={{ gap: Spacing.one }}>
        <View style={styles.switch} accessibilityRole="tablist">
          {(['trips', 'places'] as const).map((v) => (
            <Pressable key={v} onPress={() => setView(v)} accessibilityRole="tab" accessibilityState={{ selected: view === v }}>
              <ThemedText type="subtitle" themeColor={view === v ? 'text' : 'textSecondary'} style={view === v ? undefined : styles.switchOff}>
                {v === 'trips' ? 'Trips' : 'Places'}
              </ThemedText>
            </Pressable>
          ))}
        </View>
        <ThemedText themeColor="textSecondary">
          {view === 'trips'
            ? 'See where other travellers are going and how they plan it. Copy any trip and make it yours.'
            : 'Things to do, ranked by how often travellers put them in their trips.'}
        </ThemedText>
      </View>

      <View style={{ gap: Spacing.three }}>
        <TextInput
          value={filters.query}
          onChangeText={(query) => setFilters((f) => ({ ...f, query }))}
          placeholder={view === 'trips' ? 'Search a city, country or anything in a trip' : 'Search a city or something to do'}
          placeholderTextColor={theme.textSecondary}
          style={[styles.search, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.backgroundElement }]}
        />

        {options.continent.length > 0 && (
          <FilterRow>
            <Pill label="Everywhere" selected={!filters.continent} onPress={() => setFilters((f) => ({ ...f, continent: undefined }))} />
            {options.continent.map((c) => (
              <Pill key={c} label={c} selected={filters.continent === c} onPress={() => set('continent', c as Filters['continent'])} />
            ))}
          </FilterRow>
        )}

        {view === 'trips' && (
        <View style={styles.toolbar}>
          <Pressable onPress={() => setShowMore(!showMore)} hitSlop={8}>
            <ThemedText type="smallBold" style={{ color: Accent }}>
              {showMore ? 'Hide filters' : `More filters${activeCount ? ` (${activeCount})` : ''}`}
            </ThemedText>
          </Pressable>
          <View style={styles.sorts}>
            {SORTS.map((s) => (
              <Pressable key={s.value} onPress={() => setSort(s.value)} hitSlop={6}>
                <ThemedText type="small" themeColor={sort === s.value ? 'text' : 'textSecondary'} style={sort === s.value ? styles.sortActive : undefined}>
                  {s.label}
                </ThemedText>
              </Pressable>
            ))}
          </View>
        </View>
        )}

        {view === 'trips' && showMore && (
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
      {view === 'places' ? (
        <PlacesView cities={shownCities} places={placeMatches} query={filters.query} loading={loading} />
      ) : (
        <>
      {cityMatches.slice(0, 2).map((c) => (
        <CityBanner key={c.key} city={c} />
      ))}
      {!loading && trips.length === 0 && (
        <ThemedText themeColor="textSecondary">No public trips yet. Make one of yours public to be the first.</ThemedText>
      )}
      {trips.length > 0 && (
        <View style={styles.toolbar}>
          <ThemedText type="small" themeColor="textSecondary">
            {shown.length} {shown.length === 1 ? 'trip' : 'trips'}
          </ThemedText>
          {anyFilter && (
            <Pressable onPress={() => setFilters(EMPTY)} hitSlop={8}>
              <ThemedText type="small" themeColor="textSecondary" style={{ textDecorationLine: 'underline' }}>
                Clear all
              </ThemedText>
            </Pressable>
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
        </>
      )}
    </Screen>
  );
}

function PlacesView({ cities, places, query, loading }: { cities: City[]; places: ReturnType<typeof searchPlaces>; query: string; loading: boolean }) {
  const cityName = (key: string) => cities.find((c) => c.key === key)?.name;
  if (places.length) {
    return (
      <CardGrid>
        {places.map((p) => (
          <PlaceCard key={`${p.cityKey}/${p.key}`} place={p} showCity={cityName(p.cityKey)} />
        ))}
      </CardGrid>
    );
  }
  if (!cities.length) {
    if (loading) return null;
    return (
      <ThemedText themeColor="textSecondary">
        {query.trim() ? 'No places match yet. Try a city name.' : 'No places yet. They appear as travellers share trips.'}
      </ThemedText>
    );
  }
  return (
    <CardGrid>
      {cities.map((c) => (
        <CityCard key={c.key} city={c} />
      ))}
    </CardGrid>
  );
}

/** Shown above trip results when the search names a city: a way into its things to do. */
function CityBanner({ city }: { city: City }) {
  const top = city.places.slice(0, 3).map((p) => p.title);
  const things = city.places.length + city.dayTrips.length;
  return (
    <Link href={cityHref(city)} asChild>
      <Pressable style={styles.banner}>
        <View style={styles.bannerPhoto}>
          <Photo id={city.key} url={city.places.find((p) => p.photoUrl)?.photoUrl ?? city.photoUrl} icon="📍" height={88} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText type="smallBold">
            Things to do in {city.name} · {things}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
            {top.join(', ')}
          </ThemedText>
          <ThemedText type="small" style={{ color: Accent }}>
            See {city.name} →
          </ThemedText>
        </View>
      </Pressable>
    </Link>
  );
}

function FilterRow({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {children}
    </ScrollView>
  );
}

function Group({
  label,
  values,
  selected,
  onPick,
}: {
  label: string;
  values: readonly string[];
  selected?: string;
  onPick: (value: string) => void;
}) {
  if (!values.length) return null;
  return (
    <View style={{ gap: Spacing.one }}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <FilterRow>
        {values.map((v) => (
          <Pill key={v} label={v} selected={selected === v} onPress={() => onPick(v)} />
        ))}
      </FilterRow>
    </View>
  );
}

function Pill({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[styles.pill, { borderColor: selected ? Accent : theme.backgroundSelected, backgroundColor: selected ? Accent : 'transparent' }]}>
      <ThemedText type="small" style={{ color: selected ? '#ffffff' : theme.text }}>
        {label}
      </ThemedText>
    </Pressable>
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

const styles = StyleSheet.create({
  search: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.four, paddingVertical: Spacing.two + 4, fontSize: 16 },
  row: { flexDirection: 'row', gap: Spacing.two },
  pill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: Spacing.one + 2 },
  toolbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.two },
  sorts: { flexDirection: 'row', gap: Spacing.three },
  sortActive: { fontWeight: '600' },
  switch: { flexDirection: 'row', gap: Spacing.four, alignItems: 'baseline' },
  switchOff: { opacity: 0.55 },
  banner: { flexDirection: 'row', gap: Spacing.three, alignItems: 'center' },
  bannerPhoto: { width: 120 },
});
