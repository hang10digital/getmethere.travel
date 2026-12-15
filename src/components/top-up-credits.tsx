import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { formatCredits } from '@/lib/ai-trip';

import { ThemedText } from './themed-text';
import { Button } from './ui';

/**
 * Out of Travel credits: a friendly nudge to top up, never an upgrade wall. Every plan can use the AI features
 * (planner, assistant) as long as there are credits, and anyone can add a credit pack.
 * `monthly` is the plan's monthly allowance (0 on Free), so we can mention the refill on the 1st.
 */
export function TopUpCredits({ monthly, what = 'keep going' }: { monthly: number; what?: string }) {
  return (
    <View style={[styles.card, { backgroundColor: `${Accent}0F`, borderColor: `${Accent}40` }]}>
      <ThemedText type="smallBold">✨ You&apos;re out of Travel credits</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {monthly
          ? `Top up with a credit pack to ${what} now, or wait for your ${formatCredits(monthly)} new credits on the 1st. Credits from packs never expire.`
          : `Top up with a credit pack to ${what}. Packs work on every plan, Free included, and never expire.`}
      </ThemedText>
      <View style={{ flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap' }}>
        <Button label="Top up credits" onPress={() => router.push('/account/billing?show=credits')} />
        {monthly ? null : <Button label="See plans" variant="secondary" onPress={() => router.push('/pricing')} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.two, padding: Spacing.three, borderRadius: 16, borderWidth: 1 },
});
