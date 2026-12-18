import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';
import { Button, Card, ErrorText, Row, Screen } from './ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { deleteTrip, updateTrip } from '@/lib/api';
import { formatRange, monthLabel } from '@/lib/dates';
import { canCreateTrip, planById } from '@/lib/plans';
import { selectCurrentUser, selectOwnedTripCount, useStore } from '@/lib/store';
import type { Trip } from '@/lib/types';

/**
 * Archived trips are locked away (trip-archive-lock.sql): kept, but nobody can open or change them, and they don't
 * count toward the trip cap, profile numbers or badges. Only the owner sees one (name and dates), to bring it back
 * or delete it. Bringing it back needs room under the cap, so archiving can't be used to get past it.
 */
export const ARCHIVED_NOTE = "Locked away: nobody can open or change it, and it doesn't count toward your trip limit, profile numbers or badges.";

function useArchivedActions(trip: Trip) {
  const user = useStore(selectCurrentUser);
  const owned = useStore(selectOwnedTripCount);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const plan = user ? planById(user.plan) : null;
  const room = !!user && canCreateTrip(user.plan, owned);
  const run = async (f: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await f();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };
  const fullNote =
    room || !plan
      ? null
      : `You're using all ${plan.tripLimit} trips on ${plan.name}. Archive or delete another trip${plan.id === 'planner' ? '' : ', or upgrade'}, to bring this one back.`;
  return {
    busy,
    error,
    room,
    fullNote,
    planId: plan?.id,
    confirmingDelete,
    setConfirmingDelete,
    unarchive: () => run(() => updateTrip(trip.id, { archived: false })),
    remove: () => run(() => deleteTrip(trip.id)),
  };
}

function Actions({ trip, a, size = 'md', after }: { trip: Trip; a: ReturnType<typeof useArchivedActions>; size?: 'md' | 'sm'; after?: () => void }) {
  if (a.confirmingDelete) {
    return (
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="small">{`Delete "${trip.title}" and everything in it for good? This can't be undone.`}</ThemedText>
        <Row>
          <Button label="Cancel" size={size} variant="tertiary" onPress={() => a.setConfirmingDelete(false)} />
          <Button label="Delete for good" size={size} variant="danger" disabled={a.busy} onPress={() => a.remove().then((ok) => ok && after?.())} />
        </Row>
      </View>
    );
  }
  return (
    <View style={{ gap: Spacing.one }}>
      <Row>
        <Button label="Unarchive" size={size} variant="secondary" disabled={!a.room || a.busy} onPress={a.unarchive} />
        <Button label="Delete" size={size} variant="dangerOutline" onPress={() => a.setConfirmingDelete(true)} />
        {!a.room && a.planId && a.planId !== 'planner' ? <Button label="See plans" size={size} variant="tertiary" onPress={() => router.push('/pricing')} /> : null}
      </Row>
      {a.fullNote ? (
        <ThemedText type="small" themeColor="textSecondary">
          {a.fullNote}
        </ThemedText>
      ) : null}
    </View>
  );
}

function whenText(trip: Trip) {
  return trip.startDate && trip.endDate ? formatRange(trip.startDate, trip.endDate) : trip.roughMonth ? `~${monthLabel(trip.roughMonth)}` : 'No dates';
}

/** My travel → Archived: the trip's name and dates only, with Unarchive and Delete. Not a link: it doesn't open. */
export function ArchivedTripCard({ trip }: { trip: Trip }) {
  const theme = useTheme();
  const a = useArchivedActions(trip);
  return (
    <Card>
      <Row style={{ alignItems: 'center', flexWrap: 'nowrap' }}>
        <LineIcon name="lock" color={theme.textSecondary} size={18} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <ThemedText type="smallBold" numberOfLines={1}>
            {trip.title}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {[trip.destination, whenText(trip)].filter(Boolean).join(' · ')}
          </ThemedText>
        </View>
      </Row>
      <Actions trip={trip} a={a} size="sm" />
      <ErrorText message={a.error} />
    </Card>
  );
}

/** The trip page of an archived trip, for its owner. Everyone else gets "Trip not found". */
export function ArchivedTripView({ trip }: { trip: Trip }) {
  const theme = useTheme();
  const a = useArchivedActions(trip);
  return (
    <Screen>
      <View style={styles.wrap}>
        <LineIcon name="lock" color={theme.textSecondary} size={40} />
        <ThemedText type="subtitle" style={styles.centre}>
          {trip.title}
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.centre}>
          {`This trip is archived. ${ARCHIVED_NOTE} Unarchive it to open it again.`}
        </ThemedText>
        <Actions trip={trip} a={a} after={() => router.replace('/trips')} />
        <ErrorText message={a.error} />
        <Button label="My travel" variant="tertiary" style={{ alignSelf: 'center' }} onPress={() => router.replace('/trips')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: Spacing.three, paddingVertical: 72 },
  centre: { textAlign: 'center', maxWidth: 480 },
});
