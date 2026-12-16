import { Link, usePathname } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Accent, Spacing, WideContentWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { EXPLORE_TABS, type ExploreTab } from './explore-ui';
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

// Preview switch while picking a design: ?nav=a|b|c, remembered for the session. Removed once one is chosen.
type NavStyle = 'a' | 'b' | 'c';
function navStyle(): NavStyle {
  if (typeof window === 'undefined') return 'a';
  const q = new URLSearchParams(window.location.search).get('nav');
  if (q === 'a' || q === 'b' || q === 'c') window.sessionStorage?.setItem('nav-style', q);
  const s = window.sessionStorage?.getItem('nav-style');
  return s === 'b' || s === 'c' ? s : 'a';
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
  if (!active) return null;
  const phone = width < 640;
  const style = navStyle();

  if (style === 'b') {
    // B: icon over label, like an app's bottom bar, with an accent line under the one you're in.
    return (
      <View style={[styles.bar, { backgroundColor: theme.background, borderBottomColor: theme.backgroundSelected }]} accessibilityRole="tablist">
        <View style={[styles.inner, styles.rowB, phone && styles.rowBPhone]}>
          {EXPLORE_TABS.map((t) => {
            const on = t.value === active;
            return (
              <Link key={t.value} href={t.href} asChild>
                <Pressable accessibilityRole="tab" accessibilityState={{ selected: on }} style={StyleSheet.flatten([styles.tabB, phone && styles.tabBPhone, on && styles.tabBOn])}>
                  <LineIcon name={ICONS[t.value]} color={on ? Accent : theme.textSecondary} size={phone ? 20 : 22} />
                  <ThemedText type={on ? 'smallBold' : 'small'} themeColor={on ? 'text' : 'textSecondary'} style={phone ? styles.labelBPhone : undefined}>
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

  if (style === 'c') {
    // C: a quiet tinted strip with bold words and an accent underline; the calmest of the three.
    return (
      <View style={[styles.bar, { backgroundColor: theme.backgroundElement, borderBottomColor: theme.backgroundSelected }]} accessibilityRole="tablist">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.inner} contentContainerStyle={[styles.rowC, phone && styles.rowCPhone]}>
          {EXPLORE_TABS.map((t) => {
            const on = t.value === active;
            return (
              <Link key={t.value} href={t.href} asChild>
                <Pressable accessibilityRole="tab" accessibilityState={{ selected: on }} style={StyleSheet.flatten([styles.tabC, on && styles.tabCOn])}>
                  <ThemedText themeColor={on ? 'text' : 'textSecondary'} style={StyleSheet.flatten([styles.labelC, phone && styles.labelCPhone, on && styles.labelCOn])}>
                    {t.label}
                  </ThemedText>
                </Pressable>
              </Link>
            );
          })}
        </ScrollView>
      </View>
    );
  }

  // A: a row of rounded pills with icons; the one you're in is filled with the accent tint.
  return (
    <View style={[styles.bar, { backgroundColor: theme.background, borderBottomColor: theme.backgroundSelected }]} accessibilityRole="tablist">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.inner} contentContainerStyle={[styles.rowA, phone && styles.rowAPhone]}>
        {EXPLORE_TABS.map((t) => {
          const on = t.value === active;
          return (
            <Link key={t.value} href={t.href} asChild>
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                style={StyleSheet.flatten([styles.pillA, phone && styles.pillAPhone, { borderColor: on ? Accent : theme.backgroundSelected }, on && { backgroundColor: `${Accent}1A` }])}>
                <LineIcon name={ICONS[t.value]} color={on ? Accent : theme.textSecondary} size={phone ? 16 : 18} />
                <ThemedText type="smallBold" themeColor={on ? 'text' : 'textSecondary'} style={on ? { color: Accent } : undefined}>
                  {t.label}
                </ThemedText>
              </Pressable>
            </Link>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { width: '100%', alignItems: 'center', borderBottomWidth: 1 },
  inner: { width: '100%', maxWidth: WideContentWidth, flexGrow: 0 },

  rowA: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.four, paddingVertical: Spacing.two + 2 },
  rowAPhone: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, gap: 6 },
  pillA: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 7, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1 },
  pillAPhone: { paddingVertical: 6, paddingHorizontal: 11 },

  rowB: { flexDirection: 'row', alignItems: 'stretch', gap: Spacing.five, paddingHorizontal: Spacing.four },
  rowBPhone: { gap: 0, paddingHorizontal: Spacing.one, justifyContent: 'space-between' },
  tabB: { alignItems: 'center', gap: 3, paddingTop: Spacing.two + 2, paddingBottom: Spacing.two, paddingHorizontal: Spacing.one, borderBottomWidth: 2, borderBottomColor: 'transparent', marginBottom: -1, minWidth: 64 },
  tabBPhone: { flex: 1, minWidth: 0, paddingTop: Spacing.two, paddingHorizontal: 0 },
  tabBOn: { borderBottomColor: Accent },
  labelBPhone: { fontSize: 12, lineHeight: 16 },

  rowC: { flexDirection: 'row', alignItems: 'center', gap: Spacing.five, paddingHorizontal: Spacing.four },
  rowCPhone: { gap: Spacing.four, paddingHorizontal: Spacing.three },
  tabC: { paddingTop: Spacing.two + 2, paddingBottom: Spacing.two, borderBottomWidth: 3, borderBottomColor: 'transparent', marginBottom: -1 },
  tabCOn: { borderBottomColor: Accent },
  labelC: { fontSize: 17, lineHeight: 24, fontWeight: '600' },
  labelCPhone: { fontSize: 15, lineHeight: 22 },
  labelCOn: { fontWeight: '800' },
});
