import { ScrollView, StyleSheet } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ExploreTabs } from './explore-ui';
import { SubTab } from './sub-tab';

export type WorldTab = 'home' | 'trips' | 'countries' | 'cities' | 'events' | 'routes' | 'lists' | 'days' | 'questions';
export const WORLD_TABS: { value: WorldTab; label: string; href: '/world' | '/world/trips' | '/world/countries' | '/world/cities' | '/world/events' | '/world/routes' | '/world/lists' | '/world/days' | '/world/questions' }[] = [
  { value: 'home', label: 'Home', href: '/world' },
  { value: 'trips', label: 'Trips', href: '/world/trips' },
  { value: 'countries', label: 'Countries', href: '/world/countries' },
  { value: 'cities', label: 'Cities', href: '/world/cities' },
  { value: 'routes', label: 'Routes', href: '/world/routes' },
  { value: 'events', label: 'Events', href: '/world/events' },
  { value: 'lists', label: 'Lists', href: '/world/lists' },
  { value: 'days', label: 'Sample days', href: '/world/days' },
  { value: 'questions', label: 'Questions', href: '/world/questions' },
];

/**
 * Explore (was World), with the same quiet second row as the other tabs: Home (popular countries and cities,
 * events and guides), Trips (other travellers' trips to copy), Countries, Cities (search and filters), Routes (city-to-city routes from real trips), Events (the world's biggest annual events), Lists (travellers' favourite spots) and
 * Sample days (one real day in a place). Each is its own page, so every tab has a link.
 */
export function WorldTabs({ active, intro, titled }: { active: WorldTab; intro?: string; /** The page shows its own h1. */ titled?: boolean }) {
  const theme = useTheme();
  return (
    <ExploreTabs
      active="world"
      intro={intro}
      titled={titled}
      sub={
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.scroll, { borderBottomColor: theme.backgroundSelected }]} contentContainerStyle={styles.row} accessibilityRole="tablist">
          {WORLD_TABS.map((t) => {
            const on = t.value === active;
            return (
              <SubTab key={t.value} tab={t} on={on} />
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
});
