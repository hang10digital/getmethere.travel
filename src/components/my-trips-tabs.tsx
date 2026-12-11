import { Link } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { selectLikedTrips, selectMyHearts, useStore } from '@/lib/store';

import { ThemedText } from './themed-text';

/** "My trips   Saved" as two page titles: the one you're on is dark, the other a quiet link. */
export function MyTripsTabs({ active, right }: { active: 'trips' | 'saved'; right?: React.ReactNode }) {
  const theme = useTheme();
  const saved = useStore(selectMyHearts).length + useStore(selectLikedTrips).length;
  const tab = (key: 'trips' | 'saved', label: string, href: '/trips' | '/saved') => (
    <Link href={href} accessibilityRole="tab" accessibilityState={{ selected: active === key }}>
      <ThemedText type="subtitle" style={[styles.tab, active !== key && { color: theme.textSecondary, fontWeight: '600' }]}>
        {label}
      </ThemedText>
    </Link>
  );
  return (
    <View style={styles.row}>
      <View style={styles.tabs} accessibilityRole="tablist">
        {tab('trips', 'My trips', '/trips')}
        {tab('saved', saved ? `Saved ${saved}` : 'Saved', '/saved')}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.three },
  tabs: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.four },
  tab: { fontSize: 30, lineHeight: 36 },
});
