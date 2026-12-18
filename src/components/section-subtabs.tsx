import { Link, usePathname, type Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Accent, Spacing, WideContentWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ALL_HOWTOS, howtoTab } from '@/lib/travel-howtos';

import { FLIGHT_TABS } from './flight-tabs';
import { HOTEL_TABS } from './hotel-tabs';
import { RESOURCES_TABS } from './resources-tabs';
import { REWARDS_TABS } from './rewards-tabs';
import { ThemedText } from './themed-text';
import { WORLD_TABS } from './world-tabs';

type Tab = { value: string; label: string; href: Href };

/** The Resources tab an article sits under (a gear guide lights Gear, a plane guide Planes), by its id. */
function howtoTabValue(id: string | undefined): string {
  const g = id ? ALL_HOWTOS.find((h) => h.id === id) : undefined;
  return g ? (RESOURCES_TABS.find((t) => t.href === howtoTab(g.group).href)?.value ?? 'how-tos') : 'how-tos';
}

/** Travel's own row: your trips, what you've saved (and voted on), and what you've asked us to watch. */
export const TRAVEL_TABS: Tab[] = [
  { value: 'trips', label: 'Trips', href: '/trips' },
  { value: 'friends', label: 'Friends', href: '/trips/friends' },
  { value: 'saved', label: 'Saved', href: '/saved' },
  { value: 'alerts', label: 'Alerts', href: '/notifications' },
];

/**
 * Detail pages (an airline, an airport, a city, a hotel brand, a how-to...) don't draw their section's
 * second row of tabs themselves, so this works out which row and which tab they belong to. Pages that
 * draw their own row (the tab pages: /flights/deals, /world/cities...) get null.
 */
export function subTabsFor(pathname: string, programKind?: (id: string) => string | undefined): { tabs: Tab[]; active: string } | null {
  const seg = pathname.split('/').filter(Boolean);
  const [a, b, c] = seg;
  switch (a) {
    case 'trips':
      // Your trips and a trip's own page; the AI planner and import are their own places.
      return b === 'ai' || b === 'import' ? null : { tabs: TRAVEL_TABS, active: b === 'friends' ? 'friends' : 'trips' };
    case 'saved':
      return { tabs: TRAVEL_TABS, active: 'saved' };
    case 'alerts':
    case 'notifications':
      // The feed is the Alerts tab; managing your alerts (/alerts) sits under it.
      return { tabs: TRAVEL_TABS, active: 'alerts' };
    case 'airlines':
      return { tabs: FLIGHT_TABS, active: 'airlines' };
    case 'airports':
      return { tabs: FLIGHT_TABS, active: 'airports' };
    case 'lounges':
      return { tabs: FLIGHT_TABS, active: 'lounges' };
    case 'places':
      // An event's own page sits under Events; the rest of a city's pages under Cities.
      return { tabs: WORLD_TABS, active: c === 'events' && seg[3] ? 'events' : 'cities' };
    case 'cities':
      return { tabs: WORLD_TABS, active: 'cities' };
    case 'countries':
      return { tabs: WORLD_TABS, active: 'countries' };
    case 'lists':
      return { tabs: WORLD_TABS, active: 'lists' };
    case 'routes':
      // A route's page sits under Explore → Routes; the route builder is its own place, like the AI planner.
      return b === 'build' ? null : { tabs: WORLD_TABS, active: 'routes' };
    case 'questions':
      return { tabs: WORLD_TABS, active: 'questions' };
    case 'hotel-brands':
      return { tabs: HOTEL_TABS, active: 'brands' };
    case 'how-to':
      return { tabs: RESOURCES_TABS, active: b === 'currency' ? 'tools' : howtoTabValue(b) };
    case 'news':
      return { tabs: RESOURCES_TABS, active: 'news' };
    case 'resources':
      // Only a country's page draws no row; every other Resources page has its own.
      return b === 'countries' && c ? { tabs: RESOURCES_TABS, active: 'tools' } : null;
    case 'rewards': {
      if (!b) return null;
      if (b === 'cards') return c ? { tabs: REWARDS_TABS, active: 'cards' } : null;
      if (b === 'learn') return c ? { tabs: REWARDS_TABS, active: 'how-tos' } : null;
      if (b === 'tools') return c ? { tabs: REWARDS_TABS, active: 'tools' } : null;
      if (REWARDS_TABS.some((t) => t.value === b)) return null;
      // A program guide sits under Airlines or Hotels by the program's kind; bank points under Cards.
      // Which row it sits under needs the program list: no row until it has loaded (useProgramKind).
      if (!programKind) return null;
      const kind = programKind(b);
      return { tabs: REWARDS_TABS, active: kind === 'hotel' ? 'hotels' : kind === 'airline' ? 'airlines' : 'cards' };
    }
    default:
      return null;
  }
}

/** The section's second row on detail pages, under the site header, in the same look as the tab pages' own row. */
export function SectionSubTabs() {
  const pathname = usePathname();
  const theme = useTheme();
  const programKind = useProgramKind(pathname.startsWith('/rewards/'));
  const found = subTabsFor(pathname, programKind);
  if (!found) return null;
  return (
    <View style={[styles.band, { backgroundColor: theme.background }]}>
      <View style={styles.inner}>
        <SubTabRow tabs={found.tabs} active={found.active} />
      </View>
    </View>
  );
}

/**
 * A rewards program's kind (airline / hotel / bank), read from the program list only on /rewards pages: the
 * list is ~40 KB, and this row is on every page, so it is loaded on demand (the program's page loads it anyway).
 */
let kindOf: ((id: string) => string | undefined) | null = null;
function useProgramKind(wanted: boolean) {
  const [, setReady] = useState(!!kindOf);
  useEffect(() => {
    if (!wanted || kindOf) return;
    let live = true;
    void import('@/lib/rewards').then((m) => {
      kindOf = (id) => m.rewardsById(id)?.kind;
      if (live) setReady(true);
    });
    return () => {
      live = false;
    };
  }, [wanted]);
  return kindOf ?? undefined;
}

export function SubTabRow({ tabs, active }: { tabs: Tab[]; active: string }) {
  const theme = useTheme();
  // On a phone the row scrolls sideways: bring the picked tab into view (Airlines sits past the edge).
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  return (
    <ScrollView ref={scroller} horizontal showsHorizontalScrollIndicator={false} style={[styles.scroll, { borderBottomColor: theme.backgroundSelected }]} contentContainerStyle={styles.row} accessibilityRole="tablist">
      {tabs.map((t) => {
        const on = t.value === active;
        return (
          <View key={t.value} onLayout={on ? (e) => scroller.current?.scrollTo({ x: Math.max(0, e.nativeEvent.layout.x - 48), animated: false }) : undefined}>
            <Link href={t.href} asChild>
              <Pressable accessibilityRole="tab" accessibilityState={{ selected: on }} style={StyleSheet.flatten([styles.tab, on ? styles.on : undefined])}>
                <ThemedText type={on ? 'smallBold' : 'small'} themeColor={on ? 'text' : 'textSecondary'}>
                  {t.label}
                </ThemedText>
              </Pressable>
            </Link>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  band: { width: '100%', alignItems: 'center' },
  inner: { width: '100%', maxWidth: WideContentWidth, paddingHorizontal: Spacing.four, paddingTop: Spacing.two },
  scroll: { flexGrow: 0, borderBottomWidth: 1 },
  row: { flexDirection: 'row', gap: Spacing.four },
  tab: { paddingTop: Spacing.one, paddingBottom: Spacing.two, marginBottom: -1, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  on: { borderBottomColor: Accent },
});
