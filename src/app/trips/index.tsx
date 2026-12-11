import { Redirect, router } from 'expo-router';
import { View } from 'react-native';

import { LikedThings } from '@/components/liked-things';
import { ThemedText } from '@/components/themed-text';
import { TripCard, TripGrid } from '@/components/trip-card';
import { Button, Card, ErrorText, Row, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { loadMyTrips } from '@/lib/api';
import { canCreateTrip, planById } from '@/lib/plans';
import { selectAuthReady, selectCurrentUser, selectMyTrips, selectOwnedTripCount, useStore } from '@/lib/store';
import type { Trip } from '@/lib/types';

/** Today as YYYY-MM-DD in the traveller's own time zone. */
function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Upcoming (and ongoing) trips nearest first, trips with no dates yet, and past trips newest first. */
function groupTrips(trips: Trip[], today = localToday()) {
  const upcoming: Trip[] = [];
  const drafts: Trip[] = [];
  const past: Trip[] = [];
  for (const t of trips) {
    const end = t.endDate ?? t.startDate;
    if (!t.startDate || !end) drafts.push(t);
    else if (end < today) past.push(t);
    else upcoming.push(t);
  }
  upcoming.sort((a, b) => a.startDate!.localeCompare(b.startDate!));
  past.sort((a, b) => (b.endDate ?? b.startDate!).localeCompare(a.endDate ?? a.startDate!));
  drafts.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { upcoming, drafts, past };
}

/**
 * My Travel: your trips (upcoming nearest first, then ones with no dates yet, then past trips), then
 * everything you've hearted: trips, hotels, places and lounges.
 */
export default function MyTravelScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const trips = useStore(selectMyTrips);
  const owned = useStore(selectOwnedTripCount);
  const { loading, error } = useLoad(loadMyTrips, user?.id ?? '');
  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;

  const plan = planById(user.plan);
  const canCreate = canCreateTrip(user.plan, owned);
  const { upcoming, drafts, past } = groupTrips(trips);
  const note = (t: Trip) =>
    t.ownerId !== user.id ? "You're co-planning this trip" : t.visibility === 'public' ? 'Public' : t.visibility === 'unlisted' ? 'Anyone with the link' : 'Private';
  const grid = (list: Trip[]) => (
    <TripGrid>
      {list.map((t) => (
        <TripCard key={t.id} trip={t} note={note(t)} />
      ))}
    </TripGrid>
  );

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <ThemedText type="subtitle" style={{ fontSize: 30, lineHeight: 36 }}>
          My travel
        </ThemedText>
        <Button label="New trip" onPress={() => router.push(canCreate ? '/trips/new' : '/pricing')} />
      </Row>
      {plan.tripLimit !== null && (
        <ThemedText type="small" themeColor="textSecondary">
          {owned} of {plan.tripLimit} free trips used. {!canCreate && 'Upgrade to plan more trips.'}
        </ThemedText>
      )}
      <ErrorText message={error} />
      {loading && trips.length === 0 ? null : trips.length === 0 ? (
        <Card>
          <ThemedText>No trips yet. Start one, or copy a trip from Discover.</ThemedText>
        </Card>
      ) : (
        <>
          {upcoming.length > 0 && <Section title="Upcoming">{grid(upcoming)}</Section>}
          {drafts.length > 0 && (
            <Section title="No dates yet" hint="Trips you're still dreaming up. Add a flight or a stay and they move up to Upcoming.">
              {grid(drafts)}
            </Section>
          )}
          {past.length > 0 && <Section title="Past trips">{grid(past)}</Section>}
        </>
      )}

      <LikedThings />

      <Section title="Flight alerts" hint="Coming soon: tell us where you'd like to go and we'll let you know when fares from your home airport drop.">
        {null}
      </Section>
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
