import { Redirect, router } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { TripCard } from '@/components/trip-card';
import { Button, Card, Row, Screen } from '@/components/ui';
import { canCreateTrip, planById } from '@/lib/plans';
import { selectCurrentUser, selectMyTrips, selectOwnedTripCount, useStore } from '@/lib/store';

export default function MyTripsScreen() {
  const user = useStore(selectCurrentUser);
  const trips = useStore(selectMyTrips);
  const owned = useStore(selectOwnedTripCount);
  if (!user) return <Redirect href="/sign-in" />;

  const plan = planById(user.plan);
  const canCreate = canCreateTrip(user.plan, owned);

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <ThemedText type="subtitle">My trips</ThemedText>
        <Button
          label="New trip"
          onPress={() => router.push(canCreate ? '/trips/new' : '/pricing')}
        />
      </Row>
      {plan.tripLimit !== null && (
        <ThemedText type="small" themeColor="textSecondary">
          {owned} of {plan.tripLimit} free trips used.{' '}
          {!canCreate && 'Upgrade to plan more trips.'}
        </ThemedText>
      )}
      {trips.length === 0 ? (
        <Card>
          <ThemedText>No trips yet. Start one, or copy a trip from Discover.</ThemedText>
        </Card>
      ) : (
        trips.map((t) => (
          <TripCard
            key={t.id}
            trip={t}
            footer={
              t.ownerId !== user.id ? (
                <ThemedText type="small" themeColor="textSecondary">
                  You are a co-planner on this trip
                </ThemedText>
              ) : undefined
            }
          />
        ))
      )}
    </Screen>
  );
}
