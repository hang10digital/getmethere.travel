import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ExploreTabs } from './explore-ui';
import { ThemedText } from './themed-text';

export type FlightTab = 'deals' | 'search' | 'points' | 'lounges' | 'guides';
const TABS: { value: FlightTab; label: string; href: '/flights' | '/flights/search' | '/flights/points' | '/flights/lounges' | '/flights/guides' }[] = [
  { value: 'deals', label: 'Deals', href: '/flights' },
  { value: 'search', label: 'Search', href: '/flights/search' },
  { value: 'points', label: 'Points', href: '/flights/points' },
  { value: 'lounges', label: 'Lounges', href: '/flights/lounges' },
  { value: 'guides', label: 'Guides', href: '/flights/guides' },
];

/**
 * Explore → Flights, with its own quiet second row: Deals (cash fares, the default), Search (every
 * flight on a route and date), Points (award trips, calculators, programs), Lounges (who gets in where) and Guides (airports,
 * airlines, how-tos). Each is its own page, so every tab has a link.
 */
export function FlightTabs({ active, intro }: { active: FlightTab; intro?: string }) {
  const theme = useTheme();
  return (
    <ExploreTabs
      active="flights"
      intro={intro}
      sub={
        <View style={[styles.row, { borderBottomColor: theme.backgroundSelected }]} accessibilityRole="tablist">
          {TABS.map((t) => {
            const on = t.value === active;
            return (
              <Link key={t.value} href={t.href} asChild>
                <Pressable accessibilityRole="tab" accessibilityState={{ selected: on }} style={StyleSheet.flatten([styles.tab, on ? styles.on : undefined])}>
                  <ThemedText type={on ? 'smallBold' : 'small'} themeColor={on ? 'text' : 'textSecondary'}>
                    {t.label}
                  </ThemedText>
                </Pressable>
              </Link>
            );
          })}
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.four, borderBottomWidth: 1, marginTop: Spacing.one, marginBottom: Spacing.one },
  tab: { paddingTop: Spacing.one, paddingBottom: Spacing.two, marginBottom: -1, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  on: { borderBottomColor: Accent },
});
