import { useState } from 'react';
import { View } from 'react-native';

import { CityMissing, SubpageHead, useCity } from '@/components/city-ui';
import { FilterBar, MultiSelect, SearchBox, ShowMore, usePaging } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { TripCard, TripGrid } from '@/components/trip-card';
import { Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { daysBetween } from '@/lib/dates';
import { MONTH_ORDER } from '@/lib/explore';
import { useStore, type State } from '@/lib/store';
import type { Trip } from '@/lib/types';
import { AreaMissing, areaPlace, useAreaScope } from '@/components/area-scope';
import { areaHref } from '@/components/area-ui';
import { usePageTitle } from '@/lib/nav-trail';
import { usePageMeta } from '@/lib/page-meta';

const selectUsers = (s: State) => s.users;

type Sort = 'copied' | 'liked' | 'soon' | 'long' | 'short';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'copied', label: 'Most copied' },
  { value: 'liked', label: 'Most liked' },
  { value: 'soon', label: 'Soonest' },
  { value: 'short', label: 'Shortest' },
  { value: 'long', label: 'Longest' },
];
const LENGTHS = [
  { value: 'weekend', label: 'Up to 4 days', min: 0, max: 4 },
  { value: 'week', label: '5 to 9 days', min: 5, max: 9 },
  { value: 'long', label: '10 days or more', min: 10, max: Infinity },
];
const lengthOf = (t: Trip) => (t.startDate && t.endDate ? daysBetween(t.startDate, t.endDate).length : undefined);
const monthOf = (t: Trip) => (t.startDate ? MONTH_ORDER[Number(t.startDate.slice(5, 7)) - 1] : undefined);

/** Every public trip that goes through a city, as a photo grid with filters. */
export function CityTripsScreen({ areaKey }: { /** Just trips with plans in one neighbourhood. */ areaKey?: string } = {}) {
  const { city, loading, error } = useCity();
  const scope = useAreaScope(city, areaKey);
  const inArea = scope.area;
  const [query, setQuery] = useState('');
  const [month, setMonth] = useState<string[]>([]);
  const [length, setLength] = useState<string[]>([]);
  const [sort, setSort] = useState<Sort>('copied');
  const owners = useStore(selectUsers);
  const all = inArea ? inArea.trips : (city?.trips ?? []);
  const q = query.trim().toLowerCase();
  const trips = all
    .filter((t) => {
      const n = lengthOf(t);
      const owner = owners.find((u) => u.id === t.ownerId)?.name ?? '';
      return (
        (!q || `${t.title} ${owner}`.toLowerCase().includes(q)) &&
        (!month.length || month.includes(monthOf(t) ?? '')) &&
        (!length.length || (n !== undefined && LENGTHS.some((l) => length.includes(l.value) && n >= l.min && n <= l.max)))
      );
    })
    .sort((a, b) => {
      if (sort === 'liked') return b.likes - a.likes;
      if (sort === 'soon') return (a.startDate ?? '9999').localeCompare(b.startDate ?? '9999');
      if (sort === 'short') return (lengthOf(a) ?? 99) - (lengthOf(b) ?? 99);
      if (sort === 'long') return (lengthOf(b) ?? 0) - (lengthOf(a) ?? 0);
      return b.copies - a.copies || b.likes - a.likes;
    });
  const { page, more, shown, total } = usePaging(trips, `${q}|${month}|${length}|${sort}`, 18);

  const heading = inArea ? `Trips that went to ${inArea.name}` : `Trips through ${city?.name ?? ''}`;
  usePageTitle(city ? heading : undefined);
  usePageMeta(
    city && (!areaKey || inArea)
      ? {
          title: `${inArea ? `Trips to ${areaPlace(inArea, city)}` : `${city.name} trips`}: real itineraries`,
          description: `${all.length} public ${all.length === 1 ? 'itinerary' : 'itineraries'} from travellers who went to ${inArea ? areaPlace(inArea, city) : city.name}, day by day. Copy any of them and make it yours.`,
          image: inArea?.photoUrl,
        }
      : null,
  );

  if (!city || scope.missing) {
    return (
      <Screen>
        {scope.missing ? <AreaMissing city={city} loading={loading} error={error} /> : <CityMissing loading={loading} error={error} />}
      </Screen>
    );
  }
  const months = MONTH_ORDER.filter((m) => all.some((t) => monthOf(t) === m));
  const filtered = !!(q || month.length || length.length);

  return (
    <Screen>
      <SubpageHead
        city={city}
        title={heading}
        note={`${all.length} public ${all.length === 1 ? 'trip' : 'trips'}${inArea ? ` with plans in ${inArea.name}` : ''}. Copy any of them and make it yours.`}
        back={inArea ? { label: inArea.name, href: areaHref(inArea) as never } : undefined}
      />
      <View style={{ gap: Spacing.three, zIndex: 5 }}>
        <SearchBox value={query} onChange={setQuery} placeholder="Search trips or travellers" />
        <FilterBar
          count={trips.length}
          noun={['trip', 'trips']}
          onClear={
            filtered
              ? () => {
                  setQuery('');
                  setMonth([]);
                  setLength([]);
                }
              : undefined
          }
          sorts={SORTS}
          sort={sort}
          onSort={setSort}>
          <MultiSelect label="Month" values={month} options={months.map((m) => ({ value: m, label: m }))} onChange={setMonth} />
          <MultiSelect label="Length" values={length} options={LENGTHS.filter((l) => all.some((t) => { const n = lengthOf(t); return n !== undefined && n >= l.min && n <= l.max; }))} onChange={setLength} />
        </FilterBar>
      </View>
      {trips.length === 0 ? (
        <ThemedText themeColor="textSecondary">No trips like that yet.</ThemedText>
      ) : (
        <>
          <TripGrid>
            {page.map((t) => (
              <TripCard key={t.id} trip={t} />
            ))}
          </TripGrid>
          <ShowMore shown={shown} total={total} noun="trips" onPress={more} />
        </>
      )}
    </Screen>
  );
}

