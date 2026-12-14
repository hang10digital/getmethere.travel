import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ExploreTabs } from './explore-ui';
import { ThemedText } from './themed-text';

export type HotelTab = 'deals' | 'search' | 'points' | 'guides';
const TABS: { value: HotelTab; label: string; href: '/hotels' | '/hotels/search' | '/hotels/points' | '/hotels/guides' }[] = [
  { value: 'deals', label: 'Browse', href: '/hotels' },
  { value: 'search', label: 'Search', href: '/hotels/search' },
  { value: 'points', label: 'Points', href: '/hotels/points' },
  { value: 'guides', label: 'Guides', href: '/hotels/guides' },
];

/**
 * Explore → Hotels, with the same quiet second row as Flights: Browse (hotels we like, the default),
 * Search (every hotel in a place, with prices for your dates), Points (award stays and hotel programs)
 * and Guides (brands, programs, where to stay). Each is its own page, so every tab has a link.
 */
export function HotelTabs({ active, intro }: { active: HotelTab; intro?: string }) {
  const theme = useTheme();
  return (
    <ExploreTabs
      active="hotels"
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
