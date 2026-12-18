import { Link } from 'expo-router';
import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ExploreTabs } from './explore-ui';
import { ThemedText } from './themed-text';

export type FlightTab = 'home' | 'deals' | 'search' | 'points' | 'lounges' | 'airports' | 'airlines';
export const FLIGHT_TABS: { value: FlightTab; label: string; href: '/flights' | '/flights/deals' | '/flights/search' | '/flights/points' | '/flights/lounges' | '/flights/airports' | '/flights/airlines' }[] = [
  { value: 'home', label: 'Home', href: '/flights' },
  { value: 'deals', label: 'Deals', href: '/flights/deals' },
  { value: 'search', label: 'Search', href: '/flights/search' },
  { value: 'points', label: 'Points', href: '/flights/points' },
  { value: 'lounges', label: 'Lounges', href: '/flights/lounges' },
  { value: 'airports', label: 'Airports', href: '/flights/airports' },
  { value: 'airlines', label: 'Airlines', href: '/flights/airlines' },
];

/**
 * Explore → Flights, with its own quiet second row: Home (what's new: deals from home, airline comparisons and news), Deals (cash fares), Search (every
 * flight on a route and date), Points (award trips, then points and miles guides), Lounges (who gets in where), Airports, Airlines
 * and Rewards (programs, tools, how-tos). Each is its own page, so every tab has a link. The row scrolls sideways when it is too long for a phone.
 */
export function FlightTabs({ active, intro, titled }: { active: FlightTab; intro?: string; /** The page shows its own h1. */ titled?: boolean }) {
  const theme = useTheme();
  return (
    <ExploreTabs
      active="flights"
      intro={intro}
      titled={titled}
      sub={
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.scroll, { borderBottomColor: theme.backgroundSelected }]} contentContainerStyle={styles.row} accessibilityRole="tablist">
          {FLIGHT_TABS.map((t) => {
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
