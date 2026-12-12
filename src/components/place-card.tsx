import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, coverGradient, Spacing } from '@/constants/theme';
import { openPartner } from '@/lib/affiliate';
import { placeTickets } from '@/lib/place-booking';
import { cityKeyOf, citySlug, itemIsListed, placeId, placeKeyOf, timeLabel, type City, type Place } from '@/lib/discover';
import { itemPlaceName } from '@/lib/plan-kind';
import { subtypeOf } from '@/lib/item-types';
import { usePlacePhotoFor, type PhotoSubject } from '@/lib/stored-place-photos';
import type { ItineraryItem } from '@/lib/types';
import { useCityCover } from '@/lib/city-photos';
import type { CitySummary } from '@/lib/explore-index';

import { HeartButton, useThingStats } from './heart-button';
import { ThemedText } from './themed-text';
import { Grid } from './ui';

/** A photo, or a colour gradient with an icon when there's no photo yet, with a dark fade for text. */
export function Photo({ id, url, icon, height }: { id: string; url?: string; icon: string; height: number }) {
  return (
    <View style={[styles.photo, { height }]}>
      <LinearGradient colors={coverGradient(id)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.fallback}>
        {!url && <ThemedText style={{ fontSize: height * 0.28, lineHeight: height * 0.36 }}>{icon}</ThemedText>}
      </LinearGradient>
      {url ? <Image source={{ uri: url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} /> : null}
      <LinearGradient
        colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.05)', 'rgba(0,0,0,0.6)']}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
    </View>
  );
}

/**
 * Whether an itinerary item is a real place with its own page: hotels and sights, not rentals, flights,
 * everyday stops or loose ideas like "Dinner in Old Town" (see src/lib/plan-kind.ts).
 */
export const hasPlacePage = (item: ItineraryItem) =>
  ((item.category === 'stay' && item.subtype !== 'rental') || (item.category === 'activity' && itemPlaceName(item) !== null)) &&
  // Everyday stops (a barber, the gym, a friend's house) stay on the trip without a public page.
  itemIsListed(item);

/**
 * The page of an itinerary item's place. The name, type and Google id ride along so the page works even
 * when no public trip has the place yet (say it's only in your own private trip).
 */
export function itemPlaceHref(item: ItineraryItem) {
  const d = item.details;
  // "Sunset at Sunset Cliffs" opens Sunset Cliffs.
  const name = itemPlaceName(item) ?? item.title.trim();
  return {
    pathname: '/places/[city]/[place]' as const,
    params: {
      city: citySlug(cityKeyOf(d.location) ?? 'anywhere'),
      place: placeId(name),
      name,
      cat: item.category,
      sub: item.subtype,
      ...(d.location ? { where: d.location.split(',')[0].trim() } : {}),
      ...(d.googlePlaceId ? { gid: d.googlePlaceId } : {}),
    },
  };
}

/**
 * A place's photo (its own, its stored one or one found on Wikipedia), falling back to the gradient
 * and icon while looking or when there's none.
 */
export function PlacePhoto({ place, id, height }: { place: PhotoSubject; id?: string; height: number }) {
  const photo = usePlacePhotoFor(place);
  return <Photo id={id ?? placeId(place.title)} url={photo?.url} icon={subtypeOf(place.category, place.subtype).icon} height={height} />;
}

export const placeHref = (p: Pick<Place, 'cityKey' | 'key'>) => `/places/${citySlug(p.cityKey)}/${p.key}` as const;
/**
 * A place's page link. Places from trips are found by their key; others (our hotel picks) carry their
 * name and kind so the page can show them before any trip includes them.
 */
export const placeLink = (p: Place) =>
  p.trips.length
    ? placeHref(p)
    : {
        pathname: '/places/[city]/[place]' as const,
        params: { city: citySlug(p.cityKey), place: p.key, name: p.title, cat: p.category, sub: p.subtype, where: p.location },
      };
export const cityHref = (c: Pick<City, 'key'>) => `/places/${citySlug(c.key)}` as const;

/** The place's key in the places table, and what a heart on it keeps. */
export const placeHeart = (place: Place, photoUrl?: string) => ({
  kind: 'place' as const,
  key: `${cityKeyOf(place.location) ?? place.cityKey}/${place.key}`,
  name: place.title,
  category: place.category,
  subtype: place.subtype,
  location: place.location.split(',')[0].trim() || undefined,
  photoUrl: photoUrl ?? place.photoUrl,
});

/**
 * A place's numbers for a card: its hearts (lists count too) and how many trips include it (every trip, private
 * ones counted, once the database has answered; until then the public ones we can see).
 */
export function usePlaceMeta(place: Place) {
  const stats = useThingStats('place', placeHeart(place).key);
  const n = Math.max(place.trips.length, stats?.trips ?? 0);
  return [
    stats?.hearts ? `♥ ${stats.hearts}` : '',
    n ? `In ${n} ${n === 1 ? 'trip' : 'trips'}` : '',
  ].filter(Boolean);
}

/** A thing to do's "Get tickets" link, only where it has a real ticket page, or null. */
export const cardTickets = (place: Pick<Place, 'category' | 'subtype' | 'title' | 'location'>) =>
  place.category === 'activity'
    ? placeTickets({ placeKey: placeKeyOf(place.title, place.location) })
    : null;

/**
 * A thing to do: photo with its name over it, and its hearts and trips underneath. Places that
 * sell tickets get a quiet tickets link beside the numbers (a partner link, so it earns a commission).
 */
export function PlaceCard({ place, showCity }: { place: Place; showCity?: string }) {
  const meta = [showCity, ...usePlaceMeta(place), timeLabel(place.timeOfDay)].filter(Boolean).join(' · ');
  const tickets = cardTickets(place);
  return (
    <View style={styles.card}>
      <Link href={placeLink(place)} asChild>
        <Pressable>
          <PlacePhoto place={place} id={place.key} height={180} />
          <View style={styles.overlay}>
            <ThemedText style={styles.placeTitle} numberOfLines={2}>
              {place.title}
            </ThemedText>
          </View>
          <HeartButton thing={placeHeart(place)} />
        </Pressable>
      </Link>
      <View style={styles.metaRow}>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flexShrink: 1 }}>
          {meta}
        </ThemedText>
        {tickets ? (
          <Pressable onPress={() => openPartner(tickets.url, 'city')} hitSlop={6} accessibilityRole="link" accessibilityLabel={`${tickets.label} for ${place.title}`}>
            <ThemedText type="smallBold" style={{ color: Accent }}>
              {tickets.label} ↗
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

/** A city: big photo with its name, and how much travellers have planned there. */
export function CityCard({ city, note }: { city: CitySummary; note?: string }) {
  const things = city.thingCount;
  const tripCount = city.tripCount;
  const cover = useCityCover(city);
  return (
    <Link href={cityHref(city)} asChild>
      <Pressable style={styles.card}>
        <View>
          <Photo id={city.key} url={cover?.url} icon="📍" height={220} />
          <View style={styles.overlay}>
            {city.country ? <ThemedText style={styles.kicker}>{city.country}</ThemedText> : null}
            <ThemedText style={styles.cityTitle}>{city.name}</ThemedText>
          </View>
        </View>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {note ?? `${tripCount} ${tripCount === 1 ? 'trip' : 'trips'} · ${things} ${things === 1 ? 'thing' : 'things'} to do`}
        </ThemedText>
      </Pressable>
    </Link>
  );
}

/** Photo cards in a responsive grid: one column on phones, two on tablets, up to `wide` on desktop. */
export function CardGrid({ children, wide = 3 }: { children: React.ReactNode; wide?: number }) {
  return (
    <Grid minWidth={260} max={wide}>
      {children}
    </Grid>
  );
}

const styles = StyleSheet.create({
  metaRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: Spacing.three },
  photo: { overflow: 'hidden', borderRadius: 18, backgroundColor: '#1d2a30' },
  fallback: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', paddingBottom: 30 },
  card: { gap: Spacing.two },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.three, gap: 2 },
  placeTitle: { color: '#ffffff', fontSize: 18, lineHeight: 23, fontWeight: '700' },
  kicker: { color: '#ffffff', fontSize: 13, fontWeight: '600', opacity: 0.9 },
  cityTitle: { color: '#ffffff', fontSize: 28, lineHeight: 34, fontWeight: '800' },
});
