import { Redirect, router } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { TripCard, TripGrid } from '@/components/trip-card';
import { Button, Card, ErrorText, Row, Screen } from '@/components/ui';
import { canCreateTrip, planById } from '@/lib/plans';
import { useLoad } from '@/hooks/use-load';
import { loadMyTrips, loadSavedTrips } from '@/lib/api';
import { selectAuthReady, selectCurrentUser, selectMyTrips, selectOwnedTripCount, selectSavedTrips, useStore } from '@/lib/store';

export default function MyTripsScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const trips = useStore(selectMyTrips);
  const owned = useStore(selectOwnedTripCount);
  const { loading, error } = useLoad(loadMyTrips, user?.id ?? '');
  // Other people's trips you saved, below your own.
  const saved = useStore(selectSavedTrips);
  const savedCount = useStore((s) => (s.savedTripIds ?? []).length);
  useLoad(loadSavedTrips, `${user?.id ?? ''}:${savedCount}`);
  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;

  const plan = planById(user.plan);
  const canCreate = canCreateTrip(user.plan, owned);

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <ThemedText type="subtitle">My trips</ThemedText>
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
        <TripGrid>
          {trips.map((t) => (
            <TripCard
              key={t.id}
              trip={t}
              note={
                t.ownerId !== user.id
                  ? "You're co-planning this trip"
                  : t.visibility === 'public'
                    ? 'Public'
                    : t.visibility === 'unlisted'
                      ? 'Anyone with the link'
                      : 'Private'
              }
            />
          ))}
        </TripGrid>
      )}

      {saved.length > 0 && (
        <>
          <ThemedText type="subtitle" style={{ fontSize: 22, marginTop: 16 }}>
            Saved
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Trips you saved from other travellers. Only you can see this list.
          </ThemedText>
          <TripGrid>
            {saved.map((t) => (
              <TripCard key={t.id} trip={t} />
            ))}
          </TripGrid>
        </>
      )}
    </Screen>
  );
}
