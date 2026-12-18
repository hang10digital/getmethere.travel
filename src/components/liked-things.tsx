import { Link, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { HeartButton, useThingStats } from './heart-button';
import { LoungeCard } from './lounge-card';
import { Photo, standInFor } from './place-card';
import { AddToTripButton } from './save-to-trip';
import { ThemedText } from './themed-text';
import { TripCard } from './trip-card';
import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { loadLikedTrips } from '@/lib/api';
import { heartHref, statsLine, type Heart, type HeartKind } from '@/lib/hearts';
import { airportWhere, placeOf } from '@/lib/geo';
import { TripCover } from './trip-cover';
import { useTheme } from '@/hooks/use-theme';
import type { Trip } from '@/lib/types';
import { CardStats } from './card-stats';
import { subtypeOf } from '@/lib/item-types';
import { citySlug } from '@/lib/discover';
import { airportByCode, loungeById } from '@/lib/lounges';
import { usePlacePhotoFor } from '@/lib/stored-place-photos';
import { selectCurrentUser, selectLikedTripAt, selectLikedTrips, selectMyHearts, useStore } from '@/lib/store';
import '@/lib/geo-now';

/** One thing on My travel: a card plus what search and the sorts read. */
export type Entry = {
  id: string;
  name: string;
  /** City, country or airport: what "search by place" matches and "Place" sorts by. */
  where: string;
  /** Trips: start date (or '' when none). */
  date?: string;
  /** When it was made or saved (ISO), for "Recently added". */
  added?: string;
  /** Your votes only: which way you voted, for the Upvoted / Downvoted filter. */
  vote?: 1 | -1;
  node: ReactNode;
  /** Saves only (All saved page): which shelf it's on, the city and country it's in, a compact row for the List view. */
  kind?: string;
  city?: string;
  country?: string;
  /** Where its popularity comes from: a save's public numbers (thing_stats), or a trip's saves. */
  stat?: { kind: HeartKind; key: string };
  likes?: number;
  /** A line about it for the AI search ("Hotel in Cancún", "5-day trip · Beach"). */
  about?: string;
  row?: ReactNode;
};

/** A kind of thing on My travel: the pill's label, the shelf's title and hint, and its entries. */
export type TravelGroup = { value: string; label: string; title: string; hint?: string; entries: Entry[] };

/**
 * The city and country a save is in, from its place text: "La Jolla, San Diego" → San Diego, United States.
 * A trip's destination ("Nice, Èze and Monaco") is tried part by part.
 */
export function whereOf(text: string | undefined): { city?: string; country?: string } {
  const parts = [text ?? '', ...(text ?? '').split(/,| and | & |·|\//)].map((p) => p.trim()).filter(Boolean);
  for (const p of parts) {
    const found = placeOf(p);
    if (found && (found.kind === 'city' || found.kind === 'airport')) return { city: found.name, country: found.country };
    if (found && found.kind === 'country') return { country: found.name };
  }
  return {};
}

/** Places to eat and drink, which get their own shelf apart from sights and things to do. */
const isEat = (h: Heart) => h.subtype === 'food' || h.subtype === 'nightlife';

/**
 * Everything you've saved, by kind (trips, cities, neighbourhoods, lists, days, experiences, hotels,
 * places to eat, things to see, lounges), newest save first. Kinds with nothing saved are left out.
 */
export function useSavedShelves(): TravelGroup[] {
  const user = useStore(selectCurrentUser);
  const hearts = useStore(selectMyHearts);
  const trips = useStore(selectLikedTrips);
  const likedCount = useStore((s) => s.likedTripIds.length);
  const likedAt = useStore(selectLikedTripAt);
  useLoad(loadLikedTrips, `${user?.id ?? ''}:${likedCount}`);

  const of = (pick: (h: Heart) => boolean) => hearts.filter(pick);
  const cityOf = (h: Heart) => (h.kind === 'place' ? h.key.slice(0, h.key.lastIndexOf('/')) : h.key.split('|')[0]);
  const heartEntry = (h: Heart, node: ReactNode, row: ReactNode, about: string): Entry => {
    const where = whereOf(h.location || (h.kind === 'list' ? '' : cityOf(h)));
    return {
      id: `${h.kind}:${h.key}`,
      name: h.name,
      where: [h.location, h.kind === 'list' ? '' : cityOf(h)].filter(Boolean).join(' '),
      added: h.createdAt,
      ...where,
      stat: { kind: h.kind, key: h.key },
      about,
      node,
      row,
    };
  };
  const card = (icon: string, standIn: string) => (h: Heart) =>
    heartEntry(h, <SavedCard key={h.key} heart={h} icon={icon} standIn={standIn} />, <SavedRow key={h.key} heart={h} icon={icon} standIn={standIn} />, savedKindLabel(h));
  const place = (h: Heart) => {
    const sub = subtypeOf(h.category ?? 'activity', h.subtype ?? 'other');
    return heartEntry(h, <SavedPlaceCard key={h.key} heart={h} />, <SavedRow key={h.key} heart={h} icon={sub.icon} standIn={standInFor(h.category ?? 'activity', h.subtype ?? 'other', h.name) ?? 'tours'} />, h.category === 'stay' ? `Stay (${sub.label})` : sub.label);
  };
  const shelves: TravelGroup[] = [
    {
      value: 'trips',
      label: 'Trips',
      title: 'Saved trips',
      hint: 'From other travellers.',
      entries: trips.map((t) => ({
        id: `trip:${t.id}`,
        name: t.title,
        where: t.destination ?? '',
        date: t.startDate ?? '',
        added: likedAt[t.id] ?? '',
        ...whereOf(t.destination),
        likes: t.likes,
        about: ['Trip', t.destination, t.startDate && t.endDate ? `${Math.round((Date.parse(t.endDate) - Date.parse(t.startDate)) / 86400000) + 1} days` : ''].filter(Boolean).join(' · '),
        node: <TripCard key={t.id} trip={t} />,
        row: <SavedTripRow key={t.id} trip={t} />,
      })),
    },
    { value: 'countries', label: 'Countries', title: 'Saved countries', entries: of((h) => h.kind === 'country').map(card('🌍', 'landmarks')) },
    { value: 'routes', label: 'Routes', title: 'Saved routes', hint: 'City-to-city routes travellers took.', entries: of((h) => h.kind === 'route').map(card('🧭', 'landmarks')) },
    { value: 'cities', label: 'Cities', title: 'Saved cities', entries: of((h) => h.kind === 'city').map(card('📍', 'landmarks')) },
    { value: 'guides', label: 'Guides', title: 'Saved guides', hint: 'Our written city and neighbourhood guides, to read again before you go.', entries: of((h) => h.kind === 'guide').map(card('📖', 'landmarks')) },
    { value: 'areas', label: 'Neighbourhoods', title: 'Saved neighbourhoods', entries: of((h) => h.kind === 'area').map(card('🏘️', 'neighbourhoods')) },
    { value: 'lists', label: 'Lists', title: 'Saved lists', hint: "Travellers' lists and guides.", entries: of((h) => h.kind === 'list').map(card('📝', 'landmarks')) },
    { value: 'days', label: 'Days', title: 'Saved days', hint: 'Days out other travellers have had, to borrow for your own trip.', entries: of((h) => h.kind === 'day').map(card('🗓️', 'tours')) },
    { value: 'experiences', label: 'Experiences', title: 'Saved experiences', hint: 'Tours, cruises and lessons to book.', entries: of((h) => h.kind === 'experience').map(card('🎟️', 'tours')) },
    { value: 'events', label: 'Events', title: 'Saved events', hint: 'Festivals, parades and big days in the cities you want to visit.', entries: of((h) => h.kind === 'event').map(card('🎉', 'landmarks')) },
    { value: 'hotels', label: 'Stays', title: 'Saved stays', hint: 'Hotels and places to stay.', entries: of((h) => h.kind === 'place' && h.category === 'stay').map(place) },
    { value: 'eat', label: 'Eat & drink', title: 'Saved places to eat and drink', hint: 'Restaurants, cafés and bars.', entries: of((h) => h.kind === 'place' && h.category !== 'stay' && isEat(h)).map(place) },
    { value: 'places', label: 'See & do', title: 'Saved places to see and do', hint: 'Sights and things to do.', entries: of((h) => h.kind === 'place' && h.category !== 'stay' && !isEat(h)).map(place) },
    {
      value: 'lounges',
      label: 'Lounges',
      title: 'Saved lounges',
      entries: of((h) => h.kind === 'lounge').flatMap((h) => {
        const lounge = loungeById(h.key);
        if (!lounge) return [];
        const airport = airportWhere(lounge.airport);
        const where = `${lounge.airport} ${lounge.terminal} ${airportByCode(lounge.airport)?.city ?? ''}`;
        const meta = `Lounge · ${lounge.airport} ${lounge.terminal}`.trim();
        return [
          {
            ...heartEntry(h, <LoungeCard key={h.key} lounge={lounge} />, <SavedRow key={h.key} heart={h} icon="🛋️" standIn="lounge" meta={meta} href={`/lounges/${h.key}`} />, `Airport lounge at ${lounge.airport} ${lounge.terminal}`),
            where,
            city: airport?.city,
            country: airport?.country,
          },
        ];
      }),
    },
  ];
  return shelves.map((g) => ({ ...g, entries: g.entries.map((e) => ({ ...e, kind: g.value })) })).filter((x) => x.entries.length > 0);
}

/** "City guide", "Neighbourhood", "Day out": what a saved city, area, list, day, experience, event or guide is. */
function savedKindLabel(h: Heart) {
  return { route: 'Route', country: 'Country', city: 'City', area: 'Neighbourhood', list: 'List', day: 'Day out', experience: 'Experience', event: 'Event', guide: h.key.includes('|') ? 'Neighbourhood guide' : 'City guide' }[h.kind as string] ?? '';
}

/** What My travel → Saved says when nothing is saved yet. */
export function NothingSaved() {
  return (
    <ThemedText type="small" themeColor="textSecondary">
      Tap the bookmark on a trip, guide, city, neighbourhood, list, day, experience, event, hotel, place or lounge to keep it here.{' '}
      <Link href="/world/trips">
        <ThemedText type="small" style={{ color: Accent }}>
          Explore trips →
        </ThemedText>
      </Link>
    </ThemedText>
  );
}

/**
 * A saved city, neighbourhood, list or day: the photo kept with the save (or one found for its name),
 * its name and where it is, with its save count. Opens its page.
 */
export function SavedCard({ heart: h, icon, standIn }: { heart: Heart; icon: string; standIn: string }) {
  const found = usePlacePhotoFor(h.photoUrl || h.kind === 'list' || h.kind === 'day' || h.kind === 'event' ? null : { title: h.name, location: h.kind === 'city' ? '' : h.location, category: 'activity', subtype: 'tour' });
  const stats = useThingStats(h.kind, h.key);
  const kindLabel = savedKindLabel(h);
  const meta = [kindLabel, h.kind === 'city' ? h.location : h.location && `in ${h.location}`].filter(Boolean).join(' · ');
  return (
    <Link href={heartHref(h) as Href} asChild>
      <Pressable style={styles.card}>
        <View>
          <Photo id={h.key} url={h.photoUrl ?? found?.url} icon={icon} height={180} alt={h.name} standIn={standIn} />
          {['list', 'day', 'area', 'city', 'guide'].includes(h.kind) ? <AddToTripButton thing={h} /> : null}
          <View style={styles.overlay}>
            <ThemedText style={styles.title} numberOfLines={2}>
              {h.name}
            </ThemedText>
          </View>
        </View>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {meta}
        </ThemedText>
        <CardStats stats={stats} save={h} />
      </Pressable>
    </Link>
  );
}

/** A hearted hotel or place: its photo and name, where it is and its numbers. Opens its place page. */
export function SavedPlaceCard({ heart: h }: { heart: Heart }) {
  const category = h.category ?? 'activity';
  const subtype = h.subtype ?? 'other';
  const found = usePlacePhotoFor({ title: h.name, location: h.location, category, subtype, photoUrl: h.photoUrl });
  const stats = useThingStats('place', h.key);
  const [city, place] = [h.key.slice(0, h.key.lastIndexOf('/')), h.key.slice(h.key.lastIndexOf('/') + 1)];
  const href = {
    pathname: '/places/[city]/[place]' as const,
    params: { city: citySlug(city), place, name: h.name, cat: category, sub: subtype, ...(h.location ? { where: h.location } : {}) },
  };
  const meta = [h.location, subtypeOf(category, subtype).label].filter(Boolean).join(' · ');
  return (
    <Link href={href} asChild>
      <Pressable style={styles.card}>
        <View>
          <Photo id={h.key} url={found?.url ?? h.photoUrl} icon={subtypeOf(category, subtype).icon} height={180} alt={h.name} standIn={standInFor(category, subtype, h.name)} />
          <AddToTripButton thing={h} />
          <View style={styles.overlay}>
            <ThemedText style={styles.title} numberOfLines={2}>
              {h.name}
            </ThemedText>
          </View>
        </View>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {meta}
        </ThemedText>
        <CardStats stats={stats} save={h} />
      </Pressable>
    </Link>
  );
}

/**
 * A save as one compact line (All saved → List): a small photo, its name, what and where it is, its
 * numbers, and the bookmark to unsave it. Opens its page.
 */
export function SavedRow({ heart: h, icon, standIn, meta, href }: { heart: Heart; icon: string; standIn: string; meta?: string; href?: string }) {
  const theme = useTheme();
  const isPlace = h.kind === 'place';
  const found = usePlacePhotoFor(
    isPlace
      ? { title: h.name, location: h.location, category: h.category ?? 'activity', subtype: h.subtype ?? 'other', photoUrl: h.photoUrl }
      : h.photoUrl || ['list', 'day', 'event', 'lounge'].includes(h.kind)
        ? null
        : { title: h.name, location: h.kind === 'city' ? '' : h.location, category: 'activity', subtype: 'tour' },
  );
  const stats = useThingStats(h.kind, h.key);
  const city = h.key.slice(0, h.key.lastIndexOf('/'));
  const link =
    href ??
    (isPlace
      ? `/places/${citySlug(city)}/${h.key.slice(h.key.lastIndexOf('/') + 1)}?name=${encodeURIComponent(h.name)}&cat=${h.category ?? 'activity'}&sub=${h.subtype ?? 'other'}${h.location ? `&where=${encodeURIComponent(h.location)}` : ''}`
      : heartHref(h));
  const what = isPlace ? (h.subtype && h.subtype !== 'other' ? subtypeOf(h.category ?? 'activity', h.subtype).label : h.category === 'stay' ? 'Stay' : 'Place') : savedKindLabel(h);
  const line = meta ?? [what, h.location].filter(Boolean).join(' · ');
  // Saves are on the bookmark beside it.
  const numbers = statsLine(stats, { hearts: false });
  return (
    <Link href={link as Href} asChild>
      <Pressable style={StyleSheet.flatten([styles.row, { borderBottomColor: theme.backgroundSelected }])}>
        <View style={styles.thumb}>
          <Photo id={h.key} url={isPlace ? (found?.url ?? h.photoUrl) : (h.photoUrl ?? found?.url)} icon={icon} height={64} alt={h.name} standIn={standIn} tag={false} />
        </View>
        <View style={styles.rowText}>
          <ThemedText type="smallBold" numberOfLines={1} style={{ fontSize: 16 }}>
            {h.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {line}
          </ThemedText>
          {numbers ? (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ fontSize: 12 }}>
              {numbers}
            </ThemedText>
          ) : null}
        </View>
        <HeartButton thing={h} look="stat" />
      </Pressable>
    </Link>
  );
}

/** A saved trip as one compact line: its cover, title, where and when, and how many have saved it. */
export function SavedTripRow({ trip: t }: { trip: Trip }) {
  const theme = useTheme();
  const days = t.startDate && t.endDate ? Math.round((Date.parse(t.endDate) - Date.parse(t.startDate)) / 86400000) + 1 : 0;
  const line = ['Trip', t.destination, days ? `${days} ${days === 1 ? 'day' : 'days'}` : ''].filter(Boolean).join(' · ');
  return (
    <Link href={`/trips/${t.id}`} asChild>
      <Pressable style={StyleSheet.flatten([styles.row, { borderBottomColor: theme.backgroundSelected }])}>
        <View style={styles.thumb}>
          <TripCover trip={t} height={64} />
        </View>
        <View style={styles.rowText}>
          <ThemedText type="smallBold" numberOfLines={1} style={{ fontSize: 16 }}>
            {t.title}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {line}
          </ThemedText>
          {t.likes || t.copies ? (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ fontSize: 12 }}>
              {[t.likes ? `${t.likes} saved` : '', t.copies ? `Copied ${t.copies} ${t.copies === 1 ? 'time' : 'times'}` : ''].filter(Boolean).join(' · ')}
            </ThemedText>
          ) : null}
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.two, paddingHorizontal: Spacing.two, borderBottomWidth: StyleSheet.hairlineWidth },
  thumb: { width: 88, borderRadius: 12, overflow: 'hidden' },
  rowText: { flex: 1, minWidth: 0, gap: 2 },
  card: { gap: Spacing.two },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.three, gap: 2 },
  title: { color: '#ffffff', fontSize: 18, lineHeight: 23, fontWeight: '700' },
});
