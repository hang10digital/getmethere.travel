import { router } from 'expo-router';
import { useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import { TripCard } from '@/components/trip-card';
import { Button, ErrorText, Row, Screen } from '@/components/ui';
import {
  copyTrip,
  PlanLimitError,
  selectCurrentUser,
  selectLiked,
  selectPublicTrips,
  toggleLike,
  useStore,
} from '@/lib/store';
import type { Trip } from '@/lib/types';

export default function DiscoverScreen() {
  const trips = useStore(selectPublicTrips);
  return (
    <Screen>
      <ThemedText type="subtitle">Trips worth stealing</ThemedText>
      <ThemedText themeColor="textSecondary">
        Real itineraries from other travellers. Copy one to your trips and make it your own.
      </ThemedText>
      {trips.map((trip) => (
        <PublicTrip key={trip.id} trip={trip} />
      ))}
    </Screen>
  );
}

function PublicTrip({ trip }: { trip: Trip }) {
  const user = useStore(selectCurrentUser);
  const liked = useStore(selectLiked(trip.id), trip.id);
  const [error, setError] = useState<string | null>(null);

  const requireSignIn = () => {
    router.push('/sign-in');
  };

  const onCopy = () => {
    if (!user) return requireSignIn();
    try {
      const copy = copyTrip(trip.id);
      router.push(`/trips/${copy.id}`);
    } catch (e) {
      if (e instanceof PlanLimitError) router.push('/pricing');
      else setError((e as Error).message);
    }
  };

  return (
    <TripCard
      trip={trip}
      footer={
        <>
          <Row>
            <Button label="Copy to my trips" onPress={onCopy} />
            <Button
              label={liked ? 'Liked' : 'Like'}
              variant="secondary"
              onPress={() => (user ? toggleLike(trip.id) : requireSignIn())}
            />
          </Row>
          <ErrorText message={error} />
        </>
      }
    />
  );
}
