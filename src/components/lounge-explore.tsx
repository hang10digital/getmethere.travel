import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ThemedText } from './themed-text';
import { Button } from './ui';

/** For travellers with no cards in their wallet yet: the one thing that makes this page personal. */
export function WalletNudge({ signedIn }: { signedIn: boolean }) {
  const theme = useTheme();
  return (
    <View style={[styles.nudge, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText style={styles.nudgeIcon}>💳</ThemedText>
      <View style={{ flex: 1, minWidth: 220, gap: 2 }}>
        <ThemedText type="smallBold" style={{ fontSize: 16 }}>
          See which lounges you can get into
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Add your credit cards, memberships and airline status, and every lounge you can use gets a green tick.
        </ThemedText>
      </View>
      <Button label={signedIn ? 'Add your cards' : 'Sign in to add cards'} variant="secondary" onPress={() => router.push(signedIn ? '/settings/wallet' : '/sign-in')} />
    </View>
  );
}

const styles = StyleSheet.create({
  nudge: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.three, borderRadius: 16, padding: Spacing.three + 2, borderLeftWidth: 4, borderLeftColor: Accent },
  nudgeIcon: { fontSize: 28, lineHeight: 34 },
});
