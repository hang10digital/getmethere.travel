import { Link } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { CityMissing, dayHref, StopThumb, SubpageHead, useCity } from '@/components/city-ui';
import { FilterBar, MultiSelect, ShowMore, usePaging } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDay } from '@/lib/dates';
import { type SampleDay } from '@/lib/discover';
import { dayStop, type DayStop } from '@/lib/day-stops';
import { KINDS } from '@/lib/thing-kinds';
import { formatTime, usePrefsVersion } from '@/lib/prefs';
import { selectUser, useStore } from '@/lib/store';

type Sort = 'liked' | 'full' | 'light';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'liked', label: 'Most liked trips' },
  { value: 'full', label: 'Fullest first' },
  { value: 'light', label: 'Easy-going first' },
];
type Kind = 'first' | 'city' | 'out';
const DAY_KINDS: { value: Kind; label: string }[] = [
  { value: 'first', label: 'A first day' },
  { value: 'city', label: 'A day in the city' },
  { value: 'out', label: 'A day out' },
];
/** A day out of town, the first day of a trip here, or another day in the city. */
function kindsOf(days: SampleDay[]): Map<string, Kind> {
  const firstOf = new Map<string, string>();
  for (const d of days) if (!firstOf.has(d.trip.id) || d.day < firstOf.get(d.trip.id)!) firstOf.set(d.trip.id, d.day);
  return new Map(days.map((d) => [d.id, d.title.startsWith('A day out') ? 'out' : firstOf.get(d.trip.id) === d.day ? 'first' : 'city']));
}
const paceOf = (d: SampleDay) => (d.items.length <= 3 ? 'easy' : d.items.length >= 6 ? 'packed' : 'full');
const PACE = [
  { value: 'easy', label: 'Easy (2 or 3 stops)' },
  { value: 'full', label: 'Full (4 or 5)' },
  { value: 'packed', label: 'Packed (6 or more)' },
];

/** Every day travellers planned in a city, as timeline cards you can scan hour by hour. */
export default function SampleDaysScreen() {
  const { city, loading, error } = useCity();
  const [kind, setKind] = useState<Kind[]>([]);
  const [interest, setInterest] = useState<string[]>([]);
  const [pace, setPace] = useState<string[]>([]);
  const [sort, setSort] = useState<Sort>('liked');
  const all = useMemo(() => city?.days ?? [], [city]);
  const cityName = city?.name ?? '';
  const kinds = useMemo(() => kindsOf(all), [all]);
  // Which kinds of place each day has ("Beaches & coast", "Bars & cocktails"), as on Things to do.
  const has = useMemo(() => new Map(all.map((d) => [d.id, new Set(d.items.map((i) => dayStop(i, cityName).kind))])), [all, cityName]);
  const days = all
    .filter(
      (d) =>
        (!kind.length || kind.includes(kinds.get(d.id)!)) &&
        (!interest.length || interest.some((k) => has.get(d.id)!.has(k))) &&
        (!pace.length || pace.includes(paceOf(d))),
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
  const counts = new Map<string, number>();
  for (const set of has.values()) for (const k of set) counts.set(k, (counts.get(k) ?? 0) + 1);
  const interests = KINDS.filter((k) => counts.has(k.value)).sort((a, b) => counts.get(b.value)! - counts.get(a.value)!);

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
          <MultiSelect label="Kind of day" values={kind} options={DAY_KINDS.filter((k) => all.some((d) => kinds.get(d.id) === k.value))} onChange={setKind} />
          <MultiSelect label="Includes" values={interest} options={interests.map((k) => ({ value: k.value, label: k.label, hint: `${counts.get(k.value)} days` }))} onChange={setInterest} />
          <MultiSelect label="Pace" values={pace} options={PACE.filter((p) => all.some((d) => paceOf(d) === p.value))} onChange={setPace} />
        </FilterBar>
      </View>
      {days.length === 0 ? (
        <ThemedText themeColor="textSecondary">No days like that yet.</ThemedText>
      ) : (
        <>
          <Grid minWidth={320} max={3} rowGap={Spacing.three}>
            {page.map((d) => (
              <DayTimeline key={d.id} day={d} cityName={city.name} />
            ))}
          </Grid>
          <ShowMore shown={shown} total={total} noun="days" onPress={more} />
        </>
      )}
    </Screen>
  );
}

const STOPS = 7;

/** A day as a card: who and when, then each stop down a line with its time and a small photo. */
function DayTimeline({ day, cityName }: { day: SampleDay; cityName: string }) {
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
              {[formatDay(day.day), `${day.items.length} stops`, owner?.name.split(' ')[0]].filter(Boolean).join(' · ')}
            </ThemedText>
          </View>
        </View>
        <View>
          {stops.map((item, i) => (
            <Stop key={item.id} stop={dayStop(item, cityName)} last={i === stops.length - 1 && !rest} />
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

function Stop({ stop, last }: { stop: DayStop; last: boolean }) {
  const theme = useTheme();
  const item = stop.item;
  return (
    <View style={styles.stop}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.time}>
        {item.time ? formatTime(item.time) : ''}
      </ThemedText>
      <View style={styles.rail}>
        <View style={[styles.dot, stop.idea ? { borderWidth: 1.5, borderColor: Accent } : { backgroundColor: Accent }]} />
        {!last && <View style={[styles.line, { backgroundColor: theme.backgroundSelected }]} />}
      </View>
      <View style={styles.stopBody}>
        <StopThumb stop={stop} width={44} height={44} />
        <View style={{ flex: 1 }}>
          <ThemedText type="small" style={{ fontWeight: '600' }} numberOfLines={1}>
            {stop.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ fontSize: 12 }}>
            {stop.doing ? `${stop.doing} · ${stop.label}` : stop.label}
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
});
