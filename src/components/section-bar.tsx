import { Link, usePathname } from 'expo-router';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Accent, Spacing, WideContentWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { EXPLORE_TABS, type ExploreTab } from './explore-ui';
import { navMock } from './nav-mock';
import { LineIcon, type LineIconName } from './line-icon';
import { ThemedText } from './themed-text';

const ICONS: Record<ExploreTab, LineIconName> = {
  trips: 'route',
  world: 'globe',
  flights: 'plane',
  hotels: 'bed',
  rewards: 'gift',
  resources: 'lightbulb',
};

/** First path segment → the Discover section it belongs to: the section's own pages and its detail pages. */
const SECTION_OF: Record<string, ExploreTab> = {
  discover: 'trips',
  world: 'world',
  cities: 'world',
  places: 'world',
  countries: 'world',
  lists: 'world',
  flights: 'flights',
  airports: 'flights',
  airlines: 'flights',
  lounges: 'flights',
  hotels: 'hotels',
  'hotel-brands': 'hotels',
  rewards: 'rewards',
  resources: 'resources',
  'how-to': 'resources',
  news: 'resources',
};

/** Which Discover section a page sits in (a tab page or a detail page like a city or an airport), or null. */
export function discoverSectionFor(pathname: string): ExploreTab | null {
  return SECTION_OF[pathname.split('/').filter(Boolean)[0] ?? ''] ?? null;
}

/**
 * The six Discover sections (Trips · World · Flights · Hotels · Rewards · Resources) as one band under the
 * site header, on every Discover page: the section pages and their detail pages (a city, a place, an
 * airport...). It sits outside the page's scroll, so it stays put and you can switch sections from anywhere.
 * Each section's own tabs (Home, Deals, Search...) stay on its pages, under this band.
 */
export function DiscoverSectionBar() {
  const pathname = usePathname();
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const active = discoverSectionFor(pathname);
  if (!active || navMock()) return null;
  const phone = width < 640;
  // Icon over label, like an app's tab bar, with an accent line under the one you're in. All six fit on a phone.
  return (
    <View style={[styles.bar, { backgroundColor: theme.background, borderBottomColor: theme.backgroundSelected }]} accessibilityRole="tablist">
      <View style={[styles.inner, styles.row, phone && styles.rowPhone]}>
        {EXPLORE_TABS.map((t) => {
          const on = t.value === active;
          return (
            <Link key={t.value} href={t.href} asChild>
              <Pressable accessibilityRole="tab" accessibilityState={{ selected: on }} style={StyleSheet.flatten([styles.tab, phone && styles.tabPhone, on && styles.tabOn])}>
                <LineIcon name={ICONS[t.value]} color={on ? Accent : theme.textSecondary} size={phone ? 20 : 22} />
                <ThemedText type={on ? 'smallBold' : 'small'} themeColor={on ? 'text' : 'textSecondary'} style={phone ? styles.labelPhone : undefined}>
                  {t.label}
                </ThemedText>
              </Pressable>
            </Link>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { width: '100%', alignItems: 'center', borderBottomWidth: 1 },
  inner: { width: '100%', maxWidth: WideContentWidth, flexGrow: 0 },
  row: { flexDirection: 'row', alignItems: 'stretch', gap: Spacing.five, paddingHorizontal: Spacing.four },
  rowPhone: { gap: 0, paddingHorizontal: Spacing.one, justifyContent: 'space-between' },
  tab: { alignItems: 'center', gap: 3, paddingTop: Spacing.two + 2, paddingBottom: Spacing.two, paddingHorizontal: Spacing.one, borderBottomWidth: 2, borderBottomColor: 'transparent', marginBottom: -1, minWidth: 64 },
  tabPhone: { flex: 1, minWidth: 0, paddingTop: Spacing.two, paddingHorizontal: 0 },
  tabOn: { borderBottomColor: Accent },
  labelPhone: { fontSize: 12, lineHeight: 16 },
});
