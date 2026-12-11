import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { CardAction, TripCard, TripGrid } from '@/components/trip-card';
import { ErrorText, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLoad } from '@/hooks/use-load';
import { copyTrip, loadPublicTrips, PlanLimitError, toggleLike } from '@/lib/api';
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
  const { loading, error } = useLoad(loadPublicTrips, 'public');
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

  return (
    <Screen>
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="subtitle">Explore trips</ThemedText>
        <ThemedText themeColor="textSecondary">
          See where other travellers are going and how they plan it. Copy any trip and make it yours.
        </ThemedText>
      </View>

      <View style={{ gap: Spacing.three }}>
        <TextInput
          value={filters.query}
          onChangeText={(query) => setFilters((f) => ({ ...f, query }))}
          placeholder="Search a city, country or anything in a trip"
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
    </Screen>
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
});
