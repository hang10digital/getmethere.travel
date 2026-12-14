import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { Accent, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { setFollowing } from '@/lib/api';
import { selectCurrentUser, selectFollows, useStore } from '@/lib/store';
import { askToJoin } from '@/lib/join-prompt';

import { ThemedText } from './themed-text';

/**
 * Follow / Following. `pill` is a small outlined pill; `text` is plain accent text for busy headers;
 * `quiet` is "+ Follow" / "Following ✓" text for lists and cards. Hidden on your own profile.
 */
export function FollowButton({
  userId,
  onError,
  variant = 'pill',
}: {
  userId: string;
  onError?: (message: string) => void;
  variant?: 'pill' | 'text' | 'quiet';
}) {
  const me = useStore(selectCurrentUser);
  const following = useStore(selectFollows(userId), userId);
  const theme = useTheme();
  const [busy, setBusy] = useState(false);
  if (me?.id === userId) return null;

  const toggle = async () => {
    if (!me) return askToJoin({ reason: 'follow', resume: () => void setFollowing(userId, true).catch(() => undefined) });
    setBusy(true);
    try {
      await setFollowing(userId, !following);
    } catch (e) {
      onError?.((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (variant === 'quiet') {
    return (
      <Pressable
        onPress={toggle}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel={following ? 'Unfollow' : 'Follow'}
        hitSlop={8}
        style={({ pressed }) => ({ opacity: busy || pressed ? 0.5 : 1, paddingVertical: 2 })}>
        <ThemedText type="smallBold" style={{ color: following ? theme.textSecondary : Accent }}>
          {following ? 'Following ✓' : '+ Follow'}
        </ThemedText>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={toggle}
      disabled={busy}
      accessibilityRole="button"
      hitSlop={8}
      style={variant === 'pill' ? [styles.pill, { borderColor: following ? theme.backgroundSelected : Accent }] : undefined}>
      <ThemedText type="small" style={{ color: following ? theme.textSecondary : Accent, fontWeight: variant === 'text' ? '600' : undefined }}>
        {following ? 'Following' : 'Follow'}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: { borderWidth: 1, borderRadius: Radius.button, paddingHorizontal: Spacing.three, paddingVertical: Spacing.one, alignSelf: 'flex-start' },
});
