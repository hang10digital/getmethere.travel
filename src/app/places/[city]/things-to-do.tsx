import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { BookLinks } from '@/components/book-links';
import { CityMissing, SubpageHead, ThingCard, useCity } from '@/components/city-ui';
import { FilterBar, MultiSelect, SearchBox, ShowMore, usePaging } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { audioToursUrl, ticketsUrl } from '@/lib/affiliate';
import { INTERESTS, placeMatches, type Place, type PlaceSort, type TimeOfDay } from '@/lib/discover';
import { subtypeOf } from '@/lib/item-types';

const TIMES: { value: TimeOfDay; label: string }[] = [
  { value: 'morning', label: 'Morning' },
  { value: 'afternoon', label: 'Afternoon' },
  { value: 'evening', label: 'Evening' },
];
const SORTS: { value: PlaceSort; label: string }[] = [
  { value: 'added', label: 'Most added' },
  { value: 'time', label: 'Time of day' },
  { value: 'az', label: 'A to Z' },
];
const TIME_ORDER: Record<string, number> = { morning: 0, afternoon: 1, evening: 2, 'full day': 3 };

/** Every thing to do in a city: search, one filter bar, and a dense photo grid. */
export default function ThingsToDoScreen() {
  const params = useLocalSearchParams<{ interest?: string }>();
  const { city, loading, error } = useCity();
  const [query, setQuery] = useState('');
  const [interest, setInterest] = useState<string[]>(params.interest ? [params.interest] : []);
  const [time, setTime] = useState<TimeOfDay[]>([]);
  const [extras, setExtras] = useState<string[]>([]);
  const [sort, setSort] = useState<PlaceSort>('added');

  const subtypes = INTERESTS.filter((i) => interest.includes(i.label)).flatMap((i) => i.subtypes);
  const all = city?.places ?? [];
  const places = all
    .filter(
      (p) =>
        placeMatches(p, query) &&
        (!subtypes.length || subtypes.includes(p.subtype)) &&
        (!time.length || (p.timeOfDay && time.includes(p.timeOfDay))) &&
        (!extras.includes('tips') || p.tips.length > 0) &&
        (!extras.includes('popular') || p.trips.length > 1),
    )
    .sort(sorter(sort));
  const { page, more, shown, total } = usePaging(places, `${query}|${interest}|${time}|${extras}|${sort}`, 24);

  if (!city) {
    return (
      <Screen>
        <CityMissing loading={loading} error={error} />
      </Screen>
    );
  }

  const interests = INTERESTS.filter((i) => all.some((p) => i.subtypes.includes(p.subtype)));
  const times = TIMES.filter((t) => all.some((p) => p.timeOfDay === t.value));
  const filtered = !!(query || interest.length || time.length || extras.length);
  const clear = () => {
    setQuery('');
    setInterest([]);
    setTime([]);
    setExtras([]);
  };

  return (
    <Screen>
      <SubpageHead city={city} title={`Things to do in ${city.name}`} note={`${all.length} places travellers put in their trips.`} />
      <BookLinks
        source="city"
        style={{ marginTop: -Spacing.two }}
        links={[
          { label: `Tickets and attractions in ${city.name}`, url: ticketsUrl(city.name) },
          { label: 'Audio tours', url: audioToursUrl(city.name) },
        ]}
      />

      <View style={{ gap: Spacing.three, zIndex: 5 }}>
        <SearchBox value={query} onChange={setQuery} placeholder="Search names and tips" />
        <FilterBar count={places.length} noun={['place', 'places']} onClear={filtered ? clear : undefined} sorts={SORTS} sort={sort} onSort={setSort}>
          <MultiSelect
            label="Type"
            values={interest}
            options={interests.map((i) => ({ value: i.label, label: i.label, hint: `${all.filter((p) => i.subtypes.includes(p.subtype)).length} places` }))}
            onChange={setInterest}
          />
          <MultiSelect label="Time of day" values={time} options={times} onChange={setTime} />
          <MultiSelect
            label="More"
            values={extras}
            options={[
              { value: 'popular', label: 'In more than one trip' },
              { value: 'tips', label: 'Has travellers’ tips' },
            ]}
            onChange={setExtras}
          />
        </FilterBar>
      </View>

      {places.length === 0 ? (
        <View style={{ gap: Spacing.two }}>
          <ThemedText themeColor="textSecondary">Nothing like that in {city.name} trips yet.</ThemedText>
          <Pressable onPress={clear}>
            <ThemedText type="smallBold" style={{ color: Accent }}>
              Clear filters
            </ThemedText>
          </Pressable>
        </View>
      ) : (
        <>
          <Grid minWidth={220} max={4} rowGap={Spacing.four}>
            {page.map((p) => (
              <ThingCard key={p.key} place={p} kicker={subtypeOf(p.category, p.subtype).label} />
            ))}
          </Grid>
          <ShowMore shown={shown} total={total} noun="places" onPress={more} />
        </>
      )}
    </Screen>
  );
}

function sorter(sort: PlaceSort) {
  if (sort === 'az') return (a: Place, b: Place) => a.title.localeCompare(b.title);
  if (sort === 'time') return (a: Place, b: Place) => (TIME_ORDER[a.timeOfDay ?? ''] ?? 4) - (TIME_ORDER[b.timeOfDay ?? ''] ?? 4) || (a.usualTime ?? '').localeCompare(b.usualTime ?? '');
  return () => 0; // buildCities already ranks by how many trips include them
}
