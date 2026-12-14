import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable } from 'react-native';

import { Accent } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { removeFriend, requestFriend, respondFriend } from '@/lib/api';
import { friendStatus, selectCurrentUser, selectFriendships, useStore } from '@/lib/store';
import { askToJoin } from '@/lib/join-prompt';

import { ThemedText } from './themed-text';

/**
 * Quiet "+ Travel friend" text action. Travel friends are people you actually travel with: they accept
 * your request, and then you can add each other to trips in one tap. Hidden on your own profile.
 */
export function FriendButton({ userId, onError }: { userId: string; onError?: (message: string) => void }) {
  const me = useStore(selectCurrentUser);
  const friendships = useStore(selectFriendships);
  const theme = useTheme();
  const [busy, setBusy] = useState(false);
  if (me?.id === userId) return null;
  const status = friendStatus(friendships, me?.id ?? null, userId);

  const act = async () => {
    if (!me) return askToJoin({ reason: 'follow' });
    setBusy(true);
    try {
      if (status === 'none') await requestFriend(userId);
      else if (status === 'incoming') await respondFriend(userId, true);
      else if (status === 'outgoing') await removeFriend(userId);
      else router.push('/people?tab=friends');
    } catch (e) {
      onError?.((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const label = { none: '+ Travel friend', incoming: 'Accept friend request', outgoing: 'Request sent · Cancel', friends: 'Travel friends ✓' }[status];
  const strong = status === 'none' || status === 'incoming';
  return (
    <Pressable
      onPress={act}
      disabled={busy}
      accessibilityRole="button"
      hitSlop={8}
      style={({ pressed }) => ({ opacity: busy || pressed ? 0.5 : 1, paddingVertical: 2 })}>
      <ThemedText type="smallBold" style={{ color: strong ? Accent : theme.textSecondary }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}
