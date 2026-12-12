import { Link, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { CityMissing, dayHref, daysHref, useCity } from '@/components/city-ui';
import { cityHref, Photo, PlacePhoto } from '@/components/place-card';
import { usePlacePhotoFor } from '@/lib/stored-place-photos';
import { SaveToTrip } from '@/components/save-to-trip';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDay } from '@/lib/dates';
import { cityKeyOf, citySlug, placeId } from '@/lib/discover';
import { subtypeOf } from '@/lib/item-types';
import { selectUser, useStore } from '@/lib/store';
import type { ItineraryItem } from '@/lib/types';
import { formatTime } from '@/lib/prefs';

/** The day's own photo, or the first stop's photo. */
function DayHero({ day }: { day: { id: string; photoUrl?: string; items: ItineraryItem[] } }) {
  const first = day.items.find((i) => i.category === 'activity' || i.category === 'stay');
  const found = usePlacePhotoFor(first ? { ...first, location: first.details.location, photoUrl: first.details.photoUrl } : null);
  return <Photo id={day.id} url={day.photoUrl ?? found?.url} icon="🗓️" height={260} />;
}

/** One traveller's day in a city, hour by hour, with photos and tips. Save the whole day to your trip. */
export default function SampleDayScreen() {
  const { day: raw } = useLocalSearchParams<{ day: string }>();
  const id = decodeURIComponent(raw ?? '');
  const { city, loading, error } = useCity();
  const day = city?.days.find((d) => d.id === id);
  const owner = useStore(selectUser(day?.trip.ownerId ?? ''), day?.trip.ownerId ?? '');

  if (!city || !day) {
    return (
      <Screen>
        <CityMissing loading={loading} error={error} />
      </Screen>
    );
  }

  const others = city.days.filter((d) => d.id !== day.id).slice(0, 4);
  const who = owner ? owner.name.split(' ')[0] : 'a traveller';

  return (
    <Screen>
      <Link href={cityHref(city)}>
        <ThemedText type="small" themeColor="textSecondary">
          ← {city.name}
        </ThemedText>
      </Link>

      <View>
        <DayHero day={day} />
        <View style={styles.heroText}>
          <ThemedText style={styles.kicker}>
            {formatDay(day.day)} · {day.items.length} stops
          </ThemedText>
          <ThemedText style={styles.heroTitle}>{day.title}</ThemedText>
        </View>
      </View>

      <View style={styles.bar}>
        <ThemedText type="small" themeColor="textSecondary" style={{ flexShrink: 1 }}>
          From{' '}
          <Link href={`/trips/${day.trip.id}`}>
            <ThemedText type="small" style={{ color: Accent }}>
              {day.trip.title}
            </ThemedText>
          </Link>{' '}
          by {who}
        </ThemedText>
        <SaveToTrip
          label="+ Add this day to a trip"
          places={day.items.map((i) => ({
            title: i.title,
            category: i.category,
            subtype: i.subtype,
            location: i.details.location ?? city.name,
            photoUrl: i.details.photoUrl,
            tip: i.details.notes,
          }))}
        />
      </View>

      <View>
        {day.items.map((item, n) => (
          <Stop key={item.id} item={item} cityKey={city.key} last={n === day.items.length - 1} />
        ))}
      </View>

      {others.length > 0 && (
        <View style={{ gap: Spacing.two, marginTop: Spacing.two }}>
          <ThemedText type="smallBold">More days in {city.name}</ThemedText>
          {others.map((d) => (
            <Link key={d.id} href={dayHref(d)}>
              <ThemedText type="small" themeColor="textSecondary">
                {d.title} · {d.items.length} stops →
              </ThemedText>
            </Link>
          ))}
          {city.days.length > others.length + 1 && (
            <Link href={daysHref(city)}>
              <ThemedText type="small" style={{ color: Accent }}>
                All {city.days.length} days →
              </ThemedText>
            </Link>
          )}
        </View>
      )}
    </Screen>
  );
}

/** A stop on the day: time on a line down the left, then the photo, name and tip. */
function Stop({ item, cityKey, last }: { item: ItineraryItem; cityKey: string; last: boolean }) {
  const theme = useTheme();
  const type = subtypeOf(item.category, item.subtype);
  const where = cityKeyOf(item.details.location);
  const elsewhere = where && where !== cityKey;
  const href = `/places/${citySlug(cityKey)}/${placeId(item.title)}` as const;
  return (
    <View style={styles.stop}>
      <View style={styles.rail}>
        <ThemedText type="smallBold">{formatTime(item.time)}</ThemedText>
        <View style={[styles.dot, { backgroundColor: Accent }]} />
        {!last && <View style={[styles.line, { backgroundColor: theme.backgroundSelected }]} />}
      </View>
      <View style={styles.stopBody}>
        {item.category === 'activity' || item.category === 'stay' || item.details.photoUrl ? (
          <Link href={href}>
            <View style={{ width: '100%' }}>
              <PlacePhoto place={{ ...item, location: item.details.location, photoUrl: item.details.photoUrl }} id={item.id} height={170} />
            </View>
          </Link>
        ) : null}
        <Link href={href}>
          <ThemedText type="smallBold" style={{ fontSize: 17, lineHeight: 22 }}>
            {type.icon} {item.title}
          </ThemedText>
        </Link>
        <ThemedText type="small" themeColor="textSecondary">
          {[type.label, elsewhere ? item.details.location : undefined].filter(Boolean).join(' · ')}
        </ThemedText>
        {item.details.notes ? <ThemedText type="small">“{item.details.notes}”</ThemedText> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, gap: 2 },
  heroTitle: { color: '#ffffff', fontSize: 32, lineHeight: 38, fontWeight: '800' },
  kicker: { color: '#ffffff', fontSize: 14, fontWeight: '600', opacity: 0.92 },
  bar: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: Spacing.three },
  stop: { flexDirection: 'row', gap: Spacing.three },
  rail: { width: 72, alignItems: 'center', gap: Spacing.one },
  dot: { width: 10, height: 10, borderRadius: 5 },
  line: { width: 2, flex: 1, minHeight: 20 },
  stopBody: { flex: 1, gap: Spacing.one, paddingBottom: Spacing.four },
});
