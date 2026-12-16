import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';

import { LinkImportForm } from '@/components/link-import';
import { rankTrips } from '@/components/trip-picker';
import { ThemedText } from '@/components/themed-text';
import { Card, Chip, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { createTrip, loadMyTrips, PlanLimitError, updateTrip } from '@/lib/api';
import { canEditTrip, selectAuthReady, selectCurrentUser, selectMyTrips, useStore } from '@/lib/store';

const NEW = 'new';

/**
 * /trips/import?url=…&trip=… : ideas from a link (TikTok, Instagram, YouTube, a blog, a Google Maps list) or
 * screenshots, into a trip you pick or a new one. Ask AI sends pasted links here; the trip page has the same
 * form under + Add → From a link. When done it opens the trip's Ideas, where the places wait to be added.
 */
export default function ImportIdeasScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const allTrips = useStore(selectMyTrips);
  const { url, trip: tripParam } = useLocalSearchParams<{ url?: string; trip?: string }>();
  const trips = useMemo(() => {
    const mine = allTrips.filter((t) => canEditTrip(t, user?.id ?? null));
    const { suggested, others } = rankTrips(mine, [], undefined);
    return [...suggested, ...others].slice(0, 8);
  }, [allTrips, user?.id]);
  const [picked, setPicked] = useState<string | null>(tripParam ?? null);
  const [error, setError] = useState<string | null>(null);
  // A trip started from here (named after what was read once it's done).
  const created = useRef<string | null>(null);

  useEffect(() => {
    if (user) void loadMyTrips().catch(() => undefined);
  }, [user]);
  // The trip you're most likely planning, until you pick another.
  const chosen = picked ?? trips[0]?.id ?? NEW;

  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;

  const tripFor = async () => {
    setError(null);
    if (chosen !== NEW) return chosen;
    try {
      const trip = await createTrip({ title: 'New trip', visibility: 'private', coverEmoji: '✈️' });
      created.current = trip.id;
      setPicked(trip.id);
      return trip.id;
    } catch (e) {
      if (e instanceof PlanLimitError) router.push('/pricing');
      else setError(e instanceof Error ? e.message : 'Couldn’t start a trip.');
      return null;
    }
  };

  return (
    <Screen>
      <ThemedText type="subtitle">Add ideas from a link</ThemedText>
      <Card style={{ gap: Spacing.three }}>
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="smallBold">Which trip?</ThemedText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
            {trips.map((t) => (
              <Chip key={t.id} label={t.title} selected={chosen === t.id} onPress={() => setPicked(t.id)} />
            ))}
            <Chip label="+ New trip" selected={chosen === NEW} onPress={() => setPicked(NEW)} />
          </View>
          {error ? (
            <ThemedText type="small" style={{ color: '#c0392b' }}>
              {error}
            </ThemedText>
          ) : null}
        </View>
        <LinkImportForm
          initialUrl={url ?? ''}
          tripFor={tripFor}
          onDone={async (result, tripId) => {
            // A trip started here takes its name from what was read ("Mexico City food trip").
            if (created.current === tripId && result.tripTitle) await updateTrip(tripId, { title: result.tripTitle }).catch(() => undefined);
            router.replace(`/trips/${tripId}?tab=ideas`);
          }}
        />
      </Card>
    </Screen>
  );
}
