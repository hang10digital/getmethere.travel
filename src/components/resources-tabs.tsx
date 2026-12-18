import { type Href } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ExploreTabs } from './explore-ui';
import { SubTab } from './sub-tab';

export type ResourcesTab = 'home' | 'where' | 'how-tos' | 'compare' | 'planes' | 'gear' | 'tools' | 'news';
export const RESOURCES_TABS: { value: ResourcesTab; label: string; href: Href }[] = [
  { value: 'home', label: 'Home', href: '/resources' },
  { value: 'where', label: 'Where to go', href: '/resources/where-to-go' },
  { value: 'how-tos', label: 'How-tos', href: '/resources/how-tos' },
  { value: 'compare', label: 'Compare', href: '/resources/compare' },
  { value: 'planes', label: 'Planes', href: '/resources/planes' },
  { value: 'gear', label: 'Gear', href: '/resources/gear' },
  { value: 'tools', label: 'Tools', href: '/resources/tools' },
  { value: 'news', label: 'News', href: '/resources/news' },
];

/**
 * Explore → Resources, with the same quiet underlined second row as Rewards, Flights and Hotels:
 * Home (slider + a taste of everything), How-tos, Compare (airlines and travel services) and News.
 * Each is its own page; the row scrolls sideways on a phone.
 */
export function ResourcesTabs({ active, intro, titled }: { active: ResourcesTab; intro?: string; /** The page shows its own h1. */ titled?: boolean }) {
  const theme = useTheme();
  return (
    <ExploreTabs
      active="resources"
      intro={intro}
      titled={titled}
      sub={
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.scroll, { borderBottomColor: theme.backgroundSelected }]} contentContainerStyle={styles.row} accessibilityRole="tablist">
          {RESOURCES_TABS.map((t) => {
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
