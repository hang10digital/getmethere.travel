import { Link } from 'expo-router';
import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ExploreTabs } from './explore-ui';
import { ThemedText } from './themed-text';

export type HotelTab = 'home' | 'deals' | 'search' | 'points' | 'brands';
export const HOTEL_TABS: { value: HotelTab; label: string; href: '/hotels' | '/hotels/browse' | '/hotels/search' | '/hotels/points' | '/hotels/brands' }[] = [
  { value: 'home', label: 'Home', href: '/hotels' },
  { value: 'deals', label: 'Browse', href: '/hotels/browse' },
  { value: 'search', label: 'Search', href: '/hotels/search' },
  { value: 'points', label: 'Points', href: '/hotels/points' },
  { value: 'brands', label: 'Brands', href: '/hotels/brands' },
];

/**
 * Explore → Hotels, with the same quiet second row as Flights: Home (hotel picks, offers and points), Browse (hotels we like),
 * Search (every hotel in a place, with prices for your dates), Points (award stays, then hotel programs),
 * Brands (hotel groups and their brands) and Rewards (programs, tools, how-tos). The row scrolls sideways on a narrow phone. Each is its own page, so every tab has a link.
 */
export function HotelTabs({ active, intro, titled }: { active: HotelTab; intro?: string; /** The page shows its own h1. */ titled?: boolean }) {
  const theme = useTheme();
  return (
    <ExploreTabs
      active="hotels"
      intro={intro}
      titled={titled}
      sub={
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.scroll, { borderBottomColor: theme.backgroundSelected }]} contentContainerStyle={styles.row} accessibilityRole="tablist">
          {HOTEL_TABS.map((t) => {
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
        </ScrollView>
      }
    />
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0, borderBottomWidth: 1, marginTop: Spacing.one, marginBottom: Spacing.one },
  row: { flexDirection: 'row', gap: Spacing.four },
  tab: { paddingTop: Spacing.one, paddingBottom: Spacing.two, marginBottom: -1, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  on: { borderBottomColor: Accent },
});
