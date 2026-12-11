import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { setSaved, toggleLike } from '@/lib/api';
import { selectCurrentUser, selectLiked, selectSaved, useStore } from '@/lib/store';
import type { Trip, User } from '@/lib/types';

import { Avatar } from './avatar';
import { FollowButton } from './follow-button';
import { ThemedText } from './themed-text';

/**
 * Shown on someone else's trip: who made it (tap through to their profile, or follow them), and quiet
 * ways to keep the trip: like it, or save it to My trips → Saved. Copying lives on the cover.
 */
export function TripAuthorBar({ trip, owner, onError }: { trip: Trip; owner: User | null; onError: (message: string) => void }) {
  const me = useStore(selectCurrentUser);
  const liked = useStore(selectLiked(trip.id), trip.id);
  const saved = useStore(selectSaved(trip.id), trip.id);
  const [busy, setBusy] = useState(false);

  const signedIn = (action: () => Promise<unknown>) => async () => {
    if (!me) return router.push('/sign-in');
    setBusy(true);
    try {
      await action();
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.bar}>
      {owner ? (
        <View style={styles.author}>
          <Pressable
            onPress={() => router.push(`/people/${owner.id}`)}
            accessibilityRole="link"
            accessibilityLabel={`${owner.name}'s profile`}
            style={styles.author}>
            <Avatar user={owner} size={32} />
            <View>
              <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 11, lineHeight: 14 }}>
                Trip by
              </ThemedText>
              <ThemedText type="smallBold">{owner.name}</ThemedText>
            </View>
          </Pressable>
          <FollowButton userId={owner.id} onError={onError} />
        </View>
      ) : (
        <View />
      )}
      <View style={styles.actions}>
        <Pressable
          onPress={signedIn(() => toggleLike(trip.id))}
          disabled={busy}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityState={{ selected: liked }}
          accessibilityLabel={liked ? 'Unlike this trip' : 'Like this trip'}>
          <ThemedText type="smallBold" style={{ color: liked ? Accent : undefined }} themeColor={liked ? undefined : 'textSecondary'}>
            {liked ? '♥' : '♡'} {trip.likes}
          </ThemedText>
        </Pressable>
        <Pressable
          onPress={signedIn(() => setSaved(trip.id, !saved))}
          disabled={busy}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityState={{ selected: saved }}
          accessibilityLabel={saved ? 'Remove from saved trips' : 'Save this trip'}>
          <ThemedText type="smallBold" style={{ color: saved ? Accent : undefined }} themeColor={saved ? undefined : 'textSecondary'}>
            {saved ? '★ Saved' : '☆ Save'}
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: Spacing.three },
  author: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.four },
});
