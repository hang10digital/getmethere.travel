import { type Href } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ExploreTabs } from './explore-ui';
import { SubTab } from './sub-tab';

export type RewardsTab = 'home' | 'airlines' | 'hotels' | 'cards' | 'transfers' | 'bonuses' | 'sweet-spots' | 'how-tos' | 'tools';
export const REWARDS_TABS: { value: RewardsTab; label: string; href: Href }[] = [
  { value: 'home', label: 'Home', href: '/rewards' },
  { value: 'airlines', label: 'Airlines', href: '/rewards/airlines' },
  { value: 'hotels', label: 'Hotels', href: '/rewards/hotels' },
  { value: 'cards', label: 'Cards', href: '/rewards/cards' },
  { value: 'transfers', label: 'Transfers', href: '/rewards/transfers' },
  { value: 'bonuses', label: 'Bonuses', href: '/rewards/bonuses' },
  { value: 'sweet-spots', label: 'Sweet spots', href: '/rewards/sweet-spots' },
  { value: 'how-tos', label: 'How-tos', href: '/rewards/learn' },
  { value: 'tools', label: 'Tools', href: '/rewards/tools' },
];

/**
 * Explore → Rewards, the fifth Discover tab, with its own quiet second row like Flights and Hotels:
 * Home (what's new: offers, bonuses, points news), Airlines and Hotels (program guides and their co-brand cards), Cards (bank points and every card
 * side by side), Transfers (the partner chart), Bonuses (live transfer bonuses and card offers ending),
 * Sweet spots, How-tos and Tools. Each is its
 * own page. The row scrolls sideways when it's too long for a phone.
 */
export function RewardsTabs({ active, intro, titled }: { active: RewardsTab; intro?: string; /** The page shows its own h1. */ titled?: boolean }) {
  const theme = useTheme();
  return (
    <ExploreTabs
      active="rewards"
      intro={intro}
      titled={titled}
      sub={
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.scroll, { borderBottomColor: theme.backgroundSelected }]} contentContainerStyle={styles.row} accessibilityRole="tablist">
          {REWARDS_TABS.map((t) => {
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
