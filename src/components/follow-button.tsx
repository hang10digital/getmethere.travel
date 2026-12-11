import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { setFollowing } from '@/lib/api';
import { selectCurrentUser, selectFollows, useStore } from '@/lib/store';

import { ThemedText } from './themed-text';

/** Follow / Following, as a small outlined pill (or plain text, for busy headers). Hidden on your own profile. */
export function FollowButton({ userId, onError, variant = 'pill' }: { userId: string; onError?: (message: string) => void; variant?: 'pill' | 'text' }) {
  const me = useStore(selectCurrentUser);
  const following = useStore(selectFollows(userId), userId);
  const theme = useTheme();
  const [busy, setBusy] = useState(false);
  if (me?.id === userId) return null;

  const toggle = async () => {
    if (!me) return router.push('/sign-in');
    setBusy(true);
    try {
      await setFollowing(userId, !following);
    } catch (e) {
      onError?.((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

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
  pill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: Spacing.one, alignSelf: 'flex-start' },
});
