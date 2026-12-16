import { Link } from 'expo-router';
import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ExploreTabs } from './explore-ui';
import { ThemedText } from './themed-text';

export type TripTab = 'home' | 'trips' | 'lists' | 'days';
const TABS: { value: TripTab; label: string; href: '/discover' | '/discover/trips' | '/discover/lists' | '/discover/days' }[] = [
  { value: 'home', label: 'Home', href: '/discover' },
  { value: 'trips', label: 'Trips', href: '/discover/trips' },
  { value: 'lists', label: 'Lists', href: '/discover/lists' },
  { value: 'days', label: 'Sample days', href: '/discover/days' },
];

/**
 * Discover → Trips, with the same quiet second row as Flights and Hotels: Home (popular trips, lists and
 * days), Trips (whole itineraries), Lists (travellers' favourite spots) and Sample days (one real day in a place), each from every
 * city. Each is its own page, so every tab has a link.
 */
export function TripTabs({ active, intro }: { active: TripTab; intro?: string }) {
  const theme = useTheme();
  return (
    <ExploreTabs
      active="trips"
      intro={intro}
      sub={
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.scroll, { borderBottomColor: theme.backgroundSelected }]} contentContainerStyle={styles.row} accessibilityRole="tablist">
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
