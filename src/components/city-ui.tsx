import { Image } from 'expo-image';
import { Link, useLocalSearchParams, type Href } from 'expo-router';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useCities } from '@/hooks/use-cities';
import { useTheme } from '@/hooks/use-theme';
import { formatDay } from '@/lib/dates';
import { gettingThere, timeLabel, typicalDay, type City, type Place, type SampleDay } from '@/lib/discover';
import { subtypeOf } from '@/lib/item-types';
import { selectUser, useStore } from '@/lib/store';
import { usePlacePhotoFor } from '@/lib/stored-place-photos';
import type { ItineraryItem } from '@/lib/types';

import { cityHref, PlacePhoto, placeHeart, placeHref, usePlaceMeta } from './place-card';
import { HeartButton } from './heart-button';
import { SaveToTrip } from './save-to-trip';
import { ThemedText } from './themed-text';
import { ErrorText } from './ui';

/** The city in the url, from public trips. */
export function useCity() {
  const { city: raw } = useLocalSearchParams<{ city: string }>();
  const key = decodeURIComponent(raw ?? '').toLowerCase();
  const { cities, loading, error } = useCities();
  return { city: cities.find((c) => c.key === key), loading, error };
}

export const thingsHref = (c: Pick<City, 'key'>) => `/places/${encodeURIComponent(c.key)}/things-to-do` as const;
export const dayTripsHref = (c: Pick<City, 'key'>) => `/places/${encodeURIComponent(c.key)}/day-trips` as const;
export const daysHref = (c: Pick<City, 'key'>) => `/places/${encodeURIComponent(c.key)}/days` as const;
export const dayHref = (d: SampleDay) => `/places/${encodeURIComponent(d.cityKey)}/days/${encodeURIComponent(d.id)}` as const;

export function CityMissing({ loading, error }: { loading: boolean; error: string | null }) {
  return (
    <>
      <ErrorText message={error} />
      {!loading && (
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="subtitle">Nothing here yet</ThemedText>
          <ThemedText themeColor="textSecondary">
            No public trips go here yet.{' '}
            <Link href="/cities">
              <ThemedText style={{ color: Accent }}>Explore other cities</ThemedText>
            </Link>
          </ThemedText>
        </View>
      )}
    </>
  );
}

/** "← Sydney" plus the page title, for the pages inside a city. */
export function SubpageHead({ city, title, note }: { city: City; title: string; note?: string }) {
  return (
    <View style={{ gap: Spacing.three }}>
      <Link href={cityHref(city)}>
        <ThemedText type="small" themeColor="textSecondary">
          ← {city.name}
        </ThemedText>
      </Link>
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="title" style={styles.pageTitle}>
          {title}
        </ThemedText>
        {note ? <ThemedText themeColor="textSecondary">{note}</ThemedText> : null}
      </View>
    </View>
  );
}

/** A section of the city page, with an optional quiet "View all" link on the right. */
export function CitySection({
  title,
  note,
  more,
  children,
}: {
  title: string;
  note?: string;
  more?: { href: Href; label: string };
  children: React.ReactNode;
}) {
  return (
    <View style={{ gap: Spacing.three, marginTop: Spacing.two }}>
      <View style={{ gap: Spacing.one }}>
        <View style={styles.sectionHead}>
          <ThemedText type="subtitle" style={[styles.sectionTitle, { flexShrink: 1 }]}>
            {title}
          </ThemedText>
          {more ? (
            <Link href={more.href}>
              <ThemedText type="smallBold" style={{ color: Accent }}>
                {more.label} →
              </ThemedText>
            </Link>
          ) : null}
        </View>
        {note ? <ThemedText themeColor="textSecondary">{note}</ThemedText> : null}
      </View>
      {children}
    </View>
  );
}

/** "How people plan it": a few numbers, then a typical day made of the most popular thing at each time. */
export function HowPeoplePlan({ city, stats }: { city: City; stats: { icon: string; value: string; label: string }[] }) {
  const theme = useTheme();
  const slots = typicalDay(city);
  return (
    <View style={{ gap: Spacing.four }}>
      {stats.length > 0 && (
        <View style={styles.stats}>
          {stats.map((s) => (
            <View key={s.label} style={[styles.stat, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText style={styles.statIcon}>{s.icon}</ThemedText>
              <ThemedText style={styles.statValue} numberOfLines={1}>
                {s.value}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {s.label}
              </ThemedText>
            </View>
          ))}
        </View>
      )}
      {slots.length > 0 && (
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="smallBold">A typical day, from the most added things to do</ThemedText>
          <View style={styles.slots}>
            {slots.map((s) => (
              <Link key={s.when} href={placeHref(s.place)} asChild>
                <Pressable style={styles.slot}>
                  <PlacePhoto place={s.place} id={s.place.key} height={120} />
                  <View style={styles.slotText}>
                    <ThemedText style={styles.slotWhen}>{s.when}</ThemedText>
                    <ThemedText style={styles.slotTitle} numberOfLines={2}>
                      {s.place.title}
                    </ThemedText>
                  </View>
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                    {s.place.trips.length} of {city.trips.length} trips
                  </ThemedText>
                </Pressable>
              </Link>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

/** A thing to do with more to go on: photo, how often it's planned, the best tip, and save. */
export function PlaceRow({ place, extra }: { place: Place; extra?: string }) {
  const theme = useTheme();
  const narrow = useWindowDimensions().width < 560;
  const tip = place.tips[0];
  const numbers = usePlaceMeta(place);
  const how = place.dayTrip ? gettingThere(place) : [];
  const meta = [
    subtypeOf(place.category, place.subtype).label,
    place.dayTrip ? place.location : undefined,
    ...numbers,
    timeLabel(place.timeOfDay),
    extra,
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <View style={[styles.row, { borderColor: theme.backgroundSelected }]}>
      <Link href={placeHref(place)} asChild>
        <Pressable style={narrow ? styles.rowPhotoFull : styles.rowPhoto}>
          <PlacePhoto place={place} id={place.key} height={narrow ? 180 : 128} />
          <HeartButton thing={placeHeart(place)} />
        </Pressable>
      </Link>
      <View style={styles.rowBody}>
        <Link href={placeHref(place)}>
          <ThemedText type="smallBold" style={{ fontSize: 17, lineHeight: 22 }}>
            {place.title}
          </ThemedText>
        </Link>
        <ThemedText type="small" themeColor="textSecondary">
          {meta}
        </ThemedText>
        {how.length > 0 && (
          <ThemedText type="small" themeColor="textSecondary">
            Getting there: {how.join(', ').toLowerCase()}
          </ThemedText>
        )}
        {tip ? (
          <ThemedText type="small" numberOfLines={2}>
            “{tip.text}”
          </ThemedText>
        ) : null}
        <SaveToTrip place={place} tip={tip?.text} />
      </View>
    </View>
  );
}

function StripPhoto({ item }: { item: ItineraryItem }) {
  const theme = useTheme();
  const photo = usePlacePhotoFor({ ...item, location: item.details.location, photoUrl: item.details.photoUrl });
  return photo ? (
    <Image source={{ uri: photo.url }} style={styles.stripPhoto} contentFit="cover" transition={200} />
  ) : (
    <View style={[styles.stripPhoto, { backgroundColor: theme.backgroundElement, alignItems: 'center', justifyContent: 'center' }]}>
      <ThemedText style={{ fontSize: 24, lineHeight: 30 }}>{subtypeOf(item.category, item.subtype).icon}</ThemedText>
    </View>
  );
}

/** A sample day as a card: a strip of its photos, its title, and whose day it was. */
export function DayPreview({ day }: { day: SampleDay }) {
  const theme = useTheme();
  const owner = useStore(selectUser(day.trip.ownerId), day.trip.ownerId);
  // The first few stops that are places (hotels and things to do), each with its own or a found photo.
  const photos = day.items.filter((i) => i.category === 'activity' || i.category === 'stay').slice(0, 3);
  return (
    <Link href={dayHref(day)} asChild>
      <Pressable style={StyleSheet.flatten([styles.dayCard, { borderColor: theme.backgroundSelected }])}>
        <View style={styles.strip}>
          {photos.length ? (
            photos.map((i) => <StripPhoto key={i.id} item={i} />)
          ) : (
            <View style={[styles.stripPhoto, { backgroundColor: theme.backgroundElement, alignItems: 'center', justifyContent: 'center' }]}>
              <ThemedText style={{ fontSize: 28, lineHeight: 34 }}>🗓️</ThemedText>
            </View>
          )}
        </View>
        <View style={{ gap: 2, padding: Spacing.three }}>
          <ThemedText type="smallBold">{day.title}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {day.items.length} stops · {formatDay(day.day)}
            {owner ? ` · ${owner.name.split(' ')[0]}` : ''}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {day.items.map((i) => i.title).join(' → ')}
          </ThemedText>
        </View>
      </Pressable>
    </Link>
  );
}

export const cityStyles = StyleSheet.create({
  sorts: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
});

const styles = StyleSheet.create({
  pageTitle: { fontSize: 34, lineHeight: 40 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: Spacing.three },
  sectionTitle: { fontSize: 24, lineHeight: 30 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  stat: { flexGrow: 1, flexBasis: 150, borderRadius: 16, padding: Spacing.three, gap: 2 },
  statIcon: { fontSize: 22, lineHeight: 28 },
  statValue: { fontSize: 20, lineHeight: 26, fontWeight: '700' },
  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  slot: { flexGrow: 1, flexBasis: 160, gap: Spacing.one },
  slotText: { position: 'absolute', left: 0, right: 0, top: 0, height: 120, justifyContent: 'flex-end', padding: Spacing.two + 2 },
  slotWhen: { color: '#ffffff', fontSize: 12, lineHeight: 16, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6, opacity: 0.9 },
  slotTitle: { color: '#ffffff', fontSize: 15, lineHeight: 19, fontWeight: '700' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three, borderBottomWidth: 1, paddingBottom: Spacing.three },
  rowPhoto: { width: 180, flexGrow: 0 },
  rowPhotoFull: { width: '100%' },
  rowBody: { flex: 1, minWidth: 220, gap: Spacing.one },
  dayCard: { flex: 1, borderWidth: 1, borderRadius: 18, overflow: 'hidden' },
  strip: { flexDirection: 'row', height: 120, gap: 2 },
  stripPhoto: { flex: 1, height: 120 },
});
