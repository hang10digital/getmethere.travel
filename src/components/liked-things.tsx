import { Link, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useThingStats } from './heart-button';
import { LoungeCard } from './lounge-card';
import { CardGrid, Photo, standInFor } from './place-card';
import { ThemedText } from './themed-text';
import { TripCard, TripGrid } from './trip-card';
import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { loadLikedTrips } from '@/lib/api';
import { heartHref, type Heart } from '@/lib/hearts';
import { CardStats } from './card-stats';
import { subtypeOf } from '@/lib/item-types';
import { citySlug } from '@/lib/discover';
import { loungeById } from '@/lib/lounges';
import { usePlacePhotoFor } from '@/lib/stored-place-photos';
import { selectCurrentUser, selectLikedTrips, selectMyHearts, useStore } from '@/lib/store';

type Group = 'all' | 'trips' | 'cities' | 'areas' | 'lists' | 'days' | 'experiences' | 'hotels' | 'places' | 'lounges';

/**
 * My Travel → Saved: everything you've saved, by kind: trips, cities, neighbourhoods, lists, days,
 * hotels, places (things to do) and lounges, with plain-word filters.
 */
export function LikedThings() {
  const theme = useTheme();
  const user = useStore(selectCurrentUser);
  const hearts = useStore(selectMyHearts);
  const trips = useStore(selectLikedTrips);
  const likedCount = useStore((s) => s.likedTripIds.length);
  useLoad(loadLikedTrips, `${user?.id ?? ''}:${likedCount}`);
  const [group, setGroup] = useState<Group>('all');


  const hotels = hearts.filter((h) => h.kind === 'place' && h.category === 'stay');
  const places = hearts.filter((h) => h.kind === 'place' && h.category !== 'stay');
  const lounges = hearts.filter((h) => h.kind === 'lounge');
  const cities = hearts.filter((h) => h.kind === 'city');
  const areas = hearts.filter((h) => h.kind === 'area');
  const lists = hearts.filter((h) => h.kind === 'list');
  const days = hearts.filter((h) => h.kind === 'day');
  const experiences = hearts.filter((h) => h.kind === 'experience');
  const groups: { value: Group; label: string; count: number }[] = [
    { value: 'all', label: 'All', count: trips.length + hearts.length },
    { value: 'trips', label: 'Trips', count: trips.length },
    { value: 'cities', label: 'Cities', count: cities.length },
    { value: 'areas', label: 'Neighbourhoods', count: areas.length },
    { value: 'lists', label: 'Lists', count: lists.length },
    { value: 'days', label: 'Days', count: days.length },
    { value: 'experiences', label: 'Experiences', count: experiences.length },
    { value: 'hotels', label: 'Hotels', count: hotels.length },
    { value: 'places', label: 'Places', count: places.length },
    { value: 'lounges', label: 'Lounges', count: lounges.length },
  ];
  const show = (g: Group, n: number) => n > 0 && (group === 'all' || group === g);
  const empty = trips.length + hearts.length === 0;

  return (
    <View style={{ gap: Spacing.three }}>
      <View style={styles.head}>
        <ThemedText type="subtitle" style={styles.h2}>
          Saved
        </ThemedText>
        {!empty && (
          <View style={styles.groups}>
            {groups
              .filter((g) => g.value === 'all' || g.count > 0)
              .map((g) => (
                <Pressable key={g.value} onPress={() => setGroup(g.value)} hitSlop={6} accessibilityRole="button" accessibilityState={{ selected: group === g.value }}>
                  <ThemedText type="small" style={group === g.value ? { color: Accent, fontWeight: '700' } : { color: theme.textSecondary }}>
                    {g.label} {g.count}
                  </ThemedText>
                </Pressable>
              ))}
          </View>
        )}
      </View>

      {empty && (
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="small" themeColor="textSecondary">
            Tap the bookmark on a trip, city, neighbourhood, list, day, experience, hotel, place or lounge to keep it here.{' '}
            <Link href="/">
              <ThemedText type="small" style={{ color: Accent }}>
                Explore trips →
              </ThemedText>
            </Link>
          </ThemedText>
        </View>
      )}

      {show('trips', trips.length) && (
        <Section title="Saved trips" hint="From other travellers.">
          <TripGrid>
            {trips.map((t) => (
              <TripCard key={t.id} trip={t} />
            ))}
          </TripGrid>
        </Section>
      )}
      {show('cities', cities.length) && (
        <Section title="Saved cities">
          <CardGrid>
            {cities.map((h) => (
              <SavedCard key={h.key} heart={h} icon="📍" standIn="landmarks" />
            ))}
          </CardGrid>
        </Section>
      )}
      {show('areas', areas.length) && (
        <Section title="Saved neighbourhoods">
          <CardGrid>
            {areas.map((h) => (
              <SavedCard key={h.key} heart={h} icon="🏘️" standIn="neighbourhoods" />
            ))}
          </CardGrid>
        </Section>
      )}
      {show('lists', lists.length) && (
        <Section title="Saved lists" hint="Travellers' lists and guides.">
          <CardGrid>
            {lists.map((h) => (
              <SavedCard key={h.key} heart={h} icon="📝" standIn="landmarks" />
            ))}
          </CardGrid>
        </Section>
      )}
      {show('days', days.length) && (
        <Section title="Saved days" hint="Days out other travellers have had, to borrow for your own trip.">
          <CardGrid>
            {days.map((h) => (
              <SavedCard key={h.key} heart={h} icon="🗓️" standIn="tours" />
            ))}
          </CardGrid>
        </Section>
      )}
      {show('experiences', experiences.length) && (
        <Section title="Saved experiences" hint="Tours, cruises and lessons to book.">
          <CardGrid>
            {experiences.map((h) => (
              <SavedCard key={h.key} heart={h} icon="🎟️" standIn="tours" />
            ))}
          </CardGrid>
        </Section>
      )}
      {show('hotels', hotels.length) && (
        <Section title="Saved hotels">
          <CardGrid>
            {hotels.map((h) => (
              <SavedPlaceCard key={h.key} heart={h} />
            ))}
          </CardGrid>
        </Section>
      )}
      {show('places', places.length) && (
        <Section title="Saved places" hint="Sights, food and things to do.">
          <CardGrid>
            {places.map((h) => (
              <SavedPlaceCard key={h.key} heart={h} />
            ))}
          </CardGrid>
        </Section>
      )}
      {show('lounges', lounges.length) && (
        <Section title="Saved lounges">
          <CardGrid>
            {lounges.map((h) => {
              const lounge = loungeById(h.key);
              return lounge ? <LoungeCard key={h.key} lounge={lounge} /> : null;
            })}
          </CardGrid>
        </Section>
      )}
    </View>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: Spacing.two, marginTop: Spacing.two }}>
      <ThemedText type="smallBold" style={{ fontSize: 17, lineHeight: 22 }}>
        {title}
      </ThemedText>
      {hint ? (
        <ThemedText type="small" themeColor="textSecondary">
          {hint}
        </ThemedText>
      ) : null}
      {children}
    </View>
  );
}

/**
 * A saved city, neighbourhood, list or day: the photo kept with the save (or one found for its name),
 * its name and where it is, with its save count. Opens its page.
 */
function SavedCard({ heart: h, icon, standIn }: { heart: Heart; icon: string; standIn: string }) {
  const found = usePlacePhotoFor(h.photoUrl || h.kind === 'list' || h.kind === 'day' ? null : { title: h.name, location: h.kind === 'city' ? '' : h.location, category: 'activity', subtype: 'tour' });
  const stats = useThingStats(h.kind, h.key);
  const kindLabel = { city: 'City', area: 'Neighbourhood', list: 'List', day: 'Day out', experience: 'Experience' }[h.kind as string] ?? '';
  const meta = [kindLabel, h.kind === 'city' ? h.location : h.location && `in ${h.location}`].filter(Boolean).join(' · ');
  return (
    <Link href={heartHref(h) as Href} asChild>
      <Pressable style={styles.card}>
        <View>
          <Photo id={h.key} url={h.photoUrl ?? found?.url} icon={icon} height={180} standIn={standIn} />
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
function SavedPlaceCard({ heart: h }: { heart: Heart }) {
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
  head: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: Spacing.three, marginTop: Spacing.two },
  h2: { fontSize: 22, lineHeight: 28 },
  groups: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four },
  card: { gap: Spacing.two },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.three, gap: 2 },
  title: { color: '#ffffff', fontSize: 18, lineHeight: 23, fontWeight: '700' },
});
