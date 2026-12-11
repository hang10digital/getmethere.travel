import { Link, Redirect, router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { MyTripsTabs } from '@/components/my-trips-tabs';
import { ThemedText } from '@/components/themed-text';
import { TripCard, TripGrid } from '@/components/trip-card';
import { Button, Card, Chip, ErrorText, Row, Screen } from '@/components/ui';
import { Accent } from '@/constants/theme';
import { canCreateTrip, planById } from '@/lib/plans';
import { useLoad } from '@/hooks/use-load';
import { loadLikedTrips, loadMyTrips, loadUnreadComments, setRsvp } from '@/lib/api';
import { memberOf, ROLE_LABEL, RSVP_CHOICES, RSVP_LABEL } from '@/lib/group';
import { selectUnread, selectAuthReady, selectCurrentUser, selectMyTrips, selectLikedTrips, selectOwnedTripCount, useStore } from '@/lib/store';

export default function MyTripsScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const trips = useStore(selectMyTrips);
  const owned = useStore(selectOwnedTripCount);
  const { loading, error } = useLoad(loadMyTrips, user?.id ?? '');
  // Other people's trips you hearted, below your own.
  const liked = useStore(selectLikedTrips);
  const likedCount = useStore((s) => s.likedTripIds.length);
  useLoad(loadLikedTrips, `${user?.id ?? ''}:${likedCount}`);
  const users = useStore((s) => s.users);
  const [rsvpError, setRsvpError] = useState<string | null>(null);
  // New chat messages on each trip, shown on its card.
  useLoad(loadUnreadComments, user?.id ?? '');
  const snapshot = useStore((s) => s);
  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;

  const plan = planById(user.plan);
  // Trips someone added you to that you haven't answered yet come first.
  const invites = trips.filter((t) => memberOf(t, user.id)?.rsvp === 'invited');
  const others = trips.filter((t) => !invites.includes(t));
  const nameOf = (id?: string) => users.find((u) => u.id === id)?.name.split(' ')[0] ?? 'Someone';
  const noteFor = (t: (typeof trips)[number]) => {
    const unread = selectUnread(t.id)(snapshot);
    const base = baseNote(t);
    return unread ? `💬 ${unread} new · ${base}` : base;
  };
  const baseNote = (t: (typeof trips)[number]) => {
    if (t.ownerId === user.id) {
      const n = t.memberIds.length;
      const vis = t.visibility === 'public' ? 'Public' : t.visibility === 'unlisted' ? 'Anyone with the link' : 'Private';
      return n ? `${vis} · ${n + 1} people` : vis;
    }
    const m = memberOf(t, user.id);
    return m ? `${nameOf(t.ownerId)}'s trip · ${RSVP_LABEL[m.rsvp]} · ${ROLE_LABEL[m.role].toLowerCase()}` : "You're co-planning this trip";
  };
  const canCreate = canCreateTrip(user.plan, owned);

  return (
    <Screen>
      <MyTripsTabs active="trips" right={<Button label="New trip" onPress={() => router.push(canCreate ? '/trips/new' : '/pricing')} />} />
      {plan.tripLimit !== null && (
        <ThemedText type="small" themeColor="textSecondary">
          {owned} of {plan.tripLimit} free trips used. {!canCreate && 'Upgrade to plan more trips.'}
        </ThemedText>
      )}
      <ErrorText message={error} />
      {invites.length > 0 && (
        <View style={{ gap: 12 }}>
          <ThemedText type="smallBold">You&apos;re invited</ThemedText>
          <TripGrid>
            {invites.map((t) => {
              const m = memberOf(t, user.id)!;
              return (
                <View key={t.id} style={{ gap: 8 }}>
                  <TripCard trip={t} note={`${nameOf(m.invitedBy ?? t.ownerId)} invited you · ${ROLE_LABEL[m.role].toLowerCase()}`} />
                  <Row>
                    {RSVP_CHOICES.map((c) => (
                      <Chip key={c.value} label={c.label} onPress={() => setRsvp(t.id, c.value).catch((e: Error) => setRsvpError(e.message))} />
                    ))}
                  </Row>
                </View>
              );
            })}
          </TripGrid>
          <ErrorText message={rsvpError} />
        </View>
      )}
      {loading && trips.length === 0 ? null : trips.length === 0 ? (
        <Card>
          <ThemedText>No trips yet. Start one, or copy a trip from Discover.</ThemedText>
        </Card>
      ) : others.length ? (
        <TripGrid>
          {others.map((t) => (
            <TripCard key={t.id} trip={t} note={noteFor(t)} />
          ))}
        </TripGrid>
      ) : null}

      {liked.length > 0 && (
        <>
          <ThemedText type="subtitle" style={{ fontSize: 22, marginTop: 16 }}>
            Liked
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Trips you&apos;ve hearted from other travellers.{' '}
            <Link href="/saved">
              <ThemedText type="small" style={{ color: Accent }}>
                Hotels, places and lounges you&apos;ve hearted are in Saved →
              </ThemedText>
            </Link>
          </ThemedText>
          <TripGrid>
            {liked.map((t) => (
              <TripCard key={t.id} trip={t} />
            ))}
          </TripGrid>
        </>
      )}
    </Screen>
  );
}
