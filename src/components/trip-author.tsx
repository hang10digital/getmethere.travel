import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { toggleLike } from '@/lib/api';
import { selectCurrentUser, selectLiked, useStore } from '@/lib/store';
import type { Trip, User } from '@/lib/types';
import { askToJoin } from '@/lib/join-prompt';

import { Avatar } from './avatar';
import { FollowButton } from './follow-button';
import { HoverHint } from './hover-hint';
import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';

/**
 * Shown on someone else's trip: who made it (tap through to their profile, or follow them), then the
 * trip's two quiet actions side by side: save it (to My travel → Saved) and copy it.
 */
export function TripAuthorBar({
  trip,
  owner,
  onError,
  onCopy,
}: {
  trip: Trip;
  owner: User | null;
  onError: (message: string) => void;
  onCopy?: () => void;
}) {
  const theme = useTheme();
  const me = useStore(selectCurrentUser);
  const liked = useStore(selectLiked(trip.id), trip.id);
  const [busy, setBusy] = useState(false);

  const signedIn = (action: () => Promise<unknown>) => async () => {
    if (!me) return askToJoin({ reason: 'save', name: 'this trip' });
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
            <Avatar user={owner} size={28} />
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flexShrink: 1 }}>
              by <ThemedText type="smallBold">{owner.name}</ThemedText>
            </ThemedText>
          </Pressable>
          <ThemedText type="small" themeColor="textSecondary">
            ·
          </ThemedText>
          <FollowButton userId={owner.id} onError={onError} variant="text" />
        </View>
      ) : (
        <View />
      )}
      <View style={styles.actions}>
        <HoverHint label={liked ? `Saved · tap to remove · ${trip.likes} saved` : `Save this trip to My travel · saved by ${trip.likes} ${trip.likes === 1 ? 'traveller' : 'travellers'}`} align="right">
        <Pressable
          onPress={signedIn(() => toggleLike(trip.id))}
          disabled={busy}
          hitSlop={8}
          style={({ pressed }) => [styles.action, pressed && { backgroundColor: theme.backgroundElement }]}
          accessibilityRole="button"
          accessibilityState={{ selected: liked }}
          accessibilityLabel={liked ? 'Remove this trip from Saved' : 'Save this trip to My travel'}>
          <LineIcon name="bookmark" color={liked ? Accent : theme.text} fill={liked ? Accent : undefined} size={16} />
          <ThemedText type="small" style={{ color: liked ? Accent : theme.text, fontWeight: '600' }}>
            {trip.likes}
          </ThemedText>
        </Pressable>
        </HoverHint>
        {onCopy ? (
          <Pressable
            onPress={onCopy}
            hitSlop={8}
            style={({ pressed }) => [styles.action, pressed && { backgroundColor: theme.backgroundElement }]}
            accessibilityRole="button"
            accessibilityLabel="Copy this trip to my trips">
            <ThemedText type="small" style={{ fontWeight: '600' }}>
              ⧉ Copy
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', rowGap: Spacing.two, columnGap: Spacing.two },
  author: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  action: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 8, paddingHorizontal: Spacing.two, paddingVertical: Spacing.one },
});
