import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { CityMissing, cityStyles, PlaceRow, SubpageHead, useCity } from '@/components/city-ui';
import { FilterRow, Pill, SearchBox } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { filterPlaces, INTERESTS, PLACE_SORTS, placeMatches, type PlaceSort, type TimeOfDay } from '@/lib/discover';

const TIMES: { value: TimeOfDay; label: string }[] = [
  { value: 'morning', label: 'Morning' },
  { value: 'afternoon', label: 'Afternoon' },
  { value: 'evening', label: 'Evening' },
];

/** Every thing to do in a city, with search, interests, time of day and sorts. */
export default function ThingsToDoScreen() {
  const params = useLocalSearchParams<{ interest?: string }>();
  const { city, loading, error } = useCity();
  const [query, setQuery] = useState('');
  const [interest, setInterest] = useState<string | undefined>(params.interest);
  const [time, setTime] = useState<TimeOfDay>();
  const [tips, setTips] = useState(false);
  const [sort, setSort] = useState<PlaceSort>('added');

  if (!city) {
    return (
      <Screen>
        <CityMissing loading={loading} error={error} />
      </Screen>
    );
  }

  const interests = INTERESTS.filter((i) => city.places.some((p) => i.subtypes.includes(p.subtype)));
  const times = TIMES.filter((t) => city.places.some((p) => p.timeOfDay === t.value));
  const places = filterPlaces(city.places, interest, sort).filter(
    (p) => placeMatches(p, query) && (!time || p.timeOfDay === time) && (!tips || p.tips.length > 0),
  );
  const filtered = !!(query || interest || time || tips);

  return (
    <Screen>
      <SubpageHead
        city={city}
        title={`Things to do in ${city.name}`}
        note={`${city.places.length} places travellers put in their trips, ranked by how many include them.`}
      />

      <View style={{ gap: Spacing.three }}>
        <SearchBox value={query} onChange={setQuery} placeholder="Search names and tips" />
        <FilterRow>
          <Pill label="Everything" selected={!interest} onPress={() => setInterest(undefined)} />
          {interests.map((i) => (
            <Pill key={i.label} label={i.label} selected={interest === i.label} onPress={() => setInterest(interest === i.label ? undefined : i.label)} />
          ))}
        </FilterRow>
        <FilterRow>
          <Pill label="Any time" selected={!time} onPress={() => setTime(undefined)} />
          {times.map((t) => (
            <Pill key={t.value} label={t.label} selected={time === t.value} onPress={() => setTime(time === t.value ? undefined : t.value)} />
          ))}
          <Pill label="Has tips" selected={tips} onPress={() => setTips(!tips)} />
        </FilterRow>
        <View style={cityStyles.sorts}>
          {PLACE_SORTS.map((o) => (
            <Pressable key={o.value} onPress={() => setSort(o.value)} hitSlop={6}>
              <ThemedText type="small" themeColor={sort === o.value ? 'text' : 'textSecondary'} style={sort === o.value ? { fontWeight: '600' } : undefined}>
                {o.label}
              </ThemedText>
            </Pressable>
          ))}
          <ThemedText type="small" themeColor="textSecondary" style={{ marginLeft: 'auto' }}>
            {places.length} {places.length === 1 ? 'place' : 'places'}
          </ThemedText>
        </View>
      </View>

      {places.length === 0 ? (
        <View style={{ gap: Spacing.two }}>
          <ThemedText themeColor="textSecondary">Nothing like that in {city.name} trips yet.</ThemedText>
          {filtered && (
            <Pressable
              onPress={() => {
                setQuery('');
                setInterest(undefined);
                setTime(undefined);
                setTips(false);
              }}>
              <ThemedText type="smallBold">Clear filters</ThemedText>
            </Pressable>
          )}
        </View>
      ) : (
        <View style={{ gap: Spacing.three }}>
          {places.map((p) => (
            <PlaceRow key={p.key} place={p} />
          ))}
        </View>
      )}
    </Screen>
  );
}
