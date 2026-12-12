import { Image } from 'expo-image';
import { Link, router, useLocalSearchParams, usePathname, type Href } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useCityTrips } from '@/hooks/use-cities';
import { useTheme } from '@/hooks/use-theme';
import { formatDay } from '@/lib/dates';
import type { LinkSource } from '@/lib/affiliate';
import { hasAlternatives, planDay, type PlannedSlot } from '@/lib/day-planner';
import { cityKeyFromParam, citySlug, gettingThere, timeLabel, type City, type Place, type SampleDay } from '@/lib/discover';
import type { LatLng } from '@/lib/geocode';
import { usePlaceCoords } from '@/lib/place-coords';
import { formatShortDistance, formatTime, usePrefsVersion } from '@/lib/prefs';
import { subtypeOf } from '@/lib/item-types';
import { selectCurrentUser, selectUser, useStore } from '@/lib/store';
import { usePlacePhotoFor } from '@/lib/stored-place-photos';
import type { ItineraryItem } from '@/lib/types';

import { BookLinks } from './book-links';
import { cityHref, PlacePhoto, placeHeart, placeHref, placeLink, usePlaceMeta } from './place-card';
import { HeartButton } from './heart-button';
import { SaveToTrip } from './save-to-trip';
import { ThemedText } from './themed-text';
import { ErrorText } from './ui';

/** The city in the url, from the public trips that go there. */
export function useCity() {
  const { city: raw } = useLocalSearchParams<{ city: string }>();
  const { cities, loading, error } = useCityTrips(raw);
  const key = cityKeyFromParam(raw, cities);
  const city = cities.find((c) => c.key === key);
  useCanonicalCity(raw, city?.key);
  return { city, loading, error };
}

/** Swaps an old city link ("san%20diego") for the clean one ("san-diego") once we know the city. */
export function useCanonicalCity(raw: string | undefined, key: string | undefined) {
  const pathname = usePathname();
  useEffect(() => {
    if (!key || !raw) return;
    const clean = citySlug(key);
    if (raw === clean || safeDecode(raw) === safeDecode(clean)) return;
    const parts = pathname.split('/');
    if (parts[1] !== 'places' || !parts[2]) return;
    parts[2] = clean;
    const search = Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.search : '';
    router.replace(`${parts.join('/')}${search}` as Href);
  }, [raw, key, pathname]);
}

function safeDecode(s: string) {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

export const thingsHref = (c: Pick<City, 'key'>) => `/places/${citySlug(c.key)}/things-to-do` as const;
export const dayTripsHref = (c: Pick<City, 'key'>) => `/places/${citySlug(c.key)}/day-trips` as const;
export const daysHref = (c: Pick<City, 'key'>) => `/places/${citySlug(c.key)}/days` as const;
export const staysHref = (c: Pick<City, 'key'>) => `/places/${citySlug(c.key)}/stays` as const;
export const listsHref = (c: Pick<City, 'key'>) => `/places/${citySlug(c.key)}/lists` as const;
export const tripsHref = (c: Pick<City, 'key'>) => `/places/${citySlug(c.key)}/trips` as const;
export const dayHref = (d: SampleDay) => `/places/${citySlug(d.cityKey)}/days/${encodeURIComponent(d.id)}` as const;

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

/** "How people plan it": a few numbers, then a typical day the reader can reshuffle. */
export function HowPeoplePlan({ city, stats }: { city: City; stats: { icon: string; value: string; label: string }[] }) {
  const theme = useTheme();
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
      <TypicalDay city={city} />
    </View>
  );
}

/**
 * A typical day: morning, afternoon, evening and a day out, picked to suit the time of day, to sit near
 * each other, and to match the reader's travel styles. "New ideas" draws another batch.
 */
export function TypicalDay({ city }: { city: City }) {
  const theme = useTheme();
  usePrefsVersion();
  const user = useStore(selectCurrentUser);
  const styles_ = user?.travelStyles ?? NO_STYLES;
  const [batch, setBatch] = useState<{ seed: number; avoid: string[] }>({ seed: 0, avoid: [] });
  // Look up where the most likely picks are, so later batches can keep the day in one part of town.
  const candidates = useMemo(() => city.places.slice(0, 14).map((p) => ({ key: p.key, name: p.title, town: p.location })), [city]);
  const found = usePlaceCoords(candidates);
  // Only use coordinates known when this batch was drawn, so the cards don't reshuffle as lookups land.
  const known = () => {
    const out: Record<string, LatLng | null> = {};
    for (const [k, v] of Object.entries(found)) if (v !== undefined) out[k] = v?.at ?? null;
    return out;
  };
  const [where, setWhere] = useState<Record<string, LatLng | null>>(known);
  const slots = useMemo(
    () => planDay(city, { styles: styles_, seed: batch.seed, avoid: batch.avoid, where }),
    [city, styles_, batch, where],
  );
  if (!slots.length) return null;
  const refresh = () => {
    setWhere(known());
    setBatch((b) => ({ seed: b.seed + 1, avoid: slots.map((s) => s.place.key) }));
  };
  const note = styles_.length
    ? `Picked for you: ${styles_.slice(0, 3).join(', ')}${styles_.length > 3 ? ' and more' : ''}`
    : 'What travellers do here, at the time they do it';
  return (
    <View style={{ gap: Spacing.two }}>
      <View style={styles.dayHead}>
        <View style={{ flexShrink: 1 }}>
          <ThemedText type="smallBold">A typical day</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {note}
            {!styles_.length && user ? (
              <>
                {' · '}
                <Link href="/profile/edit">
                  <ThemedText type="small" style={{ color: Accent }}>
                    Add your travel styles
                  </ThemedText>
                </Link>
              </>
            ) : null}
          </ThemedText>
        </View>
        {hasAlternatives(city) && (
          <Pressable
            onPress={refresh}
            accessibilityRole="button"
            accessibilityLabel="Show a different day"
            style={({ pressed }) => [styles.refresh, { borderColor: theme.backgroundSelected }, pressed && { opacity: 0.6 }]}>
            <ThemedText type="small" style={{ fontWeight: '600' }}>
              ↻ New ideas
            </ThemedText>
          </Pressable>
        )}
      </View>
      <View style={styles.slots}>
        {slots.map((s) => (
          <DaySlotCard key={s.when} slot={s} city={city} />
        ))}
      </View>
    </View>
  );
}

const NO_STYLES: string[] = [];

function DaySlotCard({ slot: s, city }: { slot: PlannedSlot; city: City }) {
  const when = s.when === 'Day out' ? 'Day out' : `${s.when} · ${formatTime(s.time)}`;
  const reason = s.km !== undefined && s.km < 3 ? (s.km < 1 ? 'A short walk from the last stop' : `${formatShortDistance(s.km)} from the last stop`) : s.why[0];
  return (
    <Link href={placeHref(s.place)} asChild>
      <Pressable style={styles.slot}>
        <View>
          <PlacePhoto place={s.place} id={s.place.key} height={130} />
          <View style={styles.slotText}>
            <ThemedText style={styles.slotWhen}>{when}</ThemedText>
            <ThemedText style={styles.slotTitle} numberOfLines={2}>
              {s.place.title}
            </ThemedText>
          </View>
          <HeartButton thing={placeHeart(s.place)} />
        </View>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {[s.place.dayTrip ? s.place.location : null, `In ${s.place.trips.length} of ${city.trips.length} trips`].filter(Boolean).join(' · ')}
        </ThemedText>
        {reason ? (
          <ThemedText type="small" style={{ color: Accent }} numberOfLines={1}>
            {reason}
          </ThemedText>
        ) : null}
      </Pressable>
    </Link>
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

/**
 * A compact card for the "View all" grids: photo with the name over it and a heart, one line of numbers,
 * the best tip, and Add to trip. `kicker` sits above the name (e.g. "Museum"), `extra` under the numbers.
 */
export function ThingCard({
  place,
  kicker,
  meta,
  extra,
  highlight,
  onHover,
  book,
  cost,
}: {
  place: Place;
  kicker?: string;
  meta?: string;
  extra?: React.ReactNode;
  highlight?: boolean;
  onHover?: (on: boolean) => void;
  /** A quiet booking link beside Add to trip, e.g. "See prices". */
  book?: { label: string; url: string; source: LinkSource };
  /** What it costs, e.g. "Usually free" or "$$" (src/lib/thing-filters.ts). */
  cost?: string;
}) {
  const numbers = usePlaceMeta(place);
  const tip = place.tips[0];
  const line = meta ?? [...numbers, cost, timeLabel(place.timeOfDay)].filter(Boolean).join(' · ');
  return (
    <View
      style={[styles.thing, highlight && { transform: [{ translateY: -2 }] }]}
      {...({ onMouseEnter: () => onHover?.(true), onMouseLeave: () => onHover?.(false) } as object)}>
      <Link href={placeLink(place)} asChild>
        <Pressable>
          <View style={highlight ? { borderRadius: 18, boxShadow: `0 0 0 3px ${Accent}` } as object : undefined}>
            <PlacePhoto place={place} id={place.key} height={150} />
          </View>
          <View style={styles.thingText}>
            {kicker ? <ThemedText style={styles.slotWhen}>{kicker}</ThemedText> : null}
            <ThemedText style={styles.thingTitle} numberOfLines={2}>
              {place.title}
            </ThemedText>
          </View>
          <HeartButton thing={placeHeart(place)} />
        </Pressable>
      </Link>
      {line ? (
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {line}
        </ThemedText>
      ) : null}
      {extra}
      {tip ? (
        <ThemedText type="small" numberOfLines={2} style={{ fontStyle: 'italic' }}>
          “{tip.text}”
        </ThemedText>
      ) : null}
      <View style={styles.thingActions}>
        <SaveToTrip place={place} tip={tip?.text} />
        {book ? <BookLinks links={[book]} source={book.source} /> : null}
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
  slot: { flexGrow: 1, flexBasis: 150, maxWidth: '100%', gap: Spacing.one },
  thing: { gap: 4 },
  thingActions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', columnGap: Spacing.four, rowGap: Spacing.one },
  thingText: { position: 'absolute', left: 0, right: 0, top: 0, height: 150, justifyContent: 'flex-end', padding: Spacing.two + 4 },
  thingTitle: { color: '#ffffff', fontSize: 16, lineHeight: 20, fontWeight: '700' },
  dayHead: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: Spacing.three },
  refresh: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: 6 },
  slotText: { position: 'absolute', left: 0, right: 0, top: 0, height: 130, justifyContent: 'flex-end', padding: Spacing.two + 2 },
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
