import { Link, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useThingStats } from './heart-button';
import { LoungeCard } from './lounge-card';
import { Photo, standInFor } from './place-card';
import { AddToTripButton } from './save-to-trip';
import { ThemedText } from './themed-text';
import { TripCard } from './trip-card';
import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { loadLikedTrips } from '@/lib/api';
import { heartHref, type Heart } from '@/lib/hearts';
import { CardStats } from './card-stats';
import { subtypeOf } from '@/lib/item-types';
import { citySlug } from '@/lib/discover';
import { airportByCode, loungeById } from '@/lib/lounges';
import { usePlacePhotoFor } from '@/lib/stored-place-photos';
import { selectCurrentUser, selectLikedTrips, selectMyHearts, useStore } from '@/lib/store';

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
};

/** A kind of thing on My travel: the pill's label, the shelf's title and hint, and its entries. */
export type TravelGroup = { value: string; label: string; title: string; hint?: string; entries: Entry[] };

/**
 * Everything you've saved, by kind (trips, cities, neighbourhoods, lists, days, experiences, hotels,
 * places, lounges), newest save first. Kinds with nothing saved are left out.
 */
export function useSavedShelves(): TravelGroup[] {
  const user = useStore(selectCurrentUser);
  const hearts = useStore(selectMyHearts);
  const trips = useStore(selectLikedTrips);
  const likedCount = useStore((s) => s.likedTripIds.length);
  useLoad(loadLikedTrips, `${user?.id ?? ''}:${likedCount}`);

  const of = (pick: (h: Heart) => boolean) => hearts.filter(pick);
  const cityOf = (h: Heart) => (h.kind === 'place' ? h.key.slice(0, h.key.lastIndexOf('/')) : h.key.split('|')[0]);
  const heartEntry = (h: Heart, node: ReactNode): Entry => ({
    id: `${h.kind}:${h.key}`,
    name: h.name,
    where: [h.location, h.kind === 'list' ? '' : cityOf(h)].filter(Boolean).join(' '),
    added: h.createdAt,
    node,
  });
  const card = (icon: string, standIn: string) => (h: Heart) => heartEntry(h, <SavedCard key={h.key} heart={h} icon={icon} standIn={standIn} />);
  const place = (h: Heart) => heartEntry(h, <SavedPlaceCard key={h.key} heart={h} />);
  const shelves: TravelGroup[] = [
    {
      value: 'trips',
      label: 'Trips',
      title: 'Saved trips',
      hint: 'From other travellers.',
      entries: trips.map((t) => ({ id: `trip:${t.id}`, name: t.title, where: t.destination ?? '', date: t.startDate ?? '', node: <TripCard key={t.id} trip={t} /> })),
    },
    { value: 'cities', label: 'Cities', title: 'Saved cities', entries: of((h) => h.kind === 'city').map(card('📍', 'landmarks')) },
    { value: 'guides', label: 'Guides', title: 'Saved guides', hint: 'Our written city and neighbourhood guides, to read again before you go.', entries: of((h) => h.kind === 'guide').map(card('📖', 'landmarks')) },
    { value: 'areas', label: 'Neighbourhoods', title: 'Saved neighbourhoods', entries: of((h) => h.kind === 'area').map(card('🏘️', 'neighbourhoods')) },
    { value: 'lists', label: 'Lists', title: 'Saved lists', hint: "Travellers' lists and guides.", entries: of((h) => h.kind === 'list').map(card('📝', 'landmarks')) },
    { value: 'days', label: 'Days', title: 'Saved days', hint: 'Days out other travellers have had, to borrow for your own trip.', entries: of((h) => h.kind === 'day').map(card('🗓️', 'tours')) },
    { value: 'experiences', label: 'Experiences', title: 'Saved experiences', hint: 'Tours, cruises and lessons to book.', entries: of((h) => h.kind === 'experience').map(card('🎟️', 'tours')) },
    { value: 'events', label: 'Events', title: 'Saved events', hint: 'Festivals, parades and big days in the cities you want to visit.', entries: of((h) => h.kind === 'event').map(card('🎉', 'landmarks')) },
    { value: 'hotels', label: 'Hotels', title: 'Saved hotels', entries: of((h) => h.kind === 'place' && h.category === 'stay').map(place) },
    { value: 'places', label: 'Places', title: 'Saved places', hint: 'Sights, food and things to do.', entries: of((h) => h.kind === 'place' && h.category !== 'stay').map(place) },
    {
      value: 'lounges',
      label: 'Lounges',
      title: 'Saved lounges',
      entries: of((h) => h.kind === 'lounge').flatMap((h) => {
        const lounge = loungeById(h.key);
        if (!lounge) return [];
        const where = `${lounge.airport} ${lounge.terminal} ${airportByCode(lounge.airport)?.city ?? ''}`;
        return [{ ...heartEntry(h, <LoungeCard key={h.key} lounge={lounge} />), where }];
      }),
    },
  ];
  return shelves.filter((x) => x.entries.length > 0);
}

/** What My travel → Saved says when nothing is saved yet. */
export function NothingSaved() {
  return (
    <ThemedText type="small" themeColor="textSecondary">
      Tap the bookmark on a trip, guide, city, neighbourhood, list, day, experience, event, hotel, place or lounge to keep it here.{' '}
      <Link href="/discover">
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
  const kindLabel = { city: 'City', area: 'Neighbourhood', list: 'List', day: 'Day out', experience: 'Experience', event: 'Event', guide: h.key.includes('|') ? 'Neighbourhood guide' : 'City guide' }[h.kind as string] ?? '';
  const meta = [kindLabel, h.kind === 'city' ? h.location : h.location && `in ${h.location}`].filter(Boolean).join(' · ');
  return (
    <Link href={heartHref(h) as Href} asChild>
      <Pressable style={styles.card}>
        <View>
          <Photo id={h.key} url={h.photoUrl ?? found?.url} icon={icon} height={180} standIn={standIn} />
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
          <Photo id={h.key} url={found?.url ?? h.photoUrl} icon={subtypeOf(category, subtype).icon} height={180} standIn={standInFor(category, subtype, h.name)} />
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

const styles = StyleSheet.create({
  card: { gap: Spacing.two },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.three, gap: 2 },
  title: { color: '#ffffff', fontSize: 18, lineHeight: 23, fontWeight: '700' },
});
