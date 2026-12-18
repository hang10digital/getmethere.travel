import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { heading, ThemedText } from '@/components/themed-text';
import { TripCover } from '@/components/trip-cover';
import { Button, ErrorText, Row, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { joinTrip, previewInvite, type InvitePreview } from '@/lib/api';
import { formatRange } from '@/lib/dates';
import { canEditTrip, selectAuthReady, selectCurrentUser, selectTrip, useStore } from '@/lib/store';

/** Where an invite link lands: shows the trip, then adds you as a co-planner. */
export default function JoinScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const [preview, setPreview] = useState<InvitePreview | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useLoad(async () => setPreview(await previewInvite(code)), `${code}:${authReady}`);
  const trip = useStore(selectTrip(preview?.tripId ?? ''), preview?.tripId ?? '');

  if (preview === undefined || !authReady) return null;
  if (!preview) {
    return (
      <Screen>
        <ThemedText type="subtitle">This invite link has expired</ThemedText>
        <ThemedText themeColor="textSecondary">Ask whoever sent it for a new one.</ThemedText>
      </Screen>
    );
  }
  // Already planning this trip? Go straight there.
  if (user && trip && canEditTrip(trip, user.id)) return <Redirect href={`/trips/${trip.id}`} />;

  const here = `/join/${code}`;
  const join = async () => {
    setBusy(true);
    setError(null);
    try {
      const tripId = await joinTrip(code);
      router.replace(`/trips/${tripId}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <ThemedText type="small" themeColor="textSecondary">
        {preview.ownerName} invited you to {preview.linkRole === 'viewer' ? 'follow a trip' : preview.linkRole === 'contributor' ? 'help with a trip' : 'plan a trip together'}
      </ThemedText>
      <TripCover trip={{ id: preview.tripId, coverUrl: preview.coverUrl, coverEmoji: preview.coverEmoji }} height={280}>
        <View style={styles.overlay}>
          {preview.startDate && preview.endDate ? (
            <ThemedText style={styles.dates}>{formatRange(preview.startDate, preview.endDate)}</ThemedText>
          ) : null}
          <ThemedText {...heading(1)} style={styles.title}>{preview.title}</ThemedText>
        </View>
      </TripCover>
      <ThemedText themeColor="textSecondary">
        {preview.planners === 1 ? `${preview.ownerName} is planning it so far.` : `${preview.planners} people are on it.`}{' '}
        {preview.linkRole === 'viewer'
          ? 'Join to see the whole plan as it comes together and chat with the group.'
          : preview.linkRole === 'contributor'
            ? 'Join to suggest ideas, vote on plans and chat with the group.'
            : 'Join to add flights, stays and ideas, and see every change as it happens.'}
      </ThemedText>
      {user ? (
        <Button label={busy ? 'Joining...' : 'Join this trip'} disabled={busy} onPress={join} />
      ) : (
        <Row>
          <Button label="Create an account to join" onPress={() => router.push(`/sign-in?create=1&next=${encodeURIComponent(here)}`)} />
          <Button label="I have an account" variant="secondary" onPress={() => router.push(`/sign-in?next=${encodeURIComponent(here)}`)} />
        </Row>
      )}
      <ErrorText message={error} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, gap: Spacing.one },
  dates: { color: '#ffffff', fontSize: 15, fontWeight: '600' },
  title: { color: '#ffffff', fontSize: 32, lineHeight: 38, fontWeight: '800' },
});
