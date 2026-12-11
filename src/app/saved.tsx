import { Link, Redirect } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { HeartButton, useThingStats } from '@/components/heart-button';
import { LoungeCard } from '@/components/lounge-card';
import { CardGrid, Photo } from '@/components/place-card';
import { ThemedText } from '@/components/themed-text';
import { TripCard, TripGrid } from '@/components/trip-card';
import { MyTripsTabs } from '@/components/my-trips-tabs';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { loadLikedTrips, loadLoungeReviews } from '@/lib/api';
import { statsLine, type Heart } from '@/lib/hearts';
import { subtypeOf } from '@/lib/item-types';
import { loungeById } from '@/lib/lounges';
import { usePlacePhotoFor } from '@/lib/stored-place-photos';
import { selectAllLoungeReviews, selectAuthReady, selectCurrentUser, selectLikedTrips, selectMyHearts, useStore } from '@/lib/store';
import type { LoungeReview } from '@/lib/types';

type Group = 'all' | 'trips' | 'hotels' | 'places' | 'lounges';
const NO_REVIEWS: LoungeReview[] = [];

/** Everything you've hearted, by kind: trips, hotels, places (things to do) and lounges. */
export default function SavedScreen() {
  const theme = useTheme();
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const hearts = useStore(selectMyHearts);
  const trips = useStore(selectLikedTrips);
  const likedCount = useStore((s) => s.likedTripIds.length);
  const allReviews = useStore(selectAllLoungeReviews);
  useLoad(loadLikedTrips, `${user?.id ?? ''}:${likedCount}`);
  const loungeIds = hearts.filter((h) => h.kind === 'lounge').map((h) => h.key);
  useLoad(() => loadLoungeReviews(loungeIds), loungeIds.join(','));
  const [group, setGroup] = useState<Group>('all');

  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;

  const hotels = hearts.filter((h) => h.kind === 'place' && h.category === 'stay');
  const places = hearts.filter((h) => h.kind === 'place' && h.category !== 'stay');
  const lounges = hearts.filter((h) => h.kind === 'lounge');
  const groups: { value: Group; label: string; count: number }[] = [
    { value: 'all', label: 'All', count: trips.length + hearts.length },
    { value: 'trips', label: 'Trips', count: trips.length },
    { value: 'hotels', label: 'Hotels', count: hotels.length },
    { value: 'places', label: 'Places', count: places.length },
    { value: 'lounges', label: 'Lounges', count: lounges.length },
  ];
  const show = (g: Group, n: number) => n > 0 && (group === 'all' || group === g);
  const empty = trips.length + hearts.length === 0;

  return (
    <Screen>
      <MyTripsTabs active="saved" />
      <ThemedText type="small" themeColor="textSecondary">
        Everything you&apos;ve hearted, to come back to later. To put something in a trip, open it and tap Add to trip.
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

      {empty && (
        <View style={{ gap: Spacing.two }}>
          <ThemedText>Nothing saved yet.</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Tap ♡ on a trip, hotel, place or lounge to keep it here.{' '}
            <Link href="/">
              <ThemedText type="small" style={{ color: Accent }}>
                Explore trips →
              </ThemedText>
            </Link>
          </ThemedText>
        </View>
      )}

      {show('trips', trips.length) && (
        <Section title="Trips" hint="Trips you've hearted from other travellers.">
          <TripGrid>
            {trips.map((t) => (
              <TripCard key={t.id} trip={t} />
            ))}
          </TripGrid>
        </Section>
      )}
      {show('hotels', hotels.length) && (
        <Section title="Hotels">
          <CardGrid>
            {hotels.map((h) => (
              <SavedPlaceCard key={h.key} heart={h} />
            ))}
          </CardGrid>
        </Section>
      )}
      {show('places', places.length) && (
        <Section title="Places" hint="Sights, food and things to do.">
          <CardGrid>
            {places.map((h) => (
              <SavedPlaceCard key={h.key} heart={h} />
            ))}
          </CardGrid>
        </Section>
      )}
      {show('lounges', lounges.length) && (
        <Section title="Lounges">
          <CardGrid>
            {lounges.map((h) => {
              const lounge = loungeById(h.key);
              return lounge ? <LoungeCard key={h.key} lounge={lounge} reviews={allReviews?.[h.key] ?? NO_REVIEWS} /> : null;
            })}
          </CardGrid>
        </Section>
      )}
    </Screen>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: Spacing.two, marginTop: Spacing.two }}>
      <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }}>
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

/** A hearted hotel or place: its photo and name, where it is and its numbers. Opens its place page. */
function SavedPlaceCard({ heart: h }: { heart: Heart }) {
  const category = h.category ?? 'activity';
  const subtype = h.subtype ?? 'other';
  const found = usePlacePhotoFor({ title: h.name, location: h.location, category, subtype, photoUrl: h.photoUrl });
  const stats = useThingStats('place', h.key);
  const [city, place] = [h.key.slice(0, h.key.lastIndexOf('/')), h.key.slice(h.key.lastIndexOf('/') + 1)];
  const href = {
    pathname: '/places/[city]/[place]' as const,
    params: { city, place, name: h.name, cat: category, sub: subtype, ...(h.location ? { where: h.location } : {}) },
  };
  const meta = [h.location, subtypeOf(category, subtype).label, statsLine(stats)].filter(Boolean).join(' · ');
  return (
    <Link href={href} asChild>
      <Pressable style={styles.card}>
        <View>
          <Photo id={h.key} url={found?.url ?? h.photoUrl} icon={subtypeOf(category, subtype).icon} height={180} />
          <View style={styles.overlay}>
            <ThemedText style={styles.title} numberOfLines={2}>
              {h.name}
            </ThemedText>
          </View>
          <HeartButton thing={h} />
        </View>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {meta}
        </ThemedText>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  groups: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four },
  card: { gap: Spacing.two },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.three, gap: 2 },
  title: { color: '#ffffff', fontSize: 18, lineHeight: 23, fontWeight: '700' },
});
