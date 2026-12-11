import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { CityMissing, dayHref, SubpageHead, useCity } from '@/components/city-ui';
import { FilterBar, MultiSelect, ShowMore, usePaging } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDay } from '@/lib/dates';
import { INTERESTS, type SampleDay } from '@/lib/discover';
import { subtypeOf } from '@/lib/item-types';
import { formatTime, usePrefsVersion } from '@/lib/prefs';
import { selectUser, useStore } from '@/lib/store';
import { usePlacePhotoFor } from '@/lib/stored-place-photos';
import type { ItineraryItem } from '@/lib/types';

type Sort = 'full' | 'liked' | 'light';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'full', label: 'Fullest first' },
  { value: 'light', label: 'Easy-going first' },
  { value: 'liked', label: 'Most liked trips' },
];
type Kind = 'first' | 'city' | 'out';
const KINDS: { value: Kind; label: string }[] = [
  { value: 'first', label: 'A first day' },
  { value: 'city', label: 'A day in the city' },
  { value: 'out', label: 'A day out' },
];
const kindOf = (d: SampleDay): Kind => (d.title.startsWith('A day out') ? 'out' : d.title.startsWith('A first day') ? 'first' : 'city');
const PACE = [
  { value: 'easy', label: 'Easy (2 to 3 stops)' },
  { value: 'busy', label: 'Busy (4 or more)' },
];

/** Every day travellers planned in a city, as timeline cards you can scan hour by hour. */
export default function SampleDaysScreen() {
  const { city, loading, error } = useCity();
  const [kind, setKind] = useState<Kind[]>([]);
  const [interest, setInterest] = useState<string[]>([]);
  const [pace, setPace] = useState<string[]>([]);
  const [sort, setSort] = useState<Sort>('full');
  const all = city?.days ?? [];
  const subtypes = INTERESTS.filter((i) => interest.includes(i.label)).flatMap((i) => i.subtypes);
  const days = all
    .filter(
      (d) =>
        (!kind.length || kind.includes(kindOf(d))) &&
        (!subtypes.length || d.items.some((i) => subtypes.includes(i.subtype))) &&
        (!pace.length || pace.includes(d.items.length >= 4 ? 'busy' : 'easy')),
    )
    .sort((a, b) =>
      sort === 'light'
        ? a.items.length - b.items.length
        : sort === 'liked'
          ? b.trip.likes + b.trip.copies * 3 - (a.trip.likes + a.trip.copies * 3)
          : b.items.length - a.items.length,
    );
  const { page, more, shown, total } = usePaging(days, `${kind}|${interest}|${pace}|${sort}`, 24);

  if (!city) {
    return (
      <Screen>
        <CityMissing loading={loading} error={error} />
      </Screen>
    );
  }
  const filtered = !!(kind.length || interest.length || pace.length);
  const interests = INTERESTS.filter((i) => all.some((d) => d.items.some((it) => i.subtypes.includes(it.subtype))));

  return (
    <Screen>
      <SubpageHead city={city} title={`Days in ${city.name}`} note={`${all.length} real days from travellers' itineraries, hour by hour. Add any of them to your trip.`} />
      <View style={{ zIndex: 5 }}>
        <FilterBar
          count={days.length}
          noun={['day', 'days']}
          onClear={
            filtered
              ? () => {
                  setKind([]);
                  setInterest([]);
                  setPace([]);
                }
              : undefined
          }
          sorts={SORTS}
          sort={sort}
          onSort={setSort}>
          <MultiSelect label="Kind of day" values={kind} options={KINDS.filter((k) => all.some((d) => kindOf(d) === k.value))} onChange={setKind} />
          <MultiSelect label="Includes" values={interest} options={interests.map((i) => ({ value: i.label, label: i.label }))} onChange={setInterest} />
          <MultiSelect label="Pace" values={pace} options={PACE} onChange={setPace} />
        </FilterBar>
      </View>
      {days.length === 0 ? (
        <ThemedText themeColor="textSecondary">No days like that yet.</ThemedText>
      ) : (
        <>
          <Grid minWidth={320} max={3} rowGap={Spacing.three}>
            {page.map((d) => (
              <DayTimeline key={d.id} day={d} />
            ))}
          </Grid>
          <ShowMore shown={shown} total={total} noun="days" onPress={more} />
        </>
      )}
    </Screen>
  );
}

const STOPS = 5;

/** A day as a card: who and when, then each stop down a line with its time and a small photo. */
function DayTimeline({ day }: { day: SampleDay }) {
  const theme = useTheme();
  usePrefsVersion();
  const owner = useStore(selectUser(day.trip.ownerId), day.trip.ownerId);
  const stops = day.items.slice(0, STOPS);
  const rest = day.items.length - stops.length;
  return (
    <Link href={dayHref(day)} asChild>
      <Pressable style={StyleSheet.flatten([styles.card, { borderColor: theme.backgroundSelected }])}>
        <View style={styles.head}>
          {owner ? <Avatar user={owner} size={32} /> : null}
          <View style={{ flex: 1 }}>
            <ThemedText type="smallBold" numberOfLines={1}>
              {day.title}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {formatDay(day.day)}
              {owner ? ` · ${owner.name.split(' ')[0]}` : ''} · {day.trip.title}
            </ThemedText>
          </View>
        </View>
        <View>
          {stops.map((item, i) => (
            <Stop key={item.id} item={item} last={i === stops.length - 1 && !rest} />
          ))}
          {rest > 0 && (
            <ThemedText type="small" themeColor="textSecondary" style={{ marginLeft: 76 }}>
              + {rest} more
            </ThemedText>
          )}
        </View>
        <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
          See the day →
        </ThemedText>
      </Pressable>
    </Link>
  );
}

function Stop({ item, last }: { item: ItineraryItem; last: boolean }) {
  const theme = useTheme();
  const photo = usePlacePhotoFor({ ...item, location: item.details.location, photoUrl: item.details.photoUrl });
  const kind = subtypeOf(item.category, item.subtype);
  return (
    <View style={styles.stop}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.time}>
        {item.time ? formatTime(item.time) : ''}
      </ThemedText>
      <View style={styles.rail}>
        <View style={[styles.dot, { backgroundColor: Accent }]} />
        {!last && <View style={[styles.line, { backgroundColor: theme.backgroundSelected }]} />}
      </View>
      <View style={styles.stopBody}>
        {photo ? (
          <Image source={{ uri: photo.url }} style={styles.thumb} contentFit="cover" />
        ) : (
          <View style={[styles.thumb, { backgroundColor: theme.backgroundElement, alignItems: 'center', justifyContent: 'center' }]}>
            <ThemedText style={{ fontSize: 18, lineHeight: 22 }}>{kind.icon}</ThemedText>
          </View>
        )}
        <View style={{ flex: 1 }}>
          <ThemedText type="small" style={{ fontWeight: '600' }} numberOfLines={1}>
            {item.title}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ fontSize: 12 }}>
            {kind.label}
          </ThemedText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 18, padding: Spacing.three, gap: Spacing.three, height: '100%' },
  head: { flexDirection: 'row', gap: Spacing.two, alignItems: 'center' },
  stop: { flexDirection: 'row', alignItems: 'stretch', minHeight: 54 },
  time: { width: 56, textAlign: 'right', fontSize: 12, paddingTop: 2 },
  rail: { width: 20, alignItems: 'center' },
  dot: { width: 9, height: 9, borderRadius: 5, marginTop: 6 },
  line: { width: 2, flex: 1, marginTop: 2 },
  stopBody: { flex: 1, flexDirection: 'row', gap: Spacing.two, paddingBottom: Spacing.two },
  thumb: { width: 44, height: 44, borderRadius: 10 },
});
