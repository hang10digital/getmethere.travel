import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { CardAction, TripCard, TripGrid } from '@/components/trip-card';
import { ErrorText, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { copyTrip, loadPublicTrips, PlanLimitError, toggleLike } from '@/lib/api';
import { selectCurrentUser, selectLiked, selectPublicTrips, useStore } from '@/lib/store';
import type { Trip } from '@/lib/types';

export default function DiscoverScreen() {
  const trips = useStore(selectPublicTrips);
  const { loading, error } = useLoad(loadPublicTrips, 'public');
  return (
    <Screen>
      <ThemedText type="subtitle">Trips worth stealing</ThemedText>
      <ThemedText themeColor="textSecondary">
        Real itineraries from other travellers. Copy one to your trips and make it your own.
      </ThemedText>
      <ErrorText message={error} />
      {!loading && trips.length === 0 && (
        <ThemedText themeColor="textSecondary">No public trips yet. Make one of yours public to be the first.</ThemedText>
      )}
      <TripGrid>
        {trips.map((trip) => (
          <PublicTrip key={trip.id} trip={trip} />
        ))}
      </TripGrid>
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

  const onCopy = async () => {
    if (!user) return requireSignIn();
    try {
      const copyId = await copyTrip(trip.id);
      router.push(`/trips/${copyId}`);
    } catch (e) {
      if (e instanceof PlanLimitError) router.push('/pricing');
      else setError((e as Error).message);
    }
  };

  return (
    <View style={{ flex: 1, gap: Spacing.one }}>
      <TripCard
        trip={trip}
        actions={
          <>
            <CardAction
              label={`${liked ? '♥' : '♡'} ${trip.likes}`}
              active={liked}
              onPress={() => (user ? toggleLike(trip.id).catch((e: Error) => setError(e.message)) : requireSignIn())}
            />
            <CardAction label="Copy" onPress={onCopy} />
          </>
        }
      />
      <ErrorText message={error} />
    </View>
  );
}
