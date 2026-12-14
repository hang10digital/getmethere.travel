import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, coverGradient, Spacing } from '@/constants/theme';
import { openPartner } from '@/lib/affiliate';
import { placeTickets } from '@/lib/place-booking';
import { cityKeyOf, citySlug, itemIsListed, placeId, placeKeyOf, type City, type Place } from '@/lib/discover';
import { itemPlaceName } from '@/lib/plan-kind';
import { subtypeOf } from '@/lib/item-types';
import { usePlacePhotoFor, type PhotoSubject } from '@/lib/stored-place-photos';
import type { ItineraryItem } from '@/lib/types';
import { useCityCover } from '@/lib/city-photos';
import { STAND_IN, useStandInPool } from '@/lib/stock-photos';
import { kindOf } from '@/lib/thing-kinds';
import type { CitySummary } from '@/lib/explore-index';

import { useThingStats } from './heart-button';
import { cityHeartKey, voteBadge } from '@/lib/hearts';
import { CardStats, type CardNumbers } from './card-stats';
import { FeaturedBadge, useFeaturedView } from './featured';
import { AddToTripButton } from './save-to-trip';
import { ThemedText } from './themed-text';
import { Grid } from './ui';

/**
 * A photo, or a colour gradient with an icon when there's no photo yet, with a dark fade for text.
 * `standIn` (a kind of place, see STAND_IN) shows a free stock photo of that kind when there's no photo
 * of the place itself, marked as such, so a card isn't a bare icon.
 */
export function Photo({ id, url, icon, height, standIn, now }: { id: string; url?: string; icon: string; height: number; standIn?: string; now?: boolean }) {
  // `now`: nothing else is looking for a photo (an experience, not a place), so don't wait for one.
  const [waited, setWaited] = useState(!!now);
  // Give the place's own photo a moment to be found before showing a stand-in.
  useEffect(() => {
    if (!standIn || url) return;
    const t = setTimeout(() => setWaited(true), 2500);
    return () => clearTimeout(t);
  }, [standIn, url]);
  const pool = useStandInPool(standIn, !standIn || !!url || !waited);
  // Different cards of one kind get different photos.
  const stock = !url && pool.length ? pool[[...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % pool.length] : null;
  const shown = url ?? stock?.url;
  return (
    <View style={[styles.photo, { height }]}>
      <LinearGradient colors={coverGradient(id)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.fallback}>
        {!shown && <ThemedText style={{ fontSize: height * 0.28, lineHeight: height * 0.36 }}>{icon}</ThemedText>}
      </LinearGradient>
      {shown ? <Image source={{ uri: shown }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} /> : null}
      <LinearGradient
        colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.05)', 'rgba(0,0,0,0.6)']}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      {stock ? (
        <View style={styles.stockTag} pointerEvents="none">
          <ThemedText style={styles.stockText} numberOfLines={1}>
            Stock photo · {stock.credit}
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
}

/** The dish a food place's name gives away ("Pizzeria Luigi" → pizza), for its stand-in photo. */
const DISHES: [RegExp, string][] = [
  [/\bpizz/i, 'pizza'],
  [/\b(tacos?|taquer[ií]a|burritos?|cantina)\b/i, 'tacos'],
  [/\b(burgers?|cheeseburgers?)\b/i, 'burgers'],
  [/\b(bbq|barbecue|smokehouse)\b/i, 'bbq'],
  [/\b(sushi|omakase)\b/i, 'sushi'],
  [/\b(ramen|noodle bar)\b/i, 'ramen'],
  [/\b(seafood|oysters?|lobster|crab|fish (market|house)|clam)\b/i, 'seafood'],
];
const dishFor = (title: string) => DISHES.find(([re]) => re.test(title))?.[1];

/**
 * Which part of the stand-in library a place draws from: stays by type, a lounge as a lounge, and sights
 * and places to eat by their kind from the name ("San Diego Zoo" → zoos, "Hodad's" → casual eats).
 */
export function standInFor(category: string | undefined, subtype: string | undefined, title?: string): string | undefined {
  if (category === 'travel') return subtype === 'flight' ? 'flight' : subtype === 'train' ? 'train' : undefined;
  if (category === 'stay') return subtype && STAND_IN[subtype] ? subtype : 'hotel';
  if (subtype === 'lounge') return 'lounge';
  if (category !== 'activity') return undefined;
  if (/\b(stadium|ballpark|petco park)\b/i.test(title ?? '') && STAND_IN.stadium) return 'stadium';
  if (/\b(gondola|cable car|aerial tram(way)?|funicular)\b/i.test(title ?? '')) return 'gondola';
  if (/\b(ski(s|ing)?|snowboard\w*|first chair|chair ?lift|apr[eè]s|snowshoe\w*|sledding|tubing)\b/i.test(title ?? '')) return 'snow';
  const k = kindOf({ title: title ?? '', tips: [], subtype: subtype ?? 'other' });
  // Eating places whose name says the dish get that dish, not any casual food.
  const dish = k.group === 'eat' ? dishFor(title ?? '') : undefined;
  if (dish) return dish;
  const kind = k.value;
  return STAND_IN[kind] ? kind : subtype === 'food' ? 'restaurants' : subtype === 'nightlife' ? 'bars' : 'tours';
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
  return (
    <Photo
      id={id ?? placeId(place.title)}
      url={photo?.url}
      icon={subtypeOf(place.category, place.subtype).icon}
      height={height}
      standIn={standInFor(place.category, place.subtype, place.title)}
    />
  );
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
export function usePlaceNumbers(place: Place): CardNumbers {
  const stats = useThingStats('place', placeHeart(place).key);
  return { ups: stats?.ups ?? 0, downs: stats?.downs ?? 0, hearts: stats?.hearts ?? 0, trips: Math.max(place.trips.length, stats?.trips ?? 0) };
}

/** The same numbers as words, for places that show a sentence. */
export function usePlaceMeta(place: Place) {
  const stats = useThingStats('place', placeHeart(place).key);
  const n = Math.max(place.trips.length, stats?.trips ?? 0);
  return [
    voteBadge(stats),
    stats?.hearts ? `${stats.hearts} saved` : '',
    n ? `In ${n} ${n === 1 ? 'trip' : 'trips'}` : '',
  ].filter(Boolean);
}

/** A thing to do's "Get tickets" link, only where it has a real ticket page, or null. */
export const cardTickets = (place: Pick<Place, 'category' | 'subtype' | 'title' | 'location'>) =>
  place.category === 'activity'
    ? placeTickets({ placeKey: placeKeyOf(place.title, place.location) })
    : null;

/** The photo height of every three-column image card (Things to do, Where to eat, city page). */
export const THING_PHOTO = 180;

/**
 * A thing to do: photo with its name over it, and its hearts and trips underneath. Places that
 * sell tickets get a quiet tickets link beside the numbers (a partner link, so it earns a commission).
 */
export function PlaceCard({ place, showCity, featured }: { place: Place; showCity?: string; featured?: boolean }) {
  const numbers = usePlaceNumbers(place);
  const tickets = cardTickets(place);
  const onFeaturedTap = useFeaturedView(place, featured);
  return (
    <View style={styles.card}>
      <Link href={placeLink(place)} asChild>
        <Pressable onPress={onFeaturedTap}>
          <PlacePhoto place={place} id={place.key} height={THING_PHOTO} />
          {featured ? <FeaturedBadge placeKey={`${place.cityKey}/${place.key}`} /> : null}
          <View style={styles.overlay}>
            <ThemedText style={styles.placeTitle} numberOfLines={2}>
              {place.title}
            </ThemedText>
          </View>
        </Pressable>
      </Link>
      <AddToTripButton place={place} />
      <View style={styles.metaRow}>
        <CardStats stats={numbers} time={place.timeOfDay} save={placeHeart(place)}>
          {showCity ? (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flexShrink: 1 }}>
              {showCity}
            </ThemedText>
          ) : null}
        </CardStats>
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
  const cover = useCityCover(city);
  const stats = useThingStats('city', cityHeartKey(city.key));
  return (
    <Link href={cityHref(city)} asChild>
      <Pressable style={styles.card}>
        <View>
          <Photo id={city.key} url={cover?.url} icon="📍" height={220} />
          <View style={styles.overlay}>
            {city.country ? (
              <ThemedText style={styles.kicker} numberOfLines={1}>
                {city.country}
              </ThemedText>
            ) : null}
            <ThemedText style={styles.cityTitle} numberOfLines={city.country ? 1 : 2}>
              {city.name}
            </ThemedText>
          </View>
          <AddToTripButton thing={{ kind: 'city', key: cityHeartKey(city.key), name: city.name, location: city.country, photoUrl: cover?.url }} />
        </View>
        <CardStats
          save={{ kind: 'city', key: cityHeartKey(city.key), name: city.name, location: city.country, photoUrl: cover?.url }}
          stats={{ ups: stats?.ups, downs: stats?.downs, hearts: stats?.hearts, trips: Math.max(city.tripCount, stats?.trips ?? 0) }}
          things={city.thingCount}
        />
        {note ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {note}
          </ThemedText>
        ) : null}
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
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.three },
  photo: { overflow: 'hidden', borderRadius: 18, backgroundColor: '#1d2a30' },
  stockTag: { position: 'absolute', top: 8, left: 8, maxWidth: '80%', backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  stockText: { color: '#fff', fontSize: 10, lineHeight: 14 },
  fallback: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', paddingBottom: 30 },
  card: { gap: Spacing.two },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.three, gap: 2 },
  placeTitle: { color: '#ffffff', fontSize: 18, lineHeight: 23, fontWeight: '700' },
  kicker: { color: '#ffffff', fontSize: 13, fontWeight: '600', opacity: 0.9 },
  cityTitle: { color: '#ffffff', fontSize: 28, lineHeight: 34, fontWeight: '800' },
});
